/**
 * JSON / NDJSON formatter for machine-readable output.
 *
 * Single input produces a pretty-printed JSON envelope; multiple inputs
 * produce one compact JSON object per line (NDJSON). Diagnostic ranges
 * use 0-based LSP positions.
 */
import type { Severity } from '@osirisjson/core';
import type { FileResult, ResultEnvelope } from './types.js';

function countSeverities(result: FileResult): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  if (result.diagnostics) {
    for (const d of result.diagnostics) {
      counts[d.severity]++;
    }
  }
  return counts;
}

export function buildEnvelope(result: FileResult): ResultEnvelope {
  const counts = countSeverities(result);

  if (result.operationalError) {
    return {
      file: result.file,
      status: 'operational_error',
      valid: false,
      profile: result.profile,
      counts,
      operationalError: result.operationalError,
    };
  }

  const hasErrors = counts.error > 0;
  return {
    file: result.file,
    status: hasErrors ? 'validation_error' : 'success',
    valid: !hasErrors,
    profile: result.profile,
    counts,
    diagnostics: result.diagnostics ?? [],
  };
}

// Format results as JSON (single) or NDJSON (multiple) to stdout
export function formatJson(results: FileResult[]): string {
  if (results.length === 1) {
    return JSON.stringify(buildEnvelope(results[0]!), null, 2);
  }
  return results.map((r) => JSON.stringify(buildEnvelope(r))).join('\n');
}
