/**
 * OSIRIS JSON CLI entry point for `osirisjson validate`.
 *
 * Parses argv, resolves color mode, delegates to the runner, and
 * dispatches output to the selected formatter. Exit code reflects
 * the worst-case result across all validated files.
 */
import { parseArgs } from './args.js';
import { setColorEnabled } from './color.js';
import { run } from './runner.js';
import { formatJson } from './format-json.js';
import { formatText } from './format-text.js';
import { checkForUpdate, formatUpdateNotice } from './update-check.js';

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  const isTTY = process.stdin.isTTY === true;

  const parsed = parseArgs(rawArgs, isTTY);
  if (!parsed.ok) {
    (parsed.stream === 'stdout' ? process.stdout : process.stderr).write(parsed.message + '\n');
    process.exitCode = parsed.exitCode;
    return;
  }

  const { config } = parsed;

  // Resolve color mode
  const colorOn =
    config.color === 'always' ? true
    : config.color === 'never' ? false
    : process.stdout.isTTY === true;
  setColorEnabled(colorOn);

  // Fire update check in parallel with validation. Only shown in text mode
  // on an interactive terminal - never in JSON output or piped sessions.
  const updateCheckPromise =
    config.format === 'text' && process.stderr.isTTY === true
      ? checkForUpdate()
      : Promise.resolve(null);

  const { results, exitCode, sourceTexts } = await run(config.inputs, config.profile, config.schemaHint);

  if (config.format === 'json') {
    process.stdout.write(formatJson(results) + '\n');
  } else {
    const { stdout, stderr } = formatText(results, sourceTexts, config.verbose);
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
  }

  // Append update notice after all output so it never disrupts parsers.
  const latestVersion = await updateCheckPromise;
  if (latestVersion !== null) {
    process.stderr.write(formatUpdateNotice(latestVersion));
  }

  process.exitCode = exitCode;
}

main().catch((err: unknown) => {
  process.stderr.write(`osirisjson: unexpected error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 2;
});

