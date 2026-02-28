import { describe, it, expect, beforeEach } from 'vitest';
import { setColorEnabled } from '../../src/color.js';
import { formatTextResult, formatText, renderTable } from '../../src/format-text.js';
import type { FileResult } from '../../src/types.js';

describe('formatTextResult', () => {
  beforeEach(() => {
    setColorEnabled(false);
  });

  it('renders diagnostic with 1-based line:col', () => {
    const result: FileResult = {
      file: 'test.json',
      profile: 'default',
      diagnostics: [{
        code: 'V-DOC-001',
        stage: 1,
        severity: 'error',
        message: 'Something wrong',
        path: '/',
        range: { start: { line: 0, character: 0 }, end: { line: 0, character: 5 } },
      }],
    };
    const { stdout } = formatTextResult(result);
    expect(stdout).toContain('test.json:1:1');
    expect(stdout).toContain('error');
    expect(stdout).toContain('V-DOC-001');
    expect(stdout).toContain('Something wrong');
  });

  it('renders code snippet when source text provided', () => {
    const source = '{\n  "version": "1.0.0",\n  "bad": true\n}';
    const result: FileResult = {
      file: 'test.json',
      profile: 'default',
      diagnostics: [{
        code: 'V-DOC-002',
        stage: 1,
        severity: 'error',
        message: 'Missing field',
        path: '/',
        range: { start: { line: 1, character: 2 }, end: { line: 1, character: 11 } },
      }],
    };
    const { stdout } = formatTextResult(result, source);
    expect(stdout).toContain('test.json:2:3'); // 1-based
    expect(stdout).toContain('"version"');
  });

  it('renders operational error to stderr', () => {
    const result: FileResult = {
      file: 'missing.json',
      profile: 'default',
      operationalError: { kind: 'file_not_found', message: 'File not found: missing.json' },
    };
    const { stdout, stderr } = formatTextResult(result);
    expect(stdout).toBe('');
    expect(stderr).toContain('missing.json');
    expect(stderr).toContain('File not found');
  });

  it('shows valid confirmation for no diagnostics', () => {
    const result: FileResult = {
      file: 'test.json',
      profile: 'default',
      diagnostics: [],
    };
    const { stdout, stderr } = formatTextResult(result);
    expect(stdout).toBe('');
    expect(stderr).toContain('test.json');
    expect(stderr).toContain('valid');
  });

  it('renders summary line to stderr with counts', () => {
    const result: FileResult = {
      file: 'test.json',
      profile: 'default',
      diagnostics: [
        { code: 'V-DOC-001', stage: 1, severity: 'error', message: 'a', path: '/' },
        { code: 'V-DOC-002', stage: 1, severity: 'error', message: 'b', path: '/' },
        { code: 'V-DOM-001', stage: 3, severity: 'warning', message: 'c', path: '/' },
      ],
    };
    const { stderr } = formatTextResult(result);
    expect(stderr).toContain('2 errors');
    expect(stderr).toContain('1 warning');
    expect(stderr).toContain('test.json');
  });
});

describe('renderTable', () => {
  beforeEach(() => {
    setColorEnabled(false);
  });

  it('renders a table with header, rows, separator and footer', () => {
    const results: FileResult[] = [
      { file: 'good.json', profile: 'default', diagnostics: [] },
      {
        file: 'bad.json', profile: 'default', diagnostics: [
          { code: 'V-DOC-001', stage: 1, severity: 'error', message: 'err', path: '/' },
          { code: 'V-DOM-001', stage: 3, severity: 'warning', message: 'warn', path: '/' },
        ],
      },
      {
        file: 'missing.json', profile: 'default',
        operationalError: { kind: 'file_not_found', message: 'File not found' },
      },
    ];
    const table = renderTable(results);
    expect(table).toContain('Status');
    expect(table).toContain('File');
    expect(table).toContain('PASS');
    expect(table).toContain('FAIL');
    expect(table).toContain('ERROR');
    expect(table).toContain('good.json');
    expect(table).toContain('bad.json');
    expect(table).toContain('missing.json');
    expect(table).toContain('3 files | 1 passed | 1 failed | 1 error');
  });

  it('shows basename only for file paths', () => {
    const results: FileResult[] = [
      { file: '/long/path/to/file.json', profile: 'default', diagnostics: [] },
    ];
    const table = renderTable(results);
    expect(table).toContain('file.json');
    expect(table).not.toContain('/long/path/to/');
  });

  it('shows <stdin> for stdin input', () => {
    const results: FileResult[] = [
      { file: '-', profile: 'default', diagnostics: [] },
    ];
    const table = renderTable(results);
    expect(table).toContain('<stdin>');
  });

  it('shows dash counts for operational errors', () => {
    const results: FileResult[] = [
      {
        file: 'err.json', profile: 'default',
        operationalError: { kind: 'read_error', message: 'Cannot read' },
      },
    ];
    const table = renderTable(results);
    // Errors/Warnings/Info columns should show "-"
    const lines = table.split('\n');
    const dataLine = lines.find(l => l.includes('ERROR'))!;
    const dashes = dataLine.match(/-/g) ?? [];
    expect(dashes.length).toBeGreaterThanOrEqual(3);
  });

  it('singular footer for 1 file', () => {
    const results: FileResult[] = [
      { file: 'one.json', profile: 'default', diagnostics: [] },
    ];
    const table = renderTable(results);
    expect(table).toContain('1 file |');
  });
});

describe('formatText', () => {
  beforeEach(() => {
    setColorEnabled(false);
  });

  it('default mode emits table to stderr, no stdout', () => {
    const results: FileResult[] = [
      {
        file: 'a.json',
        profile: 'default',
        diagnostics: [
          { code: 'V-DOC-001', stage: 1, severity: 'error', message: 'err', path: '/' },
        ],
      },
      {
        file: 'b.json',
        profile: 'default',
        diagnostics: [],
      },
    ];
    const { stdout, stderr } = formatText(results, new Map(), false);
    expect(stdout).toBe('');
    expect(stderr).toContain('FAIL');
    expect(stderr).toContain('PASS');
    expect(stderr).toContain('2 files');
  });

  it('verbose mode emits diagnostics to stdout and table to stderr', () => {
    const results: FileResult[] = [
      {
        file: 'a.json',
        profile: 'default',
        diagnostics: [
          { code: 'V-DOC-001', stage: 1, severity: 'error', message: 'err', path: '/' },
        ],
      },
    ];
    const { stdout, stderr } = formatText(results, new Map(), true);
    expect(stdout).toContain('a.json');
    expect(stdout).toContain('V-DOC-001');
    expect(stderr).toContain('FAIL');
    expect(stderr).toContain('1 file');
  });
});
