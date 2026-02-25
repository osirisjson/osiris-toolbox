/**
 * OSIRIS JSON Diagnostic model
 *
 * This interface is the primary public contract of the validation engine.
 * Its shape MUST NOT change within a MAJOR version (stable within 0.x for 0.1.0+).
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 2.1 
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#21-internal-representation-of-fiagnostic-objects|OSIRIS-ADG-TLB-CORE-1.0}
 */

import type { OsirisDocument } from '../types/osiris.js';

// =============================================================================
// Core types
// =============================================================================
export type Severity = 'error' | 'warning' | 'info';
export type ValidationStage = 1 | 2 | 3;
export type ValidationProfile = 'basic' | 'default' | 'strict';

// =============================================================================
// Diagnostic
// =============================================================================
/** LSP-style 0-based line/character position */
export interface Position {
  /** 0-based line index */
  line: number;

  /** 0-based character offset within the line */
  character: number;
}

/** Source-text range (present only when sourceText was provided to validate()) */
export interface DiagnosticRange {
  start: Position;
  end: Position;
}


/** A related location for cross-reference findings (e.g. first declaration of a duplicate ID) */
export interface RelatedLocation {
  path: string;
  message: string;
}

/** Structured remediation hint (optional, for editor quick-fix support) */
export interface DiagnosticFix {
  description: string;
}

/**
 * A single validation finding produced by the engine.
 * Ordered by pipeline stage in the output array.
 */
export interface Diagnostic {
  /** Stable code from the OSIRIS diagnostic registry (e.g. "V-REF-002") */
  code: string;

  /** Pipeline stage that produced this diagnostic */
  stage: ValidationStage;

  /** Severity assigned by the active validation profile */
  severity: Severity;

  /** Human-readable explanation (not normative, may evolve between releases) */
  message: string;

  /** JSON Pointer (RFC 6901) to the offending value */
  path: string;

  /** Present when sourceText was provided to validate() */
  range?: DiagnosticRange;

  /** Related locations for cross-reference findings */
  related?: RelatedLocation[];

  /** Optional structured remediation hint */
  fix?: DiagnosticFix;
}

// =============================================================================
// Validation options (public API)
// =============================================================================
export interface ValidationOptions {
  /**
   * Validation profile controlling which pipeline stages run.
   *   basic -> Stage 1 only (structural)
   *   default -> Stage 1 + Stage 2 (structural + semantic) [DEFAULT]
   *   strict -> Stage 1 + Stage 2 + Stage 3 (all stages)
   */
  profile?: ValidationProfile;

  /**
   * Original JSON source text. When provided, the engine resolves
   * source ranges (line/character positions) for each diagnostic,
   * enabling editor integrations to place squiggles accurately.
   * Pass the raw string you feed to JSON.parse() - not the parsed object.
   */
  sourceText?: string;

  /**
   * Explicit schema version override (e.g. from CLI --schema flag).
   * Precedence: schemaHint > document.$schema field > document.version field.
   * When provided, version routing uses this value instead of the document version.
   * The CLI passes this when the user supplies --schema 1.0.0.
   * Editor integrations MAY pass this for workspace-level pinning.
   *
   * Back-reference: OSIRIS-ADG-TLB-CLI-1.0 section 2 (--schema flag)
   * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CLI.md#2-command-orchestration|OSIRIS-ADG-TLB-CORE-1.0}
   */
  schemaHint?: string;

  /**
   * Maximum diagnostics emitted per code before a cap summary is added.
   * Default: 50
   */
  maxDiagnosticsPerCode?: number;

  /**
   * Maximum total diagnostics across all codes and stages.
   * Default: 500
   */
  maxTotalDiagnostics?: number;

  /**
   * Custom rule plugins (experimental). Plugins execute in Stage 3 only
   * and are therefore only active when profile === 'strict'.
   */
  plugins?: RuleDefinition[];
}

// =============================================================================
// Internal structures (exported for CLI and editor consumers)
// =============================================================================

/**
 * In-memory indexes built during Stage 2.
 * Maps IDs to their array position in the document for O(1) lookups.
 * The engine MUST NOT copy resource/connection/group objects into indexes;
 * it stores array positions and resolves lazily from the original document.
 */
export interface DocumentIndexes {
  resources: Map<string, number>;
  connections: Map<string, number>;
  groups: Map<string, number>;
}

/** Internal result returned by each pipeline stage */
export interface StageResult {
  diagnostics: Diagnostic[];
  /** false triggers short-circuit: L1 errors skip L2+L3 */
  passed: boolean;
}

// =============================================================================
// Plugin API (experimental - Stage 3 only)
// =============================================================================

/** Context provided to each rule plugin during Stage 3 execution */
export interface RuleContext {

  /** The parsed OSIRIS document (read-only view) */
  readonly document: OsirisDocument;

  /** Stage 2 indexes for O(1) lookups (read-only) */
  readonly indexes: DocumentIndexes;

  /** Active validation profile */
  readonly profile: ValidationProfile;

  /**
   * Factors that creates a correctly-attributed Diagnostic for this rule.
   * Use this instead of constructing Diagnostic objects manually.
   */
  createDiagnostic: (
    path: string,
    message: string,
    overrides?: Partial<Pick<Diagnostic, 'severity' | 'related' | 'fix'>>
  ) => Diagnostic;
}

/**
 * A custom validation rule (plugin contract).
 * Plugins MUST be restricted to Stage 3.
 * Plugin codes MUST use a family prefix outside the spec-reserved set.
 * Reserved families: DOC, META, TPGY, RES, CONN, GRP, PROV, EXT, TYPE, REF, DOM, ID, DIAG.
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 4.1
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#41-rule-plugin-architecture-planned|OSIRIS-ADG-TLB-CORE-1.0}
 */
export interface RuleDefinition {
  /** Must follow V-<FAMILY>-<NNN> format with a non-reserved family */
  code: string;

  /** Plugins are always Stage 3 */
  stage: 3;
  defaultSeverity: Severity;

  /** Human-readable rule title */
  title: string;

  /**
   * The check function. MUST be synchronous, deterministic, and side-effect-free.
   * MUST NOT mutate context.document or context.indexes.
   */
  check: (context: RuleContext) => Diagnostic[];
}