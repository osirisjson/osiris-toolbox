/**
 * OSIRIS JSON Stage 1 - Structural validation unit tests.
 *
 * Tests cover the pre-schema guards and schema validation defined in
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.1 and OSIRIS-1.0 chapter 9.2
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#121-stage-1-mapping-and-emission-policy|OSIRIS-ADG-TLB-CORE-1.0}
 * {@link https://github.com/osirisjson/osiris/blob/main/specification/v1.0/OSIRIS-JSON-v1.0.md#92-minimum-required-fields-baseline-interoperability|OSIRIS-1.0}
 * 
 *   - V-DOC-001: document must be a JSON object
 *   - V-DOC-002: missing required top-level fields
 *   - V-DOC-003: invalid version format (not SemVer)
 *   - V-DOC-004: unsupported OSIRIS major version
 *   - Schema error code attribution (V-RES-001, V-CONN-001, V-GRP-001, etc.)
 *   - Schema resolution precedence (version > $schema > schemaHint)
 *   - Stage 1 capping behavior
 *
 * Uses validate() through the public API with profile 'basic' (L1 only)
 * to isolate structural validation from semantic/domain checks.
 */

import { describe, it, expect } from 'vitest';
import { validate } from '../../src/index.js';
import type { Diagnostic } from '../../src/diagnostic/types.js';

// =============================================================================
// Helpers
// =============================================================================

function errorsByCode(diagnostics: Diagnostic[], code: string): Diagnostic[] {
  return diagnostics.filter(d => d.code === code && d.severity === 'error');
}

