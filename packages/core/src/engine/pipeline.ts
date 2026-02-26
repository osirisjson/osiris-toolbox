/**
 * OSIRIS JSON Validation pipeline orchestrator.
 *
 * Profile -> stage mapping (per OSIRIS-ADG-TLB-CORE-1.0 section 1.2, section 1.3):
 *
 *   basic -> Stage 1 only
 *   default -> Stage 1 -> (L1 errors? stop) -> Stage 2
 *   strict -> Stage 1 -> (L1 errors? stop) -> Stage 2 -> Stage 3
 *   (Stage 2 errors do NOT block Stage 3 in strict mode)
 *
 * Global diagnostic cap is applied after all stages complete.
 * 
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2, section 1.3
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#12-sequential-pipeline-execution-level-1--2--3|OSIRIS-ADG-TLB-CORE-1.0}
 */

import type { OsirisDocument } from '../types/osiris.js';
import type { Diagnostic, DocumentIndexes, ValidationOptions } from '../diagnostic/types.js';
import { runStage1 } from './stage1.js';
import { runStage2 } from './stage2.js';
import { runStage3 } from './stage3.js';

export interface PipelineResult {
  diagnostics: Diagnostic[];
  /** Present after Stage 2 ran successfully; undefined when short-circuited */
  indexes?: DocumentIndexes;
}

const CAP_DIAG: Omit<Diagnostic, 'message'> = {
  code: 'V-DIAG-001',
  stage: 1,
  severity: 'warning',
  path: '/',
};

export function runPipeline(
  document: unknown,
  options: ValidationOptions,
): PipelineResult {
  const profile = options.profile ?? 'default';

  // 500 is a reasonable initial default for OSIRIS JSON, high enough to not hide real problems, low enough to stay practical
  const maxTotal = options.maxTotalDiagnostics ?? 500;
  const collected: Diagnostic[] = [];

  // STAGE 1: Structural
  const s1 = runStage1(document, options);
  collected.push(...s1.diagnostics);

  if (profile === 'basic') {
    return { diagnostics: applyGlobalCap(collected, maxTotal) };
  }

  if (!s1.passed) {
  // STOP Short-circuit: L1 errors block all downstream stages
    return { diagnostics: applyGlobalCap(collected, maxTotal) };
  }

  // STAGE 2: Semantic
  const { result: s2, indexes } = runStage2(document as OsirisDocument, options);
  collected.push(...s2.diagnostics);

  if (profile === 'default') {
    return { diagnostics: applyGlobalCap(collected, maxTotal), indexes };
  }

  // STAGE 3: Domain (strict only)
  // Runs regardless of STAGE 2 outcome - rules handle gracefully
  const s3 = runStage3(document as OsirisDocument, indexes, options);
  collected.push(...s3.diagnostics);

  return { diagnostics: applyGlobalCap(collected, maxTotal), indexes };
}

/**
 * Trim the diagnostic array to maxTotal and append a cap summary if needed.
 * Called once after all stages to give a clean global bound.
 */
function applyGlobalCap(diagnostics: Diagnostic[], maxTotal: number): Diagnostic[] {
  if (diagnostics.length <= maxTotal) return diagnostics;

  return [
    ...diagnostics.slice(0, maxTotal),
    {
      ...CAP_DIAG,
      message: `Diagnostic output capped at ${maxTotal} total entries. ${diagnostics.length - maxTotal} additional findings were suppressed.`,
    },
  ];
}