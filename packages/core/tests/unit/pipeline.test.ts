/**
 * OSIRIS JSON Pipeline orchestrator unit tests.
 *
 * Tests cover the profile routing, short-circuit behavior, and global capping
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 sections 1.2 and 1.3
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#12-sequential-pipeline-execution-level-1--2--3|OSIRIS-ADG-TLB-CORE-1.0}
 *
 * - basic -> Stage 1 only
 * - default -> Stage 1 + Stage 2 (short-circuit on L1 errors)
 * - strict -> Stage 1 + Stage 2 + Stage 3 (short-circuit on L1 errors)
 * - Stage 2 errors do NOT block Stage 3
 * - Global diagnostic cap applied after all stages
 *
 * Uses validate() through the public API.
 */

import { describe, it, expect } from 'vitest';
import { validate } from '../../src/index.js';
import type { Diagnostic, RuleDefinition } from '../../src/diagnostic/types.js';


// =============================================================================
// Helpers
// =============================================================================
function minimalDoc(topology: Record<string, unknown> = {}): object {
  return {
    version: '1.0.0',
    metadata: { timestamp: '2026-01-01T00:00:00Z' },
    topology: { resources: [], ...topology },
  };
}

function res(id: string) {
  return { id, type: 'compute.vm', provider: { name: 'aws' } };
}

function conn(id: string, source: string, target: string) {
  return { id, source, target, type: 'network.link' };
}

function group(id: string, opts: { members?: string[]; children?: string[] } = {}) {
  return { id, type: 'location.region', ...opts };
}

/** A structurally invalid document (missing topology) */
function structurallyInvalidDoc(): object {
  return {
    version: '1.0.0',
    metadata: { timestamp: '2026-01-01T00:00:00Z' },
    // topology intentionally missing
  };
}

/** A structurally valid doc with semantic errors (broken refs) */
function semanticallyInvalidDoc(): object {
  return minimalDoc({
    resources: [res('r-1')],
    connections: [conn('c-1', 'r-1', 'nonexistent')],
  });
}

/** A noop plugin that emits one info diagnostic */
function noopPlugin(code = 'V-TEST-001'): RuleDefinition {
  return {
    code,
    stage: 3,
    defaultSeverity: 'info',
    title: 'Test plugin',
    check: (ctx) => [
      ctx.createDiagnostic('/topology', `Plugin ${code} ran successfully`),
    ],
  };
}

// =============================================================================
// Profile routing
// =============================================================================
describe('Pipeline - Profile routing', () => {

  it('basic profile: only Stage 1 diagnostics emitted', () => {
    // Use a doc with semantic errors - basic should not report them
    const doc = semanticallyInvalidDoc();
    const diags = validate(doc, { profile: 'basic' });

    const stage2 = diags.filter(d => d.stage === 2);
    const stage3 = diags.filter(d => d.stage === 3);
    expect(stage2).toHaveLength(0);
    expect(stage3).toHaveLength(0);
  });

  it('default profile: Stage 1 + Stage 2 diagnostics, no Stage 3', () => {
    const doc = semanticallyInvalidDoc();
    const diags = validate(doc, { profile: 'default' });

    const stage2 = diags.filter(d => d.stage === 2);
    const stage3 = diags.filter(d => d.stage === 3);
    expect(stage2.length).toBeGreaterThan(0); // V-REF-002 from broken ref
    expect(stage3).toHaveLength(0);
  });

  it('strict profile: all three stages run', () => {
    const plugin = noopPlugin();
    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    const stage3 = diags.filter(d => d.stage === 3);
    expect(stage3.length).toBeGreaterThan(0);
    expect(stage3.some(d => d.code === 'V-TEST-001')).toBe(true);
  });

  it('default profile is used when no profile specified', () => {
    // A doc with semantic errors + a plugin - plugin should not run
    const plugin = noopPlugin();
    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { plugins: [plugin] });

    const stage3 = diags.filter(d => d.stage === 3);
    expect(stage3).toHaveLength(0);
  });
});


