import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { join } from 'node:path';

const CLI = join(import.meta.dirname, '../../dist/cli.js');
const FIXTURES_DIR = join(import.meta.dirname, '../../../core/tests/fixtures/v1.0');

function exec(
  args: string[],
  options?: { stdin?: string },
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve) => {
    const child = execFile('node', [CLI, ...args], (error, stdout, stderr) => {
      resolve({
        stdout,
        stderr,
        code: error ? error.code as unknown as number : 0,
      });
    });
    if (options?.stdin !== undefined) {
      child.stdin!.end(options.stdin);
    }
  });
}

describe('CLI integration', () => {
  it('--help exits 0 with usage text', async () => {
    const { stdout, code } = await exec(['--help']);
    expect(code).toBe(0);
    expect(stdout).toContain('Usage:');
  });

  it('--version exits 0 with version string', async () => {
    const { stdout, code } = await exec(['--version']);
    expect(code).toBe(0);
    expect(stdout.trim()).toBe('0.1.0');
  });

  it('validates a valid fixture with exit 0', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const { code } = await exec(['validate', '--color', 'never', file]);
    expect(code).toBe(0);
  });

  it('exits 2 for non-existent file', async () => {
    const { code, stderr } = await exec(['validate', '--color', 'never', '/nonexistent/file.json']);
    expect(code).toBe(2);
    expect(stderr).toContain('ERROR');
  });

  it('exits 2 for invalid JSON', async () => {
    const { code } = await exec(['validate', '--format', 'json', '-'], { stdin: '{bad json' });
    expect(code).toBe(2);
  });

  it('--format json produces parseable JSON envelope', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const { stdout, code } = await exec(['validate', '--format', 'json', file]);
    expect(code).toBe(0);
    const envelope = JSON.parse(stdout);
    expect(envelope.status).toBe('success');
    expect(envelope.valid).toBe(true);
    expect(envelope.profile).toBe('default');
    expect(envelope.counts).toEqual({ error: 0, warning: 0, info: 0 });
    expect(Array.isArray(envelope.diagnostics)).toBe(true);
  });

  it('--format json with operational error omits diagnostics', async () => {
    const { stdout, code } = await exec(['validate', '--format', 'json', '/nonexistent.json']);
    expect(code).toBe(2);
    const envelope = JSON.parse(stdout);
    expect(envelope.status).toBe('operational_error');
    expect(envelope.operationalError).toBeDefined();
    expect(envelope.diagnostics).toBeUndefined();
  });

  it('validates empty object with validation errors', async () => {
    const { stdout, code } = await exec(['validate', '--format', 'json', '-'], { stdin: '{}' });
    expect(code).toBe(1);
    const envelope = JSON.parse(stdout);
    expect(envelope.status).toBe('validation_error');
    expect(envelope.valid).toBe(false);
    expect(envelope.diagnostics.length).toBeGreaterThan(0);
  });

  it('multi-file produces NDJSON', async () => {
    const file1 = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const file2 = join(FIXTURES_DIR, 'IT/on-premise/osiris_minimal_on_premise_infrastructure.json');
    const { stdout, code } = await exec(['validate', '--format', 'json', file1, file2]);
    expect(code).toBe(0);
    const lines = stdout.trim().split('\n');
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const parsed = JSON.parse(line);
      expect(parsed.status).toBe('success');
    }
  });

  it('multi-file exit code is highest', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const { code } = await exec(['validate', '--format', 'json', file, '/nonexistent.json']);
    expect(code).toBe(2);
  });

  it('stdin pipe works', async () => {
    const { stdout, code } = await exec(
      ['validate', '--format', 'json', '-'],
      { stdin: '{"version":"1.0.0","$schema":"https://osirisjson.org/schema/v1.0/osiris.schema.json","metadata":{"timestamp":"2026-01-01T00:00:00Z","generator":{"name":"test","version":"1.0.0"},"scope":{"layer":"infrastructure"}},"topology":{"resources":[]}}' },
    );
    expect(code).toBe(0);
    const envelope = JSON.parse(stdout);
    expect(envelope.file).toBe('-');
    expect(envelope.status).toBe('success');
  });

  it('unknown flag exits 2', async () => {
    const { code, stderr } = await exec(['validate', '--unknown']);
    expect(code).toBe(2);
    expect(stderr).toContain('Unknown flag');
  });

  it('text output shows table summary on stderr', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const { stderr, code } = await exec(['validate', '--color', 'never', file]);
    expect(code).toBe(0);
    expect(stderr).toContain('PASS');
    expect(stderr).toContain('1 file');
  });

  it('--verbose shows diagnostics on stdout and table on stderr', async () => {
    const { stdout, stderr, code } = await exec(
      ['validate', '--color', 'never', '--verbose', '-'],
      { stdin: '{}' },
    );
    expect(code).toBe(1);
    expect(stdout).toContain('error');
    expect(stderr).toContain('FAIL');
    expect(stderr).toContain('1 file');
  });

  it('--profile basic passes through to core', async () => {
    const file = join(FIXTURES_DIR, 'IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    const { stdout, code } = await exec(['validate', '--format', 'json', '--profile', 'basic', file]);
    expect(code).toBe(0);
    const envelope = JSON.parse(stdout);
    expect(envelope.profile).toBe('basic');
  });

  it('directory expansion validates all .json files', async () => {
    const dir = join(FIXTURES_DIR, 'IT/hyperscalers');
    const { stdout, code } = await exec(['validate', '--format', 'json', dir]);
    expect(code).toBe(0);
    // Multiple files -> NDJSON (one compact JSON per line)
    const lines = stdout.trim().split('\n');
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      const parsed = JSON.parse(line);
      expect(parsed.status).toBe('success');
    }
  });
});
