/**
 * OSIRIS JSON Stage 2 - Semantic validation unit tests.
 *
 * Tests cover every check defined in OSIRIS-ADG-TLB-CORE-1.0 section 1.2.2:
 *   - ID uniqueness (V-ID-001, V-ID-002, V-ID-003)
 *   - Connection referential integrity (V-REF-001, V-REF-002)
 *   - Group member resolution (V-REF-003)
 *   - Group child resolution (V-REF-004)
 *   - Group hierarchy cycle detection (V-REF-005) incl. self-reference
 *   - Diagnostic capping (per-code and total)
 *
 * All tests use validate() through the public API with profile 'default'
 * (L1 + L2) to ensure the full pipeline is exercised.
 * 
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.2
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#122-stage-2-semantic-integrity|OSIRIS-ADG-TLB-CORE-1.0}
 * 
 */

import { describe, it, expect } from 'vitest';
import { validate } from '../../src/index.js';
import type { Diagnostic } from '../../src/diagnostic/types.js';

// =============================================================================
// Helpers
// =============================================================================

/** Minimal valid OSIRIS document skeleton - extend per test */
function minimalDoc(topology: Record<string, unknown> = {}): object {
  return {
    version: '1.0.0',
    metadata: { timestamp: '2026-01-01T00:00:00Z' },
    topology: { resources: [], ...topology },
  };
}

/** Shorthand resource */
function res(id: string, type = 'compute.vm', provider = 'aws') {
  return { id, type, provider: { name: provider } };
}

/** Shorthand connection */
function conn(id: string, source: string, target: string, type = 'network.link') {
  return { id, source, target, type };
}

/** Shorthand group */
function group(id: string, opts: { members?: string[]; children?: string[]; type?: string } = {}) {
  return { id, type: opts.type ?? 'location.region', ...opts };
}

function byCode(diagnostics: Diagnostic[], code: string): Diagnostic[] {
  return diagnostics.filter(d => d.code === code);
}

function errorsByCode(diagnostics: Diagnostic[], code: string): Diagnostic[] {
  return diagnostics.filter(d => d.code === code && d.severity === 'error');
}

// =============================================================================
// ID Uniqueness - V-ID-001/002/003
// =============================================================================

