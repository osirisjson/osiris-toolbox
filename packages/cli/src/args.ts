/**
 * Argument parser for the OSIRIS JSON CLI.
 *
 * Hand-rolled, zero-dependency parser. Validates flag values eagerly and
 * returns a discriminated union: either a resolved CliConfig or an early-exit
 * message (help, version, or error) with the target stream and exit code.
 */
import type { CliConfig, ExitCode } from './types.js';
import { EXIT_SUCCESS, EXIT_OPERATIONAL_ERROR } from './types.js';

const PROFILES = new Set(['basic', 'default', 'strict']);
const FORMATS = new Set(['text', 'json']);
const COLOR_MODES = new Set(['always', 'never', 'auto']);

import { VERSION } from './version.js';

const USAGE = `Usage: osirisjson validate [flags] [inputs...]

Validate OSIRIS JSON documents.

Inputs:
  <file>          Validate a single file
  <file> <file>   Validate multiple files
  <dir>           Validate all .json files in a directory (non-recursive)
  -               Read from stdin

Flags:
  --profile <basic|default|strict>   Validation profile (default: default)
  --format  <text|json>              Output format (default: text)
  --color   <always|never|auto>      Color mode (default: auto)
  --schema  <path>                   Override schema resolution with a local file
  --verbose                          Show detailed diagnostics (text format only)
  --help, -h                         Show this help message
  --version, -v                      Show version

Examples:
  osirisjson validate topology.json
  osirisjson validate --profile strict --format json ./exports/
  cat doc.json | osirisjson validate -

Documentation: https://osirisjson.org/en/docs`;

export type ParseResult =
  | { ok: true; config: CliConfig }
  | { ok: false; exitCode: ExitCode; message: string; stream: 'stdout' | 'stderr' };

export function parseArgs(argv: string[], isTTY: boolean): ParseResult {
  // Skip node and script path - expect raw args after "osirisjson"
  const args = [...argv];

  // Pre-scan for --help/-h and --version/-v (can appear anywhere)
  if (args.includes('--help') || args.includes('-h')) {
    return { ok: false, exitCode: EXIT_SUCCESS, message: USAGE, stream: 'stdout' };
  }
  if (args.includes('--version') || args.includes('-v')) {
    return { ok: false, exitCode: EXIT_SUCCESS, message: VERSION, stream: 'stdout' };
  }

  // Expect "validate" as the first argument (the only command for now)
  const command = args.shift();
  if (command !== 'validate') {
    if (command === undefined) {
      return { ok: false, exitCode: EXIT_OPERATIONAL_ERROR, message: USAGE, stream: 'stdout' };
    }
    return {
      ok: false,
      exitCode: EXIT_OPERATIONAL_ERROR,
      message: `Unknown command: ${command}. Run "osirisjson --help" for usage.`,
      stream: 'stderr',
    };
  }

  let profile: CliConfig['profile'] = 'default';
  let format: CliConfig['format'] = 'text';
  let color: CliConfig['color'] = 'auto';
  let verbose = false;
  let schemaHint: string | undefined;
  const inputs: string[] = [];

  let i = 0;
  while (i < args.length) {
    const arg = args[i]!;

    if (arg === '--profile') {
      const val = args[++i];
      if (val === undefined || !PROFILES.has(val)) {
        return {
          ok: false,
          exitCode: EXIT_OPERATIONAL_ERROR,
          message: `Invalid --profile value: ${val ?? '(missing)'}. Expected: basic, default, strict.`,
          stream: 'stderr',
        };
      }
      profile = val as CliConfig['profile'];
    } else if (arg === '--format') {
      const val = args[++i];
      if (val === undefined || !FORMATS.has(val)) {
        return {
          ok: false,
          exitCode: EXIT_OPERATIONAL_ERROR,
          message: `Invalid --format value: ${val ?? '(missing)'}. Expected: text, json.`,
          stream: 'stderr',
        };
      }
      format = val as CliConfig['format'];
    } else if (arg === '--color') {
      const val = args[++i];
      if (val === undefined || !COLOR_MODES.has(val)) {
        return {
          ok: false,
          exitCode: EXIT_OPERATIONAL_ERROR,
          message: `Invalid --color value: ${val ?? '(missing)'}. Expected: always, never, auto.`,
          stream: 'stderr',
        };
      }
      color = val as CliConfig['color'];
    } else if (arg === '--verbose') {
      verbose = true;
    } else if (arg === '--schema') {
      const val = args[++i];
      if (val === undefined) {
        return {
          ok: false,
          exitCode: EXIT_OPERATIONAL_ERROR,
          message: `Missing value for --schema.`,
          stream: 'stderr',
        };
      }
      schemaHint = val;
    } else if (arg.startsWith('--')) {
      return {
        ok: false,
        exitCode: EXIT_OPERATIONAL_ERROR,
        message: `Unknown flag: ${arg}. Run "osirisjson --help" for usage.`,
        stream: 'stderr',
      };
    } else {
      inputs.push(arg);
    }
    i++;
  }

  // No inputs: imply stdin if non-TTY, error if TTY
  if (inputs.length === 0) {
    if (isTTY) {
      return {
        ok: false,
        exitCode: EXIT_OPERATIONAL_ERROR,
        message: `No input files specified. Run "osirisjson --help" for usage.`,
        stream: 'stderr',
      };
    }
    inputs.push('-');
  }

  const config: CliConfig = { command: 'validate', inputs, profile, format, color, verbose };
  if (schemaHint !== undefined) {
    config.schemaHint = schemaHint;
  }
  return { ok: true, config };
}
