import { describe, it, expect } from 'vitest';
import { buildEnvelope, formatJson } from '../../src/format-json.js';
import type { FileResult } from '../../src/types.js';

describe('buildEnvelope', () => {
  it('builds success envelope', () => {
    const result: FileResult = {
      file: 'test.json',
      profile: 'default',
      diagnostics: [],
    };
    const env = buildEnvelope(result);
    expect(env.status).toBe('success');
    expect(env.valid).toBe(true);
    expect(env.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(env.diagnostics).toEqual([]);
    expect(env.operationalError).toBeUndefined();
  });

  it('builds validation_error envelope', () => {
    const result: FileResult = {
      file: 'test.json',
      profile: 'strict',
      diagnostics: [
        { code: 'V-DOC-001', stage: 1, severity: 'error', message: 'bad', path: '/' },
        { code: 'V-DOM-001', stage: 3, severity: 'warning', message: 'hint', path: '/a' },
      ],
    };
    const env = buildEnvelope(result);
    expect(env.status).toBe('validation_error');
    expect(env.valid).toBe(false);
    expect(env.counts).toEqual({ error: 1, warning: 1, info: 0 });
    expect(env.diagnostics).toHaveLength(2);
  });

  it('builds operational_error envelope', () => {
    const result: FileResult = {
      file: 'missing.json',
      profile: 'default',
      operationalError: { kind: 'file_not_found', message: 'File not found: missing.json' },
    };
    const env = buildEnvelope(result);
    expect(env.status).toBe('operational_error');
    expect(env.valid).toBe(false);
    expect(env.operationalError).toBeDefined();
    expect(env.diagnostics).toBeUndefined();
  });
});

describe('formatJson', () => {
  it('produces pretty JSON for single result', () => {
    const results: FileResult[] = [{
      file: 'test.json',
      profile: 'default',
      diagnostics: [],
    }];
    const output = formatJson(results);
    const parsed = JSON.parse(output);
    expect(parsed.file).toBe('test.json');
    expect(output).toContain('\n'); // Better printed
  });

  it('produces NDJSON for multiple results', () => {
    const results: FileResult[] = [
      { file: 'a.json', profile: 'default', diagnostics: [] },
      { file: 'b.json', profile: 'default', diagnostics: [] },
    ];
    const output = formatJson(results);
    const lines = output.split('\n');
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]!).file).toBe('a.json');
    expect(JSON.parse(lines[1]!).file).toBe('b.json');
  });
});
