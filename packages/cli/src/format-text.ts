/**
 * Human-readable text formatter for terminal output.
 *
 * Produces a summary table on stderr (Status / File / Errors / Warnings / Info)
 * with a footer line. When `--verbose` is active, detailed diagnostics
 * (file:line:col, code snippets, severity) are emitted to stdout alongside
 * the table. All line numbers are 1-based for display.
 */
import { basename } from 'node:path';
import type { Diagnostic, Severity } from '@osirisjson/core';
import type { FileResult } from './types.js';
import { red, yellow, cyan, green, bold, dim } from './color.js';

function severityColor(severity: Severity): (text: string) => string {
  switch (severity) {
    case 'error': return red;
    case 'warning': return yellow;
    case 'info': return cyan;
  }
}

function renderSnippet(sourceText: string, diagnostic: Diagnostic): string {
  if (!diagnostic.range) return '';

  const lines = sourceText.split('\n');
  const startLine = diagnostic.range.start.line; // 0-based
  const contextStart = Math.max(0, startLine - 1);
  const contextEnd = Math.min(lines.length - 1, startLine + 1);

  const snippetLines: string[] = [''];
  for (let i = contextStart; i <= contextEnd; i++) {
    const lineNum = String(i + 1).padStart(6); // 1-based display
    const prefix = i === startLine ? '>' : ' ';
    snippetLines.push(`  ${prefix} ${dim(lineNum)} | ${lines[i]}`);
  }
  snippetLines.push('');

  return snippetLines.join('\n');
}

function renderDiagnostic(file: string, diagnostic: Diagnostic, sourceText?: string): string {
  const color = severityColor(diagnostic.severity);
  // 1-based line:col for text output
  const line = diagnostic.range ? diagnostic.range.start.line + 1 : 1;
  const col = diagnostic.range ? diagnostic.range.start.character + 1 : 1;

  const location = `${bold(file)}:${line}:${col}`;
  const severity = color(diagnostic.severity);
  const code = dim(diagnostic.code);

  let output = `${location} ${severity} ${code}\n`;
  output += `  ${diagnostic.message}\n`;

  if (sourceText && diagnostic.range) {
    output += renderSnippet(sourceText, diagnostic);
  }

  return output;
}

/**
 * Format a single file's diagnostics as human-readable text.
 * Returns { stdout, stderr } strings.
 */
export function formatTextResult(
  result: FileResult,
  sourceText?: string,
): { stdout: string; stderr: string } {
  if (result.operationalError) {
    return {
      stdout: '',
      stderr: `${bold(result.file)}: ${red(result.operationalError.message)}\n`,
    };
  }

  const diagnostics = result.diagnostics ?? [];
  if (diagnostics.length === 0) {
    return { stdout: '', stderr: `${result.file}: ${green('valid')}\n` };
  }

  const stdoutParts: string[] = [];
  for (const d of diagnostics) {
    stdoutParts.push(renderDiagnostic(result.file, d, sourceText));
  }

  // Summary line to stderr
  const counts = { error: 0, warning: 0, info: 0 };
  for (const d of diagnostics) {
    counts[d.severity]++;
  }

  const parts: string[] = [];
  if (counts.error > 0) parts.push(`${counts.error} error${counts.error !== 1 ? 's' : ''}`);
  if (counts.warning > 0) parts.push(`${counts.warning} warning${counts.warning !== 1 ? 's' : ''}`);
  if (counts.info > 0) parts.push(`${counts.info} info`);

  let stderr = '';
  if (parts.length > 0) {
    stderr = `${parts.join(', ')} in ${result.file}\n`;
  }

  return { stdout: stdoutParts.join('\n'), stderr };
}

interface RowData {
  status: 'PASS' | 'FAIL' | 'ERROR';
  file: string;
  errors: string;
  warnings: string;
  info: string;
}

function getRowData(result: FileResult): RowData {
  const displayFile = result.file === '-' ? '<stdin>' : basename(result.file);

  if (result.operationalError) {
    return { status: 'ERROR', file: displayFile, errors: '-', warnings: '-', info: '-' };
  }

  const diagnostics = result.diagnostics ?? [];
  const counts = { error: 0, warning: 0, info: 0 };
  for (const d of diagnostics) {
    counts[d.severity]++;
  }

  const hasErrors = counts.error > 0;
  return {
    status: hasErrors ? 'FAIL' : 'PASS',
    file: displayFile,
    errors: String(counts.error),
    warnings: String(counts.warning),
    info: String(counts.info),
  };
}

function statusColor(status: 'PASS' | 'FAIL' | 'ERROR'): (text: string) => string {
  switch (status) {
    case 'PASS': return green;
    case 'FAIL': return red;
    case 'ERROR': return red;
  }
}

// Render a summary table for all results (to stderr)
export function renderTable(results: FileResult[]): string {
  const rows = results.map(getRowData);

  // Column headers
  const headers = { status: 'Status', file: 'File', errors: 'Errors', warnings: 'Warnings', info: 'Info' };

  // Compute column widths
  const statusW = Math.max(headers.status.length, ...rows.map(r => r.status.length));
  const fileW = Math.max(headers.file.length, ...rows.map(r => r.file.length));
  const errW = Math.max(headers.errors.length, ...rows.map(r => r.errors.length));
  const warnW = Math.max(headers.warnings.length, ...rows.map(r => r.warnings.length));
  const infoW = Math.max(headers.info.length, ...rows.map(r => r.info.length));

  const sep = `  ${'─'.repeat(statusW)} ${'─'.repeat(fileW)} ${'─'.repeat(errW)} ${'─'.repeat(warnW)} ${'─'.repeat(infoW)}`;

  const lines: string[] = [];

  // Header
  lines.push(
    `  ${bold(headers.status.padEnd(statusW))} ${bold(headers.file.padEnd(fileW))} ${bold(headers.errors.padStart(errW))} ${bold(headers.warnings.padStart(warnW))} ${bold(headers.info.padStart(infoW))}`,
  );
  lines.push(sep);

  // Data rows
  for (const row of rows) {
    const color = statusColor(row.status);
    lines.push(
      `  ${color(row.status.padEnd(statusW))} ${row.file.padEnd(fileW)} ${row.errors.padStart(errW)} ${row.warnings.padStart(warnW)} ${row.info.padStart(infoW)}`,
    );
  }

  lines.push(sep);

  // Footer summary
  const total = rows.length;
  const passed = rows.filter(r => r.status === 'PASS').length;
  const failed = rows.filter(r => r.status === 'FAIL').length;
  const errored = rows.filter(r => r.status === 'ERROR').length;
  lines.push(`  ${total} file${total !== 1 ? 's' : ''} | ${passed} passed | ${failed} failed | ${errored} error${errored !== 1 ? 's' : ''}`);

  return lines.join('\n') + '\n';
}

/**
 * Format all results as human-readable text.
 * When verbose is true, detailed diagnostics go to stdout.
 * The summary table always goes to stderr.
 */
export function formatText(
  results: FileResult[],
  sourceTexts: Map<string, string>,
  verbose: boolean,
): { stdout: string; stderr: string } {
  let stdout = '';

  if (verbose) {
    const stdoutParts: string[] = [];
    for (const result of results) {
      const { stdout: fileStdout } = formatTextResult(result, sourceTexts.get(result.file));
      if (fileStdout) stdoutParts.push(fileStdout);
    }
    stdout = stdoutParts.join('\n');
  }

  const stderr = renderTable(results);

  return { stdout, stderr };
}
