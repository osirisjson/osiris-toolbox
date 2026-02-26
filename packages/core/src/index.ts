/**
 * @osirisjson/core - OSIRIS JSON public API
 *
 * This module is the single entry point for the OSIRIS JSON validation engine.
 *
 * Public contract (stable within MAJOR):
 *   - validate()          - the validation function
 *   - Diagnostic          - the diagnostic type
 *   - ValidationOptions   - options for validate()
 *   - All OSIRIS document types (OsirisDocument, OsirisResource, etc.)
 *   - JSON Pointer helpers (pointer, pointerAppend, parsePointer)
 *   - lookupCode()        - diagnostic code registry lookup
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1 (public API surface)
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#1-engine-internals|OSIRIS-ADG-TLB-CORE-1.0}
 */

import { runPipeline } from './engine/pipeline.js';
import type { ValidationOptions, Diagnostic } from './diagnostic/types.js';

// =============================================================================
// Core entry point
// =============================================================================

/**
 * Validate an OSIRIS JSON document.
 *
 * @param document A parsed JSON object (use JSON.parse() on raw text first)
 * @param options Validation options (profile, caps, source text, plugins)
 * @returns Immutable array of diagnostics ordered by pipeline stage
 *
 * Example usage:
 * ```ts
 * import { validate } from '@osirisjson/core';
 *
 * const doc = JSON.parse(fs.readFileSync('topology.json', 'utf-8'));
 * const diagnostics = validate(doc, { profile: 'strict' });
 *
 * const errors = diagnostics.filter(d => d.severity === 'error');
 * console.log(`${errors.length} error(s) found`);
 * ```
 */
export function validate(
  document: object,
  options?: ValidationOptions,
): Diagnostic[] {
  return runPipeline(document, options ?? {}).diagnostics;
}

// =============================================================================
// Type re-exports - diagnostic model
// =============================================================================
export type {
  Diagnostic,
  DiagnosticFix,
  DiagnosticRange,
  DocumentIndexes,
  Position,
  RelatedLocation,
  RuleContext,
  RuleDefinition,
  Severity,
  StageResult,
  ValidationOptions,
  ValidationProfile,
  ValidationStage,
} from './diagnostic/types.js';


// =============================================================================
// Type re-exports - OSIRIS document model
// =============================================================================
export type {
  OsirisConnection,
  OsirisConnectionDirection,
  OsirisDocument,
  OsirisGenerator,
  OsirisGroup,
  OsirisMetadata,
  OsirisProvider,
  OsirisResource,
  OsirisScope,
  OsirisStatus,
  OsirisTopology,
} from './types/osiris.js';


// =============================================================================
// JSON Pointer helpers
// =============================================================================
export {
  escapeSegment,
  parsePointer,
  pointer,
  pointerAppend,
  resolvePointer,
} from './diagnostic/pointer.js';


// =============================================================================
// Code registry
// =============================================================================
export { lookupCode, getRegistry } from './diagnostic/registry.js';
export type { CodeEntry } from './diagnostic/registry.js';


// =============================================================================
// Engine internals (exported for CLI and editor consumers, not plugins)
// =============================================================================
export { supportedSchemaKeys } from './engine/loader.js';
export { getBuiltinRules } from './engine/stage3.js';