describe('Stage 2 - ID uniqueness', () => {

  it('V-ID-001: duplicate resource IDs emit error with related location', () => {
    const doc = minimalDoc({
      resources: [
        res('r-1'),
        res('r-2'),
        res('r-1'), // duplicate
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const dups = errorsByCode(diags, 'V-ID-001');

    expect(dups).toHaveLength(1);
    expect(dups[0]!.path).toBe('/topology/resources/2/id');
    expect(dups[0]!.message).toContain('r-1');

    // Must include related location pointing to first occurrence
    expect(dups[0]!.related).toBeDefined();
    expect(dups[0]!.related![0]!.path).toBe('/topology/resources/0/id');
    expect(dups[0]!.related![0]!.message).toContain('First');
  });

  it('V-ID-001: multiple distinct duplicates each reported separately', () => {
    const doc = minimalDoc({
      resources: [
        res('r-1'), res('r-2'), res('r-1'), res('r-2'), res('r-3'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const dups = errorsByCode(diags, 'V-ID-001');

    expect(dups).toHaveLength(2);
  });

  it('V-ID-002: duplicate connection IDs emit error with related location', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      connections: [
        conn('c-1', 'r-1', 'r-2'),
        conn('c-1', 'r-2', 'r-1'), // duplicate
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const dups = errorsByCode(diags, 'V-ID-002');

    expect(dups).toHaveLength(1);
    expect(dups[0]!.path).toBe('/topology/connections/1/id');
    expect(dups[0]!.related).toBeDefined();
    expect(dups[0]!.related![0]!.path).toBe('/topology/connections/0/id');
  });

  it('V-ID-003: duplicate group IDs emit error with related location', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('g-1'),
        group('g-1'), // duplicate
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const dups = errorsByCode(diags, 'V-ID-003');

    expect(dups).toHaveLength(1);
    expect(dups[0]!.path).toBe('/topology/groups/1/id');
    expect(dups[0]!.related).toBeDefined();
    expect(dups[0]!.related![0]!.path).toBe('/topology/groups/0/id');
  });

  it('no false positives: unique IDs across all scopes produce zero Stage 2 errors', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      connections: [conn('c-1', 'r-1', 'r-2')],
      groups: [group('g-1', { members: ['r-1'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('cross-scope ID reuse is allowed (same ID in resources and connections)', () => {
    // Per OSIRIS-1.0 chapter 9.3.2 - IDs occupy separate namespaces
    const doc = minimalDoc({
      resources: [res('shared-id')],
      connections: [conn('shared-id', 'shared-id', 'shared-id')],
      groups: [group('shared-id', { members: ['shared-id'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const idErrors = diags.filter(d => d.code.startsWith('V-ID-') && d.severity === 'error');
    expect(idErrors).toHaveLength(0);
  });
});

// =============================================================================
// Connection referential integrity - V-REF-001/002
// =============================================================================

describe('Stage 2 - Connection referential integrity', () => {

  it('V-REF-001: connection source references non-existent resource', () => {
    const doc = minimalDoc({
      resources: [res('r-1')],
      connections: [conn('c-1', 'nonexistent', 'r-1')],
    });
    const diags = validate(doc, { profile: 'default' });
    const refs = errorsByCode(diags, 'V-REF-001');

    expect(refs).toHaveLength(1);
    expect(refs[0]!.path).toBe('/topology/connections/0/source');
    expect(refs[0]!.message).toContain('nonexistent');
  });

  it('V-REF-002: connection target references non-existent resource', () => {
    const doc = minimalDoc({
      resources: [res('r-1')],
      connections: [conn('c-1', 'r-1', 'nonexistent')],
    });
    const diags = validate(doc, { profile: 'default' });
    const refs = errorsByCode(diags, 'V-REF-002');

    expect(refs).toHaveLength(1);
    expect(refs[0]!.path).toBe('/topology/connections/0/target');
    expect(refs[0]!.message).toContain('nonexistent');
  });

  it('V-REF-001 + V-REF-002: both source and target invalid on same connection', () => {
    const doc = minimalDoc({
      resources: [],
      connections: [conn('c-1', 'no-src', 'no-tgt')],
    });
    const diags = validate(doc, { profile: 'default' });

    expect(errorsByCode(diags, 'V-REF-001')).toHaveLength(1);
    expect(errorsByCode(diags, 'V-REF-002')).toHaveLength(1);
  });

  it('valid references produce no referential integrity errors', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      connections: [
        conn('c-1', 'r-1', 'r-2'),
        conn('c-2', 'r-2', 'r-1'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const refErrors = diags.filter(d => d.code.startsWith('V-REF-'));
    expect(refErrors).toHaveLength(0);
  });

  it('multiple broken references emit one diagnostic each', () => {
    const doc = minimalDoc({
      resources: [res('r-1')],
      connections: [
        conn('c-1', 'ghost-a', 'r-1'),
        conn('c-2', 'r-1', 'ghost-b'),
        conn('c-3', 'ghost-c', 'ghost-d'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });

    expect(errorsByCode(diags, 'V-REF-001')).toHaveLength(2); // c-1 source, c-3 source
    expect(errorsByCode(diags, 'V-REF-002')).toHaveLength(2); // c-2 target, c-3 target
  });
});

// =============================================================================
// Group member resolution - V-REF-003
// =============================================================================

describe('Stage 2 - Group member resolution', () => {

  it('V-REF-003: group member references non-existent resource', () => {
    const doc = minimalDoc({
      resources: [res('r-1')],
      groups: [group('g-1', { members: ['r-1', 'ghost'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const refs = errorsByCode(diags, 'V-REF-003');

    expect(refs).toHaveLength(1);
    expect(refs[0]!.path).toBe('/topology/groups/0/members/1');
    expect(refs[0]!.message).toContain('ghost');
  });

  it('valid group members produce no errors', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      groups: [group('g-1', { members: ['r-1', 'r-2'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-REF-003')).toHaveLength(0);
  });

  it('group with empty members array is valid', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-1', { members: [] })],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-REF-003')).toHaveLength(0);
  });
});

// =============================================================================
// Group child resolution - V-REF-004
// =============================================================================

describe('Stage 2 - Group child resolution', () => {

  it('V-REF-004: group child references non-existent group', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-1', { children: ['ghost-group'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const refs = errorsByCode(diags, 'V-REF-004');

    expect(refs).toHaveLength(1);
    expect(refs[0]!.path).toBe('/topology/groups/0/children/0');
    expect(refs[0]!.message).toContain('ghost-group');
  });

  it('valid group hierarchy produces no errors', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('g-parent', { children: ['g-child'] }),
        group('g-child'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-REF-004')).toHaveLength(0);
  });
});

// =============================================================================
// Cycle detection - V-REF-005
// =============================================================================

describe('Stage 2 - Cycle detection (V-REF-005)', () => {

  it('self-reference: group lists itself in children', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-self', { children: ['g-self'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const cycles = errorsByCode(diags, 'V-REF-005');

    expect(cycles.length).toBeGreaterThanOrEqual(1);
    expect(cycles[0]!.message).toContain('g-self');
  });

  it('simple two-node cycle: A -> B -> A', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('g-a', { children: ['g-b'] }),
        group('g-b', { children: ['g-a'] }),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const cycles = errorsByCode(diags, 'V-REF-005');

    expect(cycles.length).toBeGreaterThanOrEqual(1);
    // The cycle message should mention the path
    const messages = cycles.map(c => c.message).join(' ');
    expect(messages).toMatch(/g-a|g-b/);
  });

  it('three-node cycle: A -> B -> C -> A', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('g-a', { children: ['g-b'] }),
        group('g-b', { children: ['g-c'] }),
        group('g-c', { children: ['g-a'] }),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const cycles = errorsByCode(diags, 'V-REF-005');

    expect(cycles.length).toBeGreaterThanOrEqual(1);
  });

  it('deep valid tree without cycles produces no V-REF-005', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('root', { children: ['l1-a', 'l1-b'] }),
        group('l1-a', { children: ['l2-a'] }),
        group('l1-b', { children: ['l2-b'] }),
        group('l2-a'),
        group('l2-b'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-REF-005')).toHaveLength(0);
  });

  it('disconnected groups with one cyclic subgraph', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('standalone'),
        group('cyc-a', { children: ['cyc-b'] }),
        group('cyc-b', { children: ['cyc-a'] }),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const cycles = errorsByCode(diags, 'V-REF-005');

    expect(cycles.length).toBeGreaterThanOrEqual(1);
    // Standalone should not be mentioned in cycle errors
    const messages = cycles.map(c => c.message).join(' ');
    expect(messages).not.toContain('standalone');
  });

  it('diamond shape (shared child) without cycle is valid', () => {
    // A -> C, B -> C : not a cycle, just convergence
    const doc = minimalDoc({
      resources: [],
      groups: [
        group('g-a', { children: ['g-c'] }),
        group('g-b', { children: ['g-c'] }),
        group('g-c'),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-REF-005')).toHaveLength(0);
  });
});

// =============================================================================
// Combined errors
// =============================================================================

describe('Stage 2 - Combined semantic errors', () => {

  it('duplicate ID + broken reference reported together', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-1')],
      connections: [conn('c-1', 'r-1', 'ghost')],
    });
    const diags = validate(doc, { profile: 'default' });

    expect(errorsByCode(diags, 'V-ID-001')).toHaveLength(1);
    expect(errorsByCode(diags, 'V-REF-002')).toHaveLength(1);
  });

  it('all Stage 2 diagnostics have stage=2', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-1')],
      connections: [conn('c-1', 'ghost-src', 'ghost-tgt')],
      groups: [
        group('g-1', { members: ['ghost-member'], children: ['g-1'] }),
      ],
    });
    const diags = validate(doc, { profile: 'default' });
    const stage2 = diags.filter(d => d.stage === 2);

    expect(stage2.length).toBeGreaterThan(0);
    for (const d of stage2) {
      expect(d.stage).toBe(2);
    }
  });
});

// =============================================================================
// Capping behavior
// =============================================================================

describe('Stage 2 - Diagnostic capping', () => {

  it('per-code cap limits duplicate ID diagnostics', () => {
    // Create 5 duplicate resources, cap at 2 per code
    const resources = [
      res('dup'), res('dup'), res('dup'), res('dup'), res('dup'),
    ];
    const doc = minimalDoc({ resources });
    const diags = validate(doc, {
      profile: 'default',
      maxDiagnosticsPerCode: 2,
    });

    const idDiags = byCode(diags, 'V-ID-001');
    // 2 real diagnostics + 1 cap message = 3
    expect(idDiags).toHaveLength(3);
    expect(idDiags[2]!.message).toContain('suppressed');
  });

  it('total cap stops accumulation across all codes', () => {
    // Create many broken references to trigger total cap
    const resources = [res('r-1')];
    const connections = Array.from({ length: 10 }, (_, i) =>
      conn(`c-${i}`, 'ghost', 'ghost'),
    );
    const doc = minimalDoc({ resources, connections });
    const diags = validate(doc, {
      profile: 'default',
      maxTotalDiagnostics: 5,
    });

    // Should be capped at 5 + 1 cap summary = 6
    expect(diags.length).toBeLessThanOrEqual(6);
    const capDiag = diags.find(d => d.code === 'V-DIAG-001');
    expect(capDiag).toBeDefined();
  });
});

// =============================================================================
// Custom type prefix - V-TYPE-007
// =============================================================================

describe('Stage 2 - V-TYPE-007: custom type prefix', () => {

  it('osiris. prefix with 3+ segments on resource type → no V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [res('r-1', 'osiris.compute.vm')],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-TYPE-007')).toHaveLength(0);
  });

  it('osiris. prefix with only 2 segments on resource type → V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [res('r-1', 'osiris.something')],
    });
    const diags = validate(doc, { profile: 'default' });
    const errs = errorsByCode(diags, 'V-TYPE-007');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/topology/resources/0/type');
    expect(errs[0]!.message).toContain('osiris.something');
    expect(errs[0]!.message).toContain('fewer than 3 segments');
  });

  it('standard type without osiris. prefix → no V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [res('r-1', 'compute.vm')],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-TYPE-007')).toHaveLength(0);
  });

  it('osiris. prefix with only 2 segments on connection type → V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      connections: [conn('c-1', 'r-1', 'r-2', 'osiris.badtype')],
    });
    const diags = validate(doc, { profile: 'default' });
    const errs = errorsByCode(diags, 'V-TYPE-007');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/topology/connections/0/type');
  });

  it('osiris. prefix with 3+ segments on connection type → no V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [res('r-1'), res('r-2')],
      connections: [conn('c-1', 'r-1', 'r-2', 'osiris.network.custom')],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-TYPE-007')).toHaveLength(0);
  });

  it('osiris. prefix with only 2 segments on group type → V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-1', { type: 'osiris.badtype' })],
    });
    const diags = validate(doc, { profile: 'default' });
    const errs = errorsByCode(diags, 'V-TYPE-007');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/topology/groups/0/type');
  });

  it('osiris. prefix with 3+ segments on group type → no V-TYPE-007', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-1', { type: 'osiris.location.custom' })],
    });
    const diags = validate(doc, { profile: 'default' });
    expect(errorsByCode(diags, 'V-TYPE-007')).toHaveLength(0);
  });

  it('multiple entities with bad prefix → capping works', () => {
    const resources = Array.from({ length: 5 }, (_, i) =>
      res(`r-${i}`, 'osiris.bad'),
    );
    const doc = minimalDoc({ resources });
    const diags = validate(doc, {
      profile: 'default',
      maxDiagnosticsPerCode: 2,
    });

    const typeErrs = byCode(diags, 'V-TYPE-007');
    // 2 real + 1 cap message = 3
    expect(typeErrs).toHaveLength(3);
    expect(typeErrs[2]!.message).toContain('suppressed');
  });
});

// =============================================================================
// Empty / edge-case documents
// =============================================================================

describe('Stage 2 - Edge cases', () => {

  it('empty topology (no connections, no groups) produces zero Stage 2 diagnostics', () => {
    const doc = minimalDoc({ resources: [] });
    const diags = validate(doc, { profile: 'default' });
    const stage2 = diags.filter(d => d.stage === 2);
    expect(stage2).toHaveLength(0);
  });

  it('single resource, no connections, no groups - clean', () => {
    const doc = minimalDoc({ resources: [res('r-only')] });
    const diags = validate(doc, { profile: 'default' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('document with only groups (no resources, no connections) - valid if no members', () => {
    const doc = minimalDoc({
      resources: [],
      groups: [group('g-1'), group('g-2', { children: ['g-1'] })],
    });
    const diags = validate(doc, { profile: 'default' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });
});