// =============================================================================
// Short-circuit behavior (OSIRIS-ADG-TLB-CORE-1.0 section 1.3)
// =============================================================================
describe('Pipeline - Short-circuit on L1 errors', () => {

  it('L1 errors block Stage 2 (no semantic diagnostics emitted)', () => {
    const doc = structurallyInvalidDoc();
    const diags = validate(doc, { profile: 'default' });

    const stage1Errors = diags.filter(d => d.stage === 1 && d.severity === 'error');
    const stage2 = diags.filter(d => d.stage === 2);
    expect(stage1Errors.length).toBeGreaterThan(0);
    expect(stage2).toHaveLength(0);
  });

  it('L1 errors block Stage 3 in strict mode', () => {
    const plugin = noopPlugin();
    const doc = structurallyInvalidDoc();
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    const stage3 = diags.filter(d => d.stage === 3);
    expect(stage3).toHaveLength(0);
  });

  it('L1 errors are still included in output (not suppressed)', () => {
    const doc = structurallyInvalidDoc();
    const diags = validate(doc, { profile: 'default' });

    const stage1Errors = diags.filter(d => d.stage === 1 && d.severity === 'error');
    expect(stage1Errors.length).toBeGreaterThan(0);
  });

  it('basic profile does NOT short-circuit (Stage 1 only, no downstream)', () => {
    // basic runs only L1 regardless - verify L1 errors are included
    const doc = structurallyInvalidDoc();
    const diags = validate(doc, { profile: 'basic' });

    const stage1Errors = diags.filter(d => d.stage === 1 && d.severity === 'error');
    expect(stage1Errors.length).toBeGreaterThan(0);
  });
});


// =============================================================================
// Stage 2 errors do NOT block Stage 3 (section 1.3)
// =============================================================================
describe('Pipeline - Stage 2 errors do not block Stage 3', () => {

  it('strict profile runs Stage 3 even when Stage 2 has errors', () => {
    const plugin = noopPlugin();
    const doc = semanticallyInvalidDoc();
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    const stage2Errors = diags.filter(d => d.stage === 2 && d.severity === 'error');
    const stage3 = diags.filter(d => d.stage === 3);

    expect(stage2Errors.length).toBeGreaterThan(0); // broken ref
    expect(stage3.length).toBeGreaterThan(0); // plugin ran
    expect(stage3.some(d => d.code === 'V-TEST-001')).toBe(true);
  });
});


