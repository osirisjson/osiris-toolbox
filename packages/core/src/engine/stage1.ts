/**
 * OSIRIS JSON Stage 1 - Structural validation.
 *
 * Validates the document against the OSIRIS JSON Schema using Ajv.
 * Maps Ajv ErrorObjects to OSIRIS Diagnostics with correct V-* codes
 * and RFC 6901 JSON Pointer paths.
 *
 * Short-circuit contract: if this stage returns passed=false, the pipeline
 * MUST skip Stage 2 and Stage 3.
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.1, section 1.3
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#121-stage-1-mapping-and-emission-policy|OSIRIS-ADG-TLB-CORE-1.0}
 */

import type { ErrorObject } from 'ajv';
import { resolveSchema } from './loader.js';
import type { Diagnostic, StageResult, ValidationOptions } from '../diagnostic/types.js';


// =============================================================================
// Ajv error -> OSIRIS JSON Diagnostic mapping
// =============================================================================

/**
 * Classify an Ajv error into the most specific V-* code by combining
 * instancePath, keyword, and params.
 *
 * Mapping table: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.1
 */
function classifyAjvError(err: ErrorObject): string {
  const p = err.instancePath;
  const kw = err.keyword;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params = err.params as Record<string, any>;

  // Root-level required fields (metadata, topology)
  if ((p === '' || p === '/') && kw === 'required') {
    return 'V-DOC-002';
  }

  // OSIRIS JSON Metadata
  if (p === '/metadata' && kw === 'required' && params['missingProperty'] === 'timestamp') {
    return 'V-META-001';
  }
  if (p === '/metadata/timestamp' && kw === 'format') return 'V-META-002';
  if (p === '/metadata/timestamp' && kw === 'type')   return 'V-META-001';


  // OSIRIS JSON Topology
  if (p === '/topology' && kw === 'required' && params['missingProperty'] === 'resources') {
    return 'V-TPGY-001';
  }
  if (p === '/topology/resources' && kw === 'type') return 'V-TPGY-002';
  if (p === '/topology/connections' && kw === 'type') return 'V-TPGY-003';
  if (p === '/topology/groups' && kw === 'type') return 'V-TPGY-004';


  // OSIRIS JSON Resource objects
  if (/^\/topology\/resources\/\d+$/.test(p) && kw === 'required') return 'V-RES-001';
  if (/^\/topology\/resources\/\d+\/type$/.test(p) && (kw === 'minLength' || kw === 'pattern')) return 'V-RES-004';
  if (/^\/topology\/resources\/\d+\/provider$/.test(p) && kw === 'type') return 'V-RES-007';


  // OSIRIS JSON Connections
  if (/^\/topology\/connections\/\d+$/.test(p) && kw === 'required') return 'V-CONN-001';
  if (/^\/topology\/connections\/\d+\/type$/.test(p) && (kw === 'minLength' || kw === 'pattern')) return 'V-CONN-006';


  // OSIRIS JSON Groups
  if (/^\/topology\/groups\/\d+$/.test(p) && kw === 'required') return 'V-GRP-001';
  if (/^\/topology\/groups\/\d+\/type$/.test(p) && (kw === 'minLength' || kw === 'pattern')) return 'V-GRP-004';
  if (/^\/topology\/groups\/\d+\/members$/.test(p) && kw === 'type') return 'V-GRP-006';
  if (/^\/topology\/groups\/\d+\/children$/.test(p) && kw === 'type') return 'V-GRP-008';


  // Fallbacks by path prefix
  if (p.startsWith('/topology/resources')) return 'V-RES-001';
  if (p.startsWith('/topology/connections')) return 'V-CONN-001';
  if (p.startsWith('/topology/groups')) return 'V-GRP-001';
  if (p.startsWith('/topology')) return 'V-TPGY-001';
  if (p.startsWith('/metadata')) return 'V-META-001';

  return 'V-DOC-002';
}

function ajvErrorToMessage(err: ErrorObject): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params = err.params as Record<string, any>;

  switch (err.keyword) {
    case 'required':
      return `Missing required field: "${params['missingProperty'] as string}"`;
    case 'type':
      return `Expected ${params['type'] as string}, got ${Array.isArray(err.data) ? 'array' : typeof err.data}`;
    case 'enum':
      return `Value must be one of: ${(params['allowedValues'] as unknown[])?.join(', ')}`;
    case 'pattern':
      return `Value does not match pattern: ${params['pattern'] as string}`;
    case 'format':
      return `Invalid format: expected "${params['format'] as string}"`;
    case 'minLength':
      return `String must not be empty (minLength: ${params['limit'] as number})`;
    case 'minimum':
    case 'maximum':
      return `${err.message ?? 'Value out of range'}`;
    case 'additionalProperties':
      return `Unexpected additional property: "${params['additionalProperty'] as string}"`;
    default:
      return err.message ?? 'Schema validation error';
  }
}

function ajvErrorToDiagnostic(err: ErrorObject): Diagnostic {
  const path = err.instancePath || '/';
  return {
    code: classifyAjvError(err),
    stage: 1,
    severity: 'error',
    message: ajvErrorToMessage(err),
    path: path || '/',
  };
}

