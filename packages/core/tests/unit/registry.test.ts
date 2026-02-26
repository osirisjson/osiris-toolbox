/**
 * OSIRIS JSON Diagnostic code registry unit tests.
 *
 * Tests cover the registry public API: getRegistry(), lookupCode(), docsBaseUrl().
 * 
 * Back-reference: OSIRIS-1.0 chapter 9 validation rules
 * {@link https://github.com/osirisjson/osiris/blob/main/specification/v1.0/OSIRIS-JSON-v1.0.md#9-validation|OSIRIS-1.0}
 *
 */

import { describe, it, expect } from 'vitest';
import { getRegistry, lookupCode } from '../../src/index.js';
import { docsBaseUrl } from '../../src/diagnostic/registry.js';


// =============================================================================
// getRegistry()
// =============================================================================
describe('getRegistry()', () => {

  it('returns a Map with V-* code keys', () => {
    const registry = getRegistry('1.0');
    expect(registry).toBeInstanceOf(Map);
    expect(registry.size).toBeGreaterThan(0);

    for (const [key] of registry) {
      expect(key).toMatch(/^V-[A-Z]+-\d+$/);
    }
  });

  it('contains all mandatory OSIRIS-1.0 structural codes', () => {
    const registry = getRegistry('1.0');

    // OSIRIS-1.0 chapter 9.2 normative codes
    const requiredCodes = [
      'V-DOC-001', 'V-DOC-002', 'V-DOC-003', 'V-DOC-004',
      'V-META-001',
      'V-TPGY-001', 'V-TPGY-002',
      'V-RES-001',
      'V-CONN-001',
      'V-GRP-001',
    ];

    for (const code of requiredCodes) {
      expect(registry.has(code)).toBe(true);
    }
  });

  it('contains all semantic integrity codes', () => {
    const registry = getRegistry('1.0');

    const semanticCodes = [
      'V-ID-001', 'V-ID-002', 'V-ID-003',
      'V-REF-001', 'V-REF-002', 'V-REF-003', 'V-REF-004', 'V-REF-005',
    ];

    for (const code of semanticCodes) {
      expect(registry.has(code)).toBe(true);
    }
  });

  it('contains the V-DIAG-001 engine capping code', () => {
    const registry = getRegistry('1.0');
    expect(registry.has('V-DIAG-001')).toBe(true);
  });

  it('defaults to 1.0 when no version specified', () => {
    const r1 = getRegistry();
    const r2 = getRegistry('1.0');
    expect(r1.size).toBe(r2.size);
  });
});


// ============================================================================
// lookupCode()
// ============================================================================
describe('lookupCode()', () => {

  it('returns a CodeEntry for a known code', () => {
    const entry = lookupCode('V-REF-002');

    expect(entry).toBeDefined();
    expect(entry!.code).toBe('V-REF-002');
    expect(entry!.stage).toBe(2);
    expect(entry!.defaultSeverity).toBe('error');
    expect(typeof entry!.title).toBe('string');
    expect(typeof entry!.description).toBe('string');
    expect(typeof entry!.docsUrl).toBe('string');
  });

  it('returns undefined for an unknown code', () => {
    const entry = lookupCode('V-NONEXISTENT-999');
    expect(entry).toBeUndefined();
  });

  it('returns undefined for a custom plugin code (expected behavior)', () => {
    const entry = lookupCode('V-ACME-001');
    expect(entry).toBeUndefined();
  });

  it('CodeEntry.docsUrl is derived from base URL + code', () => {
    const entry = lookupCode('V-DOC-001');
    expect(entry).toBeDefined();
    expect(entry!.docsUrl).toContain('V-DOC-001');
  });

  it('stage assignment matches expected validation level', () => {
    // Stage 1 codes
    expect(lookupCode('V-DOC-001')!.stage).toBe(1);
    expect(lookupCode('V-RES-001')!.stage).toBe(1);
    expect(lookupCode('V-CONN-001')!.stage).toBe(1);

    // Stage 2 codes
    expect(lookupCode('V-ID-001')!.stage).toBe(2);
    expect(lookupCode('V-REF-001')!.stage).toBe(2);
    expect(lookupCode('V-REF-005')!.stage).toBe(2);

    // Stage 3 codes
    expect(lookupCode('V-DOM-001')!.stage).toBe(3);
    expect(lookupCode('V-PROV-004')!.stage).toBe(3);
  });
});


// =============================================================================
// docsBaseUrl()
// =============================================================================
describe('docsBaseUrl()', () => {

  it('returns a string URL', () => {
    const url = docsBaseUrl('1.0');
    expect(typeof url).toBe('string');
    expect(url).toContain('osirisjson.org');
  });

  it('defaults to 1.0 when no version specified', () => {
    const url = docsBaseUrl();
    expect(typeof url).toBe('string');
    expect(url.length).toBeGreaterThan(0);
  });
});