// =============================================================================
// V-DOC-001: document must be a JSON object
// =============================================================================
describe('Stage 1 - V-DOC-001: document type guard', () => {

  it('array input emits V-DOC-001', () => {
    const diags = validate([] as unknown as object, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-001');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/');
    expect(errs[0]!.message).toContain('array');
  });

  it('null input emits V-DOC-001', () => {
    const diags = validate(null as unknown as object, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-001');

    expect(errs).toHaveLength(1);
  });

  it('string input emits V-DOC-001', () => {
    const diags = validate('hello' as unknown as object, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-001');

    expect(errs).toHaveLength(1);
  });

  it('number input emits V-DOC-001', () => {
    const diags = validate(42 as unknown as object, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-001');

    expect(errs).toHaveLength(1);
  });

  it('V-DOC-001 short-circuits (no further diagnostics emitted)', () => {
    const diags = validate([] as unknown as object, { profile: 'basic' });
    expect(diags).toHaveLength(1);
    expect(diags[0]!.code).toBe('V-DOC-001');
  });
});


// =============================================================================
// V-DOC-002: missing required top-level fields
// =============================================================================
describe('Stage 1 - V-DOC-002: missing version field', () => {

  it('missing version field emits V-DOC-002', () => {
    const doc = {
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-002');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.message).toContain('version');
  });

  it('missing version short-circuits', () => {
    const doc = {
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    // Only V-DOC-002, no schema validation run
    expect(diags.every(d => d.code === 'V-DOC-002')).toBe(true);
  });

  it('empty object emits V-DOC-002 for missing version', () => {
    const diags = validate({}, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-002');
    expect(errs).toHaveLength(1);
  });
});


// =============================================================================
// V-DOC-003: invalid version format
// =============================================================================
describe('Stage 1 - V-DOC-003: version format', () => {

  it('non-string version emits V-DOC-003', () => {
    const doc = {
      version: 123,
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-003');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/version');
  });

  it('version "1.0" (missing patch) emits V-DOC-003', () => {
    const doc = {
      version: '1.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-003');

    expect(errs).toHaveLength(1);
  });

  it('version "1.0.0-beta" (pre-release) emits V-DOC-003', () => {
    const doc = {
      version: '1.0.0-beta',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-003');

    expect(errs).toHaveLength(1);
  });

  it('empty string version emits V-DOC-003', () => {
    const doc = {
      version: '',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-003');

    expect(errs).toHaveLength(1);
  });
});


// =============================================================================
// V-DOC-004: unsupported OSIRIS major version
// =============================================================================
describe('Stage 1 - V-DOC-004: unsupported major version', () => {

  it('version 2.0.0 emits V-DOC-004', () => {
    const doc = {
      version: '2.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-004');

    expect(errs).toHaveLength(1);
    expect(errs[0]!.path).toBe('/version');
  });

  it('version 0.9.0 emits V-DOC-004', () => {
    const doc = {
      version: '0.9.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-DOC-004');

    expect(errs).toHaveLength(1);
  });

  it('V-DOC-004 short-circuits (no schema validation errors)', () => {
    const doc = {
      version: '99.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    expect(diags).toHaveLength(1);
    expect(diags[0]!.code).toBe('V-DOC-004');
  });
});


// =============================================================================
// Schema error code attribution
// =============================================================================
describe('Stage 1 - Schema error code attribution', () => {

  it('missing metadata emits V-META-001 or V-DOC-002', () => {
    const doc = {
      version: '1.0.0',
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errors = diags.filter(d => d.severity === 'error');

    expect(errors.length).toBeGreaterThan(0);
    // Root-level missing field -> V-DOC-002 or V-META-001
    const codes = errors.map(d => d.code);
    expect(codes.some(c => c === 'V-DOC-002' || c === 'V-META-001')).toBe(true);
  });

  it('missing topology emits structural error', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errors = diags.filter(d => d.severity === 'error');

    expect(errors.length).toBeGreaterThan(0);
  });

  it('resource with missing required fields routes to V-RES-001', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1' }], // missing type and provider
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const resErrors = diags.filter(d => d.code === 'V-RES-001');

    expect(resErrors.length).toBeGreaterThan(0);
  });

  it('connection with missing required fields routes to V-CONN-001', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1', type: 'compute.vm', provider: { name: 'aws' } }],
        connections: [{ id: 'c-1' }], // missing source, target, type
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const connErrors = diags.filter(d => d.code === 'V-CONN-001');

    expect(connErrors.length).toBeGreaterThan(0);
  });

  it('group with missing required fields routes to V-GRP-001', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [],
        groups: [{ id: 'g-1' }], // missing type
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const grpErrors = diags.filter(d => d.code === 'V-GRP-001');

    expect(grpErrors.length).toBeGreaterThan(0);
  });
});


// =============================================================================
// Valid minimal document
// =============================================================================
describe('Stage 1 - Valid documents', () => {

  it('minimal valid document produces zero errors', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('valid document with all sections produces zero errors', () => {
    const doc = {
      version: '1.0.0',
      metadata: {
        timestamp: '2026-01-01T00:00:00Z',
        generator: { name: 'test', version: '1.0.0' },
      },
      topology: {
        resources: [{ id: 'r-1', type: 'compute.vm', provider: { name: 'aws' } }],
        connections: [{ id: 'c-1', source: 'r-1', target: 'r-1', type: 'network.link' }],
        groups: [{ id: 'g-1', type: 'location.region', members: ['r-1'] }],
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });
});


// =============================================================================
// Schema resolution precedence
// =============================================================================
describe('Stage 1 - Schema resolution precedence', () => {

  it('$schema field used for version routing', () => {
    // Document has version 1.0.0 but $schema pointing to v1.0
    const doc = {
      $schema: 'https://osirisjson.org/schema/v1.0/osiris.schema.json',
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('schemaHint overrides $schema and version', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    // schemaHint forces 1.0.0 routing - should still work
    const diags = validate(doc, { profile: 'basic', schemaHint: '1.0.0' });
    const errors = diags.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });
});


// =============================================================================
// Stage 1 capping
// =============================================================================
describe('Stage 1 - Diagnostic capping', () => {

  it('per-code cap limits repetitive schema errors', () => {
    // Create many resources with missing type to trigger many V-RES-001
    const resources = Array.from({ length: 10 }, (_, i) => ({
      id: `r-${i}`,
      // missing type and provider = schema errors
    }));
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources },
    };
    const diags = validate(doc, {
      profile: 'basic',
      maxDiagnosticsPerCode: 3,
    });

    const resErrors = diags.filter(d => d.code === 'V-RES-001');
    // Should have 3 real + 1 cap summary = 4 max
    expect(resErrors.length).toBeLessThanOrEqual(4);
    // At least one cap message
    const hasCap = resErrors.some(d => d.message.includes('suppressed'));
    expect(hasCap).toBe(true);
  });

  it('all Stage 1 diagnostics have severity error (structural)', () => {
    // Per OSIRIS-ADG-TLB-CORE-1.0 section 1.3:
    // "Schema (Level 1) violations MUST always be emitted as error in all profiles"
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1' }], // missing type and provider
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const stage1 = diags.filter(d => d.stage === 1 && d.code !== 'V-DIAG-001');

    for (const d of stage1) {
      expect(d.severity).toBe('error');
    }
  });
});


// =============================================================================
// Stage 1 - Precise code attribution
// =============================================================================
describe('Stage 1 - Precise code attribution', () => {

  it('missing metadata.timestamp -> V-META-001', () => {
    const doc = {
      version: '1.0.0',
      metadata: {},
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-META-001');

    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]!.message).toContain('timestamp');
  });

  it('invalid metadata.timestamp format -> V-META-002', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: 'not-a-date' },
      topology: { resources: [] },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-META-002');

    expect(errs.length).toBeGreaterThan(0);
  });

  it('topology.resources is not an array -> V-TPGY-002', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: 'not-an-array' },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-TPGY-002');

    expect(errs.length).toBeGreaterThan(0);
  });

  it('resource with empty type -> V-RES-004', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1', type: '', provider: { name: 'aws' } }],
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-RES-004');

    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]!.path).toContain('/topology/resources/0/type');
  });

  it('resource with provider as string (not object) -> V-RES-007', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1', type: 'compute.vm', provider: 'aws' }],
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-RES-007');

    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]!.path).toContain('/topology/resources/0/provider');
  });

  it('connection with empty type -> V-CONN-006', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1', type: 'compute.vm', provider: { name: 'aws' } }],
        connections: [{ id: 'c-1', source: 'r-1', target: 'r-1', type: '' }],
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-CONN-006');

    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]!.path).toContain('/topology/connections/0/type');
  });

  it('group with members as string -> V-GRP-006', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [],
        groups: [{ id: 'g-1', type: 'location.region', members: 'not-an-array' }],
      },
    };
    const diags = validate(doc, { profile: 'basic' });
    const errs = errorsByCode(diags, 'V-GRP-006');

    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]!.path).toContain('/topology/groups/0/members');
  });
});


// =============================================================================
// Diagnostic shape compliance
// =============================================================================
describe('Stage 1 - Diagnostic shape', () => {

  it('every diagnostic has required fields per OSIRIS-ADG-TLB-CORE-1.0 section 2.1', () => {
    const doc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: {
        resources: [{ id: 'r-1' }], // triggers schema errors
      },
    };
    const diags = validate(doc, { profile: 'basic' });

    for (const d of diags) {
      expect(d.code).toMatch(/^V-[A-Z]+-\d+$/);
      expect([1, 2, 3]).toContain(d.stage);
      expect(['error', 'warning', 'info']).toContain(d.severity);
      expect(typeof d.message).toBe('string');
      expect(d.message.length).toBeGreaterThan(0);
      expect(typeof d.path).toBe('string');
      // path must be a JSON Pointer (starts with / or is /)
      expect(d.path === '/' || d.path.startsWith('/')).toBe(true);
    }
  });
});