// =============================================================================
// Capping helper
// =============================================================================

interface CapState {
  perCode: Map<string, number>;
  total: number;
  maxPerCode: number;
  maxTotal: number;
  capped: boolean;
}

function tryEmit(
  diag: Diagnostic,
  out: Diagnostic[],
  cap: CapState,
): boolean {
  if (cap.capped) return false;

  const count = (cap.perCode.get(diag.code) ?? 0) + 1;
  cap.perCode.set(diag.code, count);

  if (count <= cap.maxPerCode) {
    out.push(diag);
    cap.total++;
  } else if (count === cap.maxPerCode + 1) {
    out.push({
      ...diag,
      message: `${cap.maxPerCode} occurrences of ${diag.code} emitted - additional occurrences suppressed`,
    });
    cap.total++;
  }
  // beyond per-code cap: silently drop

  if (cap.total >= cap.maxTotal) {
    out.push({
      code:     'V-DIAG-001',
      stage:    1,
      severity: 'warning',
      message:  `Diagnostic output capped at ${cap.maxTotal} total entries. Fix errors and re-validate for complete output.`,
      path:     '/',
    });
    cap.capped = true;
    return false;
  }

  return true;
}


// =============================================================================
// STAGE 1 entry point
// =============================================================================

export function runStage1(
  document: unknown,
  options: ValidationOptions,
): StageResult {
  const diagnostics: Diagnostic[] = [];
  const maxPerCode = options.maxDiagnosticsPerCode ?? 50;
  const maxTotal = options.maxTotalDiagnostics   ?? 500;
  const cap: CapState = { perCode: new Map(), total: 0, maxPerCode, maxTotal, capped: false };

  // GUARD: must be an object
  if (typeof document !== 'object' || document === null || Array.isArray(document)) {
    diagnostics.push({
      code: 'V-DOC-001',
      stage: 1,
      severity: 'error',
      message: 'OSIRIS document must be a JSON object (got: ' +
                (Array.isArray(document) ? 'array' : String(document)) + ')',
      path: '/',
    });
    return { diagnostics, passed: false };
  }

  const doc = document as Record<string, unknown>;

  // GUARD: version field existence and basic type
  if (!('version' in doc)) {
    diagnostics.push({
      code: 'V-DOC-002',
      stage: 1,
      severity: 'error',
      message: 'Missing required top-level field: "version"',
      path: '/',
    });
    return { diagnostics, passed: false };
  }

  const version = doc['version'];
  if (typeof version !== 'string') {
    diagnostics.push({
      code: 'V-DOC-003',
      stage: 1,
      severity: 'error',
      message: `"version" must be a string, got: ${typeof version}`,
      path: '/version',
    });
    return { diagnostics, passed: false };
  }

  // Version format check
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    diagnostics.push({
      code: 'V-DOC-003',
      stage: 1,
      severity: 'error',
      message: `"version" must follow SemVer (MAJOR.MINOR.PATCH), got: "${version}"`,
      path: '/version',
    });
    return { diagnostics, passed: false };
  }

/**
 * Schema version resolution precedence (OSIRIS-ADG-TLB-CLI-1.0 section 2):
 * 1. options.schemaHint (--schema CLI flag or editor workspace pin)
 * 2. document.$schema (field present in the document itself)
 * 3. document.version (fallback - the normal case)
 * 
 * Back-reference: OSIRIS-ADG-TLB-CLI-1.0 section 2
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CLI.md#2-command-orchestration|OSIRIS-ADG-TLB-CLI-1.0}
 */
  const versionForRouting: string = (() => {
    if (options.schemaHint) return options.schemaHint;
    if (typeof doc['$schema'] === 'string') {

      // Extract a SemVer from a $schema URI like:
      // https://osirisjson.org/schema/v1.0/osiris.schema.json -> "1.0.0"
      const uriMatch = /\/v(\d+\.\d+)\//.exec(doc['$schema']);
      if (uriMatch) return `${uriMatch[1]}.0`;
    }
    return version;
  })();

  // Schema resolution + version routing
  const resolution = resolveSchema(versionForRouting);
  if (!resolution) {
    const major = parseInt(version.split('.')[0]!, 10);
    diagnostics.push({
      code: 'V-DOC-004',
      stage: 1,
      severity: 'error',
      message: `Unsupported OSIRIS JSON major version: ${major}. This validator supports: [1]. Upgrade @osirisjson/core or use a document with a supported version.`,
      path: '/version',
    });
    return { diagnostics, passed: false };
  }

  // Emit V-DOC-005 fallback warning if minor was newer than supported
  for (const fallback of resolution.fallbackDiagnostics) {
    tryEmit(fallback, diagnostics, cap);
  }

  // Run Ajv schema validation
  const valid = resolution.validator(document);

  if (!valid && resolution.validator.errors) {
    for (const err of resolution.validator.errors) {
      const diag = ajvErrorToDiagnostic(err);
      if (!tryEmit(diag, diagnostics, cap)) break;
    }
  }

  const hasErrors = diagnostics.some(d => d.severity === 'error');
  return { diagnostics, passed: !hasErrors };
}