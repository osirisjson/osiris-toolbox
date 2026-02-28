/**
 * OSIRIS JSON Validation runner - orchestrates the read -> parse -> validate pipeline.
 *
 * Iterates resolved inputs, delegates validation to `@osirisjson/core`,
 * and collects per-file results with source texts for snippet rendering.
 * Exit code is the highest across all files (2 > 1 > 0).
 */
import { validate } from '@osirisjson/core';
import type { ValidationProfile } from '@osirisjson/core';
import type { FileResult, ExitCode } from './types.js';
import { EXIT_SUCCESS, EXIT_VALIDATION_ERROR, EXIT_OPERATIONAL_ERROR } from './types.js';
import { resolveInputs, readFileContent, readStdin, normalizePath } from './input.js';

export interface RunResult {
  results: FileResult[];
  exitCode: ExitCode;
  // Source texts keyed by file path, for text formatter snippet rendering
  sourceTexts: Map<string, string>;
}

export async function run(
  inputs: string[],
  profile: ValidationProfile,
  schemaHint?: string,
): Promise<RunResult> {
  const entries = await resolveInputs(inputs);
  const results: FileResult[] = [];
  const sourceTexts = new Map<string, string>();
  let maxExit: ExitCode = EXIT_SUCCESS;

  for (const entry of entries) {
    const result = await processEntry(entry.file, profile, schemaHint, sourceTexts);
    results.push(result);

    const code = exitCodeForResult(result);
    if (code > maxExit) maxExit = code as ExitCode;
  }

  return { results, exitCode: maxExit, sourceTexts };
}

async function processEntry(
  file: string,
  profile: ValidationProfile,
  schemaHint: string | undefined,
  sourceTexts: Map<string, string>,
): Promise<FileResult> {
  // Read content
  let sourceText: string;
  if (file === '-') {
    sourceText = await readStdin();
  } else {
    const readResult = await readFileContent(file);
    if ('error' in readResult) {
      return { file, profile, operationalError: readResult.error };
    }
    sourceText = readResult.content;
  }

  sourceTexts.set(file, sourceText);

  // Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(sourceText);
  } catch (err: unknown) {
    const message = err instanceof SyntaxError ? err.message : 'Invalid JSON';
    return {
      file,
      profile,
      operationalError: { kind: 'invalid_json', message },
    };
  }

  // Validate must receive an object
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      file,
      profile,
      operationalError: {
        kind: 'invalid_json',
        message: 'Document root must be a JSON object',
      },
    };
  }

  // Run validation
  const options = schemaHint !== undefined
    ? { profile, sourceText, schemaHint }
    : { profile, sourceText };
  const diagnostics = validate(parsed, options);
  return { file, profile, diagnostics };
}

function exitCodeForResult(result: FileResult): ExitCode {
  if (result.operationalError) return EXIT_OPERATIONAL_ERROR;
  if (result.diagnostics?.some((d) => d.severity === 'error')) return EXIT_VALIDATION_ERROR;
  return EXIT_SUCCESS;
}
