/**
 * OSIRIS JSON Unit tests for the schema loader - version routing, Ajv cache and diagnostics.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { resolveSchema, supportedSchemaKeys, _clearCacheForTesting } from '../../src/engine/loader.js';

beforeEach(() => {
  _clearCacheForTesting();
});

describe('resolveSchema - version routing', () => {

  it('resolves a supported exact version (1.0.0)', () => {
    const result = resolveSchema('1.0.0');
    expect(result).not.toBeNull();
    expect(result!.resolvedKey).toBe('1.0');
    expect(result!.fallbackDiagnostics).toHaveLength(0);
  });

  it('ignores PATCH differences (1.0.99 resolves to 1.0)', () => {
    const result = resolveSchema('1.0.99');
    expect(result).not.toBeNull();
    expect(result!.resolvedKey).toBe('1.0');
    expect(result!.fallbackDiagnostics).toHaveLength(0);
  });

  it('returns null for unsupported MAJOR (2.0.0)', () => {
    expect(resolveSchema('2.0.0')).toBeNull();
  });

  it('returns null for unsupported MAJOR (0.9.0)', () => {
    expect(resolveSchema('0.9.0')).toBeNull();
  });

  it('returns null for non-SemVer string', () => {
    expect(resolveSchema('not-a-version')).toBeNull();
    expect(resolveSchema('1.0')).toBeNull();
    expect(resolveSchema('1.0.0-beta')).toBeNull();
  });

  it('emits V-DOC-005 when MINOR is newer than supported', () => {
    // 1.99.0 -> MINOR 99 > best supported MINOR 0 -> fallback to 1.0
    const result = resolveSchema('1.99.0');
    expect(result).not.toBeNull();
    expect(result!.resolvedKey).toBe('1.0');
    expect(result!.fallbackDiagnostics).toHaveLength(1);
    expect(result!.fallbackDiagnostics[0]!.code).toBe('V-DOC-005');
    expect(result!.fallbackDiagnostics[0]!.severity).toBe('warning');
    expect(result!.fallbackDiagnostics[0]!.path).toBe('/version');
  });

  it('caches the compiled validator (same reference returned)', () => {
    const r1 = resolveSchema('1.0.0');
    const r2 = resolveSchema('1.0.0');
    expect(r1!.validator).toBe(r2!.validator); // same compiled function
  });

  it('the compiled validator accepts a minimal valid document', () => {
    const result = resolveSchema('1.0.0');
    const minimalDoc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      topology: { resources: [] },
    };
    const valid = result!.validator(minimalDoc);
    expect(valid).toBe(true);
    expect(result!.validator.errors).toBeNull();
  });

  it('the compiled validator rejects a document missing topology', () => {
    const result = resolveSchema('1.0.0');
    const badDoc = {
      version: '1.0.0',
      metadata: { timestamp: '2026-01-01T00:00:00Z' },
      // topology intentionally missing
    };
    const valid = result!.validator(badDoc);
    expect(valid).toBe(false);
    expect(result!.validator.errors).not.toBeNull();
  });
});

describe('supportedSchemaKeys', () => {
  it('includes "1.0"', () => {
    expect(supportedSchemaKeys()).toContain('1.0');
  });
});