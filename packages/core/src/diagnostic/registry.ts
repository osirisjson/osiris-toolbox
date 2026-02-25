/**
 * OSIRIS JSON Diagnostic code registry loader.
 * Loads the V-* code catalog from the generated TypeScript module
 * (codes.generated.ts) which is compiled from codes.json at build time.
 *
 * The docsUrl for any code is: `${docsBaseUrl}/${code}`
 * Consumers (CLI, editor) build the URL from the base rather than
 * storing it redundantly per entry.
 *
 * Back-reference: OSIRIS-ADG-VL-1.0 section 2.2 
 * {@link https://github.com/osirisjson/osiris/blob/main/docs/guidelines/v1.0/OSIRIS-VALIDATION-LEVELS.md#22-the-diagnostic-code-registry-spec-defined-v--codes|OSIRIS-ADG-VL-1.0}
 */

import type { Severity, ValidationStage } from './types.js';
import codesV10, { type CodesRegistry } from '../registry/v1.0/codes.generated.js';

// =============================================================================
// Public types - derived from the generated registry shape
// =============================================================================
export interface CodeEntry {
  code: string;
  stage: ValidationStage;
  defaultSeverity: Severity;
  title: string;
  description: string;
  /** Resolved from docsBaseUrl + '/' + code */
  docsUrl: string;
}

// =============================================================================
// Internal - per-version registry cache
// =============================================================================
type VersionedRegistry = {
  raw: CodesRegistry;
  resolved: Map<string, CodeEntry>;
};

const BUNDLED: Record<string, CodesRegistry> = {
  '1.0': codesV10,
};

const _cache = new Map<string, VersionedRegistry>();

function buildResolved(raw: CodesRegistry): Map<string, CodeEntry> {
  const map = new Map<string, CodeEntry>();
  const base = raw.docsBaseUrl;

  for (const entry of raw.codes) {
    map.set(entry.code, {
      code: entry.code,
      stage: entry.stage as ValidationStage,
      defaultSeverity: entry.defaultSeverity as Severity,
      title: entry.title,
      description: entry.description,
      docsUrl: `${base}/${entry.code}`,
    });
  }
  return map;
}

function getVersionedRegistry(specMajorMinor = '1.0'): VersionedRegistry {
  const cached = _cache.get(specMajorMinor);
  if (cached) return cached;

  // Fall back to highest available version (mirrors schema loader strategy)
  const raw = BUNDLED[specMajorMinor] ?? BUNDLED['1.0']!;
  const entry: VersionedRegistry = { raw, resolved: buildResolved(raw) };
  _cache.set(specMajorMinor, entry);
  return entry;
}

// =============================================================================
// Public API
// =============================================================================

/**
 * Return the full code registry Map for a given spec MAJOR.MINOR.
 * Keys are V-* code strings; values are fully resolved CodeEntry objects.
 */
export function getRegistry(specMajorMinor = '1.0'): Map<string, CodeEntry> {
  return getVersionedRegistry(specMajorMinor).resolved;
}

/**
 * Look up a single code entry by code string.
 * Returns undefined for unknown codes - custom plugin codes not in the
 * registry are valid and expected.
 */
export function lookupCode(
  code: string,
  specMajorMinor = '1.0',
): CodeEntry | undefined {
  return getVersionedRegistry(specMajorMinor).resolved.get(code);
}

/**
 * Return the docsBaseUrl for a spec version.
 * Useful for CLI help output and editor hover links.
 */
export function docsBaseUrl(specMajorMinor = '1.0'): string {
  return getVersionedRegistry(specMajorMinor).raw.docsBaseUrl;
}
