import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { normalizePath, resolveInputs, readFileContent } from '../../src/input.js';

const FIXTURES_DIR = join(import.meta.dirname, '../../../core/tests/fixtures/v1.0');

describe('normalizePath', () => {
  it('replaces backslashes with forward slashes', () => {
    expect(normalizePath('a\\b\\c')).toBe('a/b/c');
  });

  it('leaves forward slashes unchanged', () => {
    expect(normalizePath('a/b/c')).toBe('a/b/c');
  });
});

describe('resolveInputs', () => {
  it('passes through stdin marker', async () => {
    const entries = await resolveInputs(['-']);
    expect(entries).toEqual([{ file: '-' }]);
  });

  it('passes through single file path', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const entries = await resolveInputs([file]);
    expect(entries).toHaveLength(1);
    expect(entries[0]!.file).toContain('osiris_minimal_cloud_provider_infrastructure.json');
  });

  it('expands directory to sorted .json files', async () => {
    const dir = join(FIXTURES_DIR, 'IT/cloud');
    const entries = await resolveInputs([dir]);
    expect(entries.length).toBeGreaterThan(0);
    for (const e of entries) {
      expect(e.file).toMatch(/\.json$/);
    }
    // Verify sorted
    const files = entries.map((e) => e.file);
    const sorted = [...files].sort();
    expect(files).toEqual(sorted);
  });

  it('includes non-existent files so runner can report errors', async () => {
    const entries = await resolveInputs(['/nonexistent/file.json']);
    expect(entries).toHaveLength(1);
    expect(entries[0]!.file).toBe('/nonexistent/file.json');
  });
});

describe('readFileContent', () => {
  it('reads an existing file', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await readFileContent(file);
    expect('content' in result).toBe(true);
    if ('content' in result) {
      expect(result.content).toContain('"version"');
    }
  });

  it('returns file_not_found for missing file', async () => {
    const result = await readFileContent('/nonexistent/file.json');
    expect('error' in result).toBe(true);
    if ('error' in result) {
      expect(result.error.kind).toBe('file_not_found');
    }
  });
});
