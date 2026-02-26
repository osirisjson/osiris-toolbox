/**
 * OSIRIS JSON Stage 3 - Domain validation (best practices).
 *
 * Runs only when profile === 'strict'.
 * Built-in domain rules: none for v0.1.0 (stub).
 * Custom rules (plugins) run here; they MUST be synchronous and side-effect-free.
 *
 * Important: Stage 3 runs even when Stage 2 emitted errors.
 * Rules MUST handle potentially unreliable indexes gracefully - they SHOULD
 * skip affected entities or emit at warning/info rather than error when
 * prerequisite data may be missing due to upstream semantic failures.
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.3, section 4.1
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#123-stage-3-domain-best-practices|OSIRIS-ADG-TLB-CORE-1.0}
 */

import type { OsirisDocument } from '../types/osiris.js';
import type {
  Diagnostic,
  DocumentIndexes,
  RuleContext,
  RuleDefinition,
  StageResult,
  ValidationOptions,
  ValidationProfile,
} from '../diagnostic/types.js';

// =============================================================================
// Built-in domain rules (v0.1.0: empty - defined in future MINOR releases)
// =============================================================================

const BUILTIN_RULES: RuleDefinition[] = [
/**
 * Reserved for v0.2.0+ built-in domain checks.
 * Examples of rules planned for future releases:
 * - V-DOM-001: resource missing 'name' (strict: warning)
 * - V-DOM-002: connection missing 'direction' (strict: info)
 * - V-DOM-003: provider 'custom' without namespace (strict: warning)
 */
];

// =============================================================================
// Plugin runner
// =============================================================================

interface CapState {
  perCode: Map<string, number>;
  total: number;
  maxPerCode: number;
  maxTotal: number;
  capped: boolean;
}

function tryEmit(diag: Diagnostic, out: Diagnostic[], cap: CapState): boolean {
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

  if (cap.total >= cap.maxTotal) {
    out.push({
      code: 'V-DIAG-001',
      stage: 3,
      severity: 'warning',
      message: `Diagnostic output capped at ${cap.maxTotal} total entries.`,
      path: '/',
    });
    cap.capped = true;
    return false;
  }
  return true;
}

function makeRuleContext(
  document: OsirisDocument,
  indexes: DocumentIndexes,
  profile: ValidationProfile,
  rule: RuleDefinition,
): RuleContext {
  return {
    document,
    indexes,
    profile,
    createDiagnostic(path, message, overrides) {
      return {
        code: rule.code,
        stage: 3,
        severity: overrides?.severity ?? rule.defaultSeverity,
        message,
        path,
        ...(overrides?.related && { related: overrides.related }),
        ...(overrides?.fix     && { fix:     overrides.fix }),
      };
    },
  };
}

// =============================================================================
// STAGE 3 entry point
// =============================================================================
export function runStage3(
  document: OsirisDocument,
  indexes: DocumentIndexes,
  options: ValidationOptions,
): StageResult {
  const diagnostics: Diagnostic[] = [];
  const maxPerCode = options.maxDiagnosticsPerCode ?? 50;
  const maxTotal = options.maxTotalDiagnostics   ?? 500;
  const cap: CapState = { perCode: new Map(), total: 0, maxPerCode, maxTotal, capped: false };
  const profile = options.profile ?? 'default';

  const rules: RuleDefinition[] = [
    ...BUILTIN_RULES,
    ...(options.plugins ?? []),
  ];

  for (const rule of rules) {
    if (cap.capped) break;

    const context = makeRuleContext(document, indexes, profile, rule);
    let ruleDiags: Diagnostic[];

    try {
      ruleDiags = rule.check(context);
    } catch (err) {
      // Plugin errors must not crash the engine - degrade gracefully
      diagnostics.push({
        code: rule.code,
        stage: 3,
        severity: 'warning',
        message: `Plugin "${rule.code}" threw an unexpected error: ${String(err)}. This is a plugin bug; report it to the plugin author.`,
        path: '/',
      });
      continue;
    }

    for (const diag of ruleDiags) {
      if (!tryEmit(diag, diagnostics, cap)) break;
    }
  }

  const hasErrors = diagnostics.some(d => d.severity === 'error');
  return { diagnostics, passed: !hasErrors };
}

// =============================================================================
// Expose built-in rule list for CLI --list-rules and testing
// =============================================================================
export function getBuiltinRules(): RuleDefinition[] {
  return [...BUILTIN_RULES];
}