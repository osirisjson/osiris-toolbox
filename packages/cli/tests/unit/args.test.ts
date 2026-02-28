import { describe, it, expect } from 'vitest';
import { parseArgs } from '../../src/args.js';

describe('parseArgs', () => {
  const TTY = true;
  const NON_TTY = false;

  describe('--help / -h', () => {
    it('returns help on --help', () => {
      const r = parseArgs(['--help'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(0);
        expect(r.stream).toBe('stdout');
        expect(r.message).toContain('Usage:');
      }
    });

    it('returns help on -h', () => {
      const r = parseArgs(['-h'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.exitCode).toBe(0);
    });

    it('--help takes precedence even with other flags', () => {
      const r = parseArgs(['validate', '--profile', 'strict', '--help'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.exitCode).toBe(0);
    });
  });

  describe('--version / -v', () => {
    it('returns version on --version', () => {
      const r = parseArgs(['--version'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(0);
        expect(r.message).toBe('0.1.0');
        expect(r.stream).toBe('stdout');
      }
    });

    it('returns version on -v', () => {
      const r = parseArgs(['-v'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toBe('0.1.0');
    });
  });

  describe('validate command', () => {
    it('parses minimal validate with file', () => {
      const r = parseArgs(['validate', 'file.json'], TTY);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.config.command).toBe('validate');
        expect(r.config.inputs).toEqual(['file.json']);
        expect(r.config.profile).toBe('default');
        expect(r.config.format).toBe('text');
        expect(r.config.color).toBe('auto');
        expect(r.config.verbose).toBe(false);
      }
    });

    it('parses all flags', () => {
      const r = parseArgs([
        'validate', '--profile', 'strict', '--format', 'json',
        '--color', 'never', '--schema', '/path/to/schema.json', 'a.json', 'b.json',
      ], TTY);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.config.profile).toBe('strict');
        expect(r.config.format).toBe('json');
        expect(r.config.color).toBe('never');
        expect(r.config.schemaHint).toBe('/path/to/schema.json');
        expect(r.config.inputs).toEqual(['a.json', 'b.json']);
      }
    });

    it('parses --verbose flag', () => {
      const r = parseArgs(['validate', '--verbose', 'file.json'], TTY);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.config.verbose).toBe(true);
      }
    });

    it('implies stdin when no inputs and non-TTY', () => {
      const r = parseArgs(['validate'], NON_TTY);
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.config.inputs).toEqual(['-']);
    });

    it('errors when no inputs and TTY', () => {
      const r = parseArgs(['validate'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.stream).toBe('stderr');
      }
    });
  });

  describe('error cases', () => {
    it('rejects unknown command', () => {
      const r = parseArgs(['lint', 'file.json'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.message).toContain('Unknown command');
      }
    });

    it('rejects unknown flag', () => {
      const r = parseArgs(['validate', '--foo', 'file.json'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.message).toContain('Unknown flag');
      }
    });

    it('rejects invalid profile', () => {
      const r = parseArgs(['validate', '--profile', 'nope', 'f.json'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.message).toContain('Invalid --profile');
      }
    });

    it('rejects missing --schema value', () => {
      const r = parseArgs(['validate', '--schema'], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.message).toContain('Missing value for --schema');
      }
    });

    it('shows usage when no command given', () => {
      const r = parseArgs([], TTY);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.exitCode).toBe(2);
        expect(r.stream).toBe('stdout');
        expect(r.message).toContain('Usage:');
      }
    });
  });
});
