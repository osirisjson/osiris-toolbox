/**
 * Shared internal types for the OSIRIS JSON CLI.
 *
 * Defines the configuration surface parsed from argv, per-file result
 * containers, and the JSON output envelope. Exit codes follow
 * OSIRIS-ADG-TLB-CLI-1.0 section 2.2.
 * 
 * Back-reference: OSIRIS-ADG-TLB-CLI-1.0 section 2.2
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CLI.md#2-command-orchestration|OSIRIS-ADG-TLB-CLI-1.0}
 */
import type { ValidationProfile, Diagnostic, Severity } from '@osirisjson/core';

/** Exit code constants matching OSIRIS-ADG-TLB-CLI-1.0 section 2.2 */
export const EXIT_SUCCESS = 0 as const;
export const EXIT_VALIDATION_ERROR = 1 as const;
export const EXIT_OPERATIONAL_ERROR = 2 as const;

export type ExitCode =
  | typeof EXIT_SUCCESS
  | typeof EXIT_VALIDATION_ERROR
  | typeof EXIT_OPERATIONAL_ERROR;

export interface CliConfig {
  command: 'validate';
  inputs: string[];
  profile: ValidationProfile;
  format: 'text' | 'json';
  color: 'always' | 'never' | 'auto';
  verbose: boolean;
  schemaHint?: string;
}

export type OperationalErrorKind =
  | 'file_not_found'
  | 'read_error'
  | 'invalid_json';

export interface OperationalError {
  kind: OperationalErrorKind;
  message: string;
}

export interface FileResult {
  file: string;
  profile: ValidationProfile;
  diagnostics?: Diagnostic[];
  operationalError?: OperationalError;
}

export interface ResultEnvelope {
  file: string;
  status: 'success' | 'validation_error' | 'operational_error';
  valid: boolean;
  profile: ValidationProfile;
  counts: Record<Severity, number>;
  diagnostics?: Diagnostic[];
  operationalError?: OperationalError;
}