// =============================================================================
// Plugin system (experimental - Stage 3)
// =============================================================================
describe('Pipeline - Plugin system', () => {

  it('plugin receives correct context', () => {
    let receivedProfile: string | undefined;
    let receivedDoc: object | undefined;
    let hasIndexes = false;

    const spy: RuleDefinition = {
      code: 'V-SPY-001',
      stage: 3,
      defaultSeverity: 'info',
      title: 'Spy plugin',
      check: (ctx) => {
        receivedProfile = ctx.profile;
        receivedDoc = ctx.document;
        hasIndexes = ctx.indexes.resources instanceof Map;
        return [];
      },
    };

    const doc = minimalDoc({ resources: [res('r-1')] });
    validate(doc, { profile: 'strict', plugins: [spy] });

    expect(receivedProfile).toBe('strict');
    expect(receivedDoc).toBeDefined();
    expect(hasIndexes).toBe(true);
  });

  it('plugin that throws does not crash the engine', () => {
    const badPlugin: RuleDefinition = {
      code: 'V-CRASH-001',
      stage: 3,
      defaultSeverity: 'error',
      title: 'Crasher',
      check: () => { throw new Error('boom'); },
    };

    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { profile: 'strict', plugins: [badPlugin] });

    // Should contain a warning about the plugin error, not crash
    const pluginWarning = diags.find(d =>
      d.code === 'V-CRASH-001' && d.severity === 'warning',
    );
    expect(pluginWarning).toBeDefined();
    expect(pluginWarning!.message).toContain('boom');
  });

  it('createDiagnostic helper uses correct code and severity', () => {
    const plugin: RuleDefinition = {
      code: 'V-CUSTOM-001',
      stage: 3,
      defaultSeverity: 'warning',
      title: 'Custom',
      check: (ctx) => [
        ctx.createDiagnostic('/topology/resources/0', 'custom check'),
      ],
    };

    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    const custom = diags.find(d => d.code === 'V-CUSTOM-001');
    expect(custom).toBeDefined();
    expect(custom!.severity).toBe('warning');
    expect(custom!.stage).toBe(3);
    expect(custom!.path).toBe('/topology/resources/0');
  });

  it('createDiagnostic allows severity override', () => {
    const plugin: RuleDefinition = {
      code: 'V-OVER-001',
      stage: 3,
      defaultSeverity: 'warning',
      title: 'Override test',
      check: (ctx) => [
        ctx.createDiagnostic('/topology', 'elevated', { severity: 'error' }),
      ],
    };

    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    const d = diags.find(d => d.code === 'V-OVER-001');
    expect(d!.severity).toBe('error');
  });

  it('multiple plugins run in order', () => {
    const order: string[] = [];

    const pluginA: RuleDefinition = {
      code: 'V-ORD-001',
      stage: 3,
      defaultSeverity: 'info',
      title: 'A',
      check: () => { order.push('A'); return []; },
    };

    const pluginB: RuleDefinition = {
      code: 'V-ORD-002',
      stage: 3,
      defaultSeverity: 'info',
      title: 'B',
      check: () => { order.push('B'); return []; },
    };

    const doc = minimalDoc({ resources: [res('r-1')] });
    validate(doc, { profile: 'strict', plugins: [pluginA, pluginB] });

    expect(order).toEqual(['A', 'B']);
  });
});


// =============================================================================
// Global diagnostic cap (OSIRIS-ADG-TLB-CORE-1.0 section 3.2.2)
// =============================================================================
describe('Pipeline - Global diagnostic cap', () => {

  it('output is bounded at maxTotalDiagnostics + 1 cap summary', () => {
    // Many broken connections to generate many Stage 2 diagnostics
    const resources = [res('r-1')];
    const connections = Array.from({ length: 20 }, (_, i) =>
      conn(`c-${i}`, 'ghost', 'ghost'),
    );
    const doc = minimalDoc({ resources, connections });

    const diags = validate(doc, {
      profile: 'default',
      maxTotalDiagnostics: 5,
    });

    // The cap summary (V-DIAG-001) should be present
    const capDiag = diags.find(d => d.code === 'V-DIAG-001');
    expect(capDiag).toBeDefined();
    expect(capDiag!.severity).toBe('warning');

    // Total output should not exceed cap + summary
    expect(diags.length).toBeLessThanOrEqual(7); // cap + per-stage cap summaries
  });

  it('no cap summary when diagnostics are under the limit', () => {
    const doc = minimalDoc({ resources: [res('r-1')] });
    const diags = validate(doc, { profile: 'default' });
    const capDiag = diags.find(d => d.code === 'V-DIAG-001');
    expect(capDiag).toBeUndefined();
  });
});


// =============================================================================
// Diagnostic ordering (section 2.1.3)
// =============================================================================
describe('Pipeline - Diagnostic ordering', () => {

  it('diagnostics are ordered by stage (1 before 2 before 3)', () => {
    const plugin = noopPlugin();
    
    // Need a doc that has Stage 2 issues AND passes L1
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-1')], // duplicate = Stage 2 error
      connections: [],
    });
    const diags = validate(doc, { profile: 'strict', plugins: [plugin] });

    let lastStage = 0;
    for (const d of diags) {
      if (d.code === 'V-DIAG-001') continue; // cap messages can appear anywhere
      expect(d.stage).toBeGreaterThanOrEqual(lastStage);
      lastStage = d.stage;
    }
  });
});
