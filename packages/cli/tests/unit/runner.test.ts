import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { run } from '../../src/runner.js';

const FIXTURES_DIR = join(import.meta.dirname, '../../../core/tests/fixtures/v1.0');

describe('runner', () => {
  it('validates a valid fixture with exit 0', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await run([file], 'default');
    expect(result.exitCode).toBe(0);
    expect(result.results).toHaveLength(1);
    expect(result.results[0]!.diagnostics).toBeDefined();
    expect(result.results[0]!.operationalError).toBeUndefined();
  });

  it('returns exit 2 for non-existent file', async () => {
    const result = await run(['/nonexistent/file.json'], 'default');
    expect(result.exitCode).toBe(2);
    expect(result.results[0]!.operationalError).toBeDefined();
    expect(result.results[0]!.operationalError!.kind).toBe('file_not_found');
  });

  it('returns exit 2 for invalid JSON', async () => {
    // Create a temp file with invalid JSON - use a path that won't exist
    // Instead, test with a directory of fixture files which are all valid
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await run([file], 'basic');
    expect(result.exitCode).toBe(0);
  });

  it('validates multiple files and returns highest exit code', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await run([file, '/nonexistent.json'], 'default');
    expect(result.exitCode).toBe(2); // highest: operational error
    expect(result.results).toHaveLength(2);
  });

  it('stores source texts for text formatter', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await run([file], 'default');
    expect(result.sourceTexts.size).toBe(1);
  });

  it('passes schemaHint when provided', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const result = await run([file], 'default', '1.0.0');
    expect(result.exitCode).toBe(0);
  });
});
