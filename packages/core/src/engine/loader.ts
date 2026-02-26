/**
 * OSIRIS JSON Schema loader - schema resolution, version routing and Ajv cache.
 *
 * Resolution precedence (offline-first, per OSIRIS-ADG-TLB-CORE-1.0 section 1.1.3):
 *   1. Bundled schemas (tsup inlines them at build time - no fs access at runtime)
 *   2. Local cache (not implemented in 0.1.0 - reserved for future CLI warm-cache)
 *   3. Network fetch - MUST NOT occur inside validate()
 *
 * Version routing algorithm (normative, per OSIRIS-ADG-TLB-CORE-1.0 section 1.1.1):
 *   MAJOR mismatch -> emit V-DOC-004, stop (null return)
 *   MINOR too new -> use best known MINOR, emit V-DOC-005 (warning)
 *   PATCH difference -> ignored (PATCH is always compatible within MAJOR.MINOR)
 * 
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.1.1 and 1.1.3
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#111-version-routing-semver--forward-compatibility|OSIRIS-ADG-TLB-CORE-1.0}
 */

import Ajv2020Module from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';
import type { ValidateFunction } from 'ajv';

// CJS interop: with moduleResolution "NodeNext", default imports from CJS
// packages resolve to the module namespace. Extract the actual class/function.
const Ajv2020 = Ajv2020Module as unknown as typeof Ajv2020Module.default;
const addFormats = addFormatsModule as unknown as typeof addFormatsModule.default;
import type { Diagnostic } from '../diagnostic/types.js';

// Generated TS module - no import attributes needed, works in all Node 20+ builds
// Source of truth: src/schema/v1.0/osiris.schema.json
// Regenerate: node scripts/generate-assets.mjs
import schemaV10 from '../schema/v1.0/schema.generated.js';


// =============================================================================
// Schema registry
// =============================================================================

/** Maps "MAJOR.MINOR" -> raw JSON schema object */
const BUNDLED_SCHEMAS: Record<string, object> = {
  '1.0': schemaV10 as object,
};

const SUPPORTED_MAJORS = new Set([1]);


// =============================================================================
// Ajv singleton - compile once, reuse across all validate() calls
// =============================================================================

let _ajv: InstanceType<typeof Ajv2020> | null = null;

function getAjv(): InstanceType<typeof Ajv2020> {
  if (_ajv) return _ajv;

  _ajv = new Ajv2020({
    // Collect all errors - don't stop at first failure
    allErrors: true,

    // Relaxed Ajv strict mode: prevents noisy warnings when schema evolves
    // This does NOT reduce validation rigour; it only relaxes Ajv's own checks
    strict: false,
  });
  addFormats(_ajv);
  return _ajv;
}


// =============================================================================
// Compiled validator cache - keyed by "MAJOR.MINOR"
// Read-only after population; safe for concurrent access
// =============================================================================
const _validatorCache = new Map<string, ValidateFunction>();


// =============================================================================
// Public API
// =============================================================================
export interface SchemaResolution {
  /** Ready-to-call compiled Ajv validator for the selected schema */
  validator: ValidateFunction;

  /** V-DOC-005 warning if minor fallback occurred; empty otherwise */
  fallbackDiagnostics: Diagnostic[];

  /** The schema key actually used (e.g. "1.0") */
  resolvedKey: string;
}

/**
 * Resolve and compile the correct schema for the given document version string.
 *
 * @returns SchemaResolution on success, or null when:
 *   - version is not parseable as SemVer (caller emits V-DOC-002)
 *   - MAJOR is not supported (caller emits V-DOC-004)
 */
export function resolveSchema(version: string): SchemaResolution | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) return null; // not SemVer - caller handles

  const major = parseInt(match[1]!, 10);
  const minor = parseInt(match[2]!, 10);
  // PATCH is intentionally ignored per OSIRIS JSON specification (see docs for rationale)

  if (!SUPPORTED_MAJORS.has(major)) return null; // unsupported MAJOR - caller handles

  // Find the best available MINOR for this MAJOR
  const availableMinors = Object.keys(BUNDLED_SCHEMAS)
    .filter(k => k.startsWith(`${major}.`))
    .map(k => parseInt(k.split('.')[1]!, 10))
    .sort((a, b) => b - a); // descending

  if (availableMinors.length === 0) return null;

  const bestMinor = availableMinors[0]!;
  const usedMinor = minor > bestMinor ? bestMinor : minor;
  const resolvedKey = `${major}.${usedMinor}`;
  const isFallback = minor > bestMinor;

  // Compile and cache
  const cached = _validatorCache.get(resolvedKey);
  let validator: ValidateFunction;
  if (cached) {
    validator = cached;
  } else {
    const schema = BUNDLED_SCHEMAS[resolvedKey];
    if (!schema) return null;
    validator = getAjv().compile(schema);
    _validatorCache.set(resolvedKey, validator);
  }

  const fallbackDiagnostics: Diagnostic[] = isFallback
    ? [{
        code: 'V-DOC-005',
        stage: 1,
        severity: 'warning',
        message: `Document version ${version} is newer than the highest supported minor (${major}.${bestMinor}.x). Validation used schema ${resolvedKey} as fallback; some fields introduced in ${version} may not be validated.`,
        path: '/version',
      }]
    : [];

  return { validator, fallbackDiagnostics, resolvedKey };
}


/**
 * Expose supported schema keys for testing and CLI --version output.
 */
export function supportedSchemaKeys(): string[] {
  return Object.keys(BUNDLED_SCHEMAS);
}


/**
 * Clear all cached validators. Intended for testing only.
 * @internal
 */
export function _clearCacheForTesting(): void {
  _validatorCache.clear();
  _ajv = null;
}