#!/usr/bin/env node
/**
 * generate-assets.mjs
 *
 * Converts JSON source-of-truth files into typed TypeScript modules.
 * Generated files are committed to source control so the package ships
 * without runtime JSON import attribute requirements across Node versions.
 *
 * Usage: node scripts/generate-assets.mjs
 * Via npm: pnpm generate (defined in root package.json)
 *
 * Source files (never edit generated files directly):
 * packages/core/src/schema/v1.0/osiris.schema.json -> schema.generated.ts
 * packages/core/src/registry/v1.0/codes.json -> codes.generated.ts
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'packages', 'core', 'src');

// =============================================================================
// Asset definitions
// =============================================================================

const ASSETS = [
  {
    source: join(CORE, 'schema', 'v1.0', 'osiris.schema.json'),
    output: join(CORE, 'schema', 'v1.0', 'schema.generated.ts'),
    exportName: 'schema',
    generate: generateSchemaModule,
  },
  {
    source: join(CORE, 'registry', 'v1.0', 'codes.json'),
    output: join(CORE, 'registry', 'v1.0', 'codes.generated.ts'),
    exportName: 'codes',
    generate: generateCodesModule,
    validate: validateCodes,
  },
];

// =============================================================================
// Generators
// =============================================================================

function generateSchemaModule(exportName, parsed, relSrc, hash) {
  return `\
// =============================================================================
// OSIRIS JSON GENERATED FILE - DO NOT EDIT
// Source:  ${relSrc}
// SHA-256: ${hash}
// Run \`node scripts/generate-assets.mjs\` to regenerate.
// =============================================================================

const ${exportName}: Record<string, unknown> = ${JSON.stringify(parsed, null, 2)} as const;

export { ${exportName} };
export default ${exportName};
export type SchemaObject = typeof ${exportName};
`;
}

function generateCodesModule(exportName, parsed, relSrc, hash) {
  // Sort codes array by code string for deterministic diffs
  const sortedCodes = [...parsed.codes].sort((a, b) => a.code.localeCompare(b.code));
  const sortedParsed = { ...parsed, codes: sortedCodes };

  return `\
// =============================================================================
// OSIRIS JSON GENERATED FILE - DO NOT EDIT
// Source:  ${relSrc}
// SHA-256: ${hash}
// Run \`node scripts/generate-assets.mjs\` to regenerate.
// =============================================================================

const ${exportName} = ${JSON.stringify(sortedParsed, null, 2)} as const;

export { ${exportName} };
export default ${exportName};
export type CodesRegistry = typeof ${exportName};
export type CodeEntry = typeof ${exportName}['codes'][number];
export type CodeKey = CodeEntry['code'];
`;
}

// =============================================================================
// Validation
// =============================================================================

function validateCodes(parsed, relSrc) {
  if (!Array.isArray(parsed.codes)) {
    throw new Error(`${relSrc}: "codes" must be an array`);
  }
  const seen = new Set();
  for (const entry of parsed.codes) {
    if (!entry.code) throw new Error(`${relSrc}: entry missing "code" field`);
    if (seen.has(entry.code)) {
      throw new Error(`${relSrc}: duplicate code "${entry.code}" - fix codes.json`);
    }
    seen.add(entry.code);
  }
}

// =============================================================================
// Main
// =============================================================================

function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

let changed = 0;
let errors = 0;

for (const asset of ASSETS) {
  const relSrc = relative(ROOT, asset.source);
  const relOut = relative(ROOT, asset.output);

  let raw, parsed;
  try {
    raw = readFileSync(asset.source, 'utf-8');
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`OSIRIS JSON [ERROR] ${relSrc}: ${err.message}`);
    errors++;
    continue;
  }

  try {
    if (asset.validate) asset.validate(parsed, relSrc);
  } catch (err) {
    console.error(`OSIRIS JSON [ERROR] ${err.message}`);
    errors++;
    continue;
  }

  const hash = sha256(raw);
  const generated = asset.generate(asset.exportName, parsed, relSrc, hash);

  let existing = '';
  try { existing = readFileSync(asset.output, 'utf-8'); } catch { /* first run */ }

  if (existing === generated) {
    console.log(`OSIRIS JSON [UP-TO-DATE] ${relOut}`);
  } else {
    writeFileSync(asset.output, generated, 'utf-8');
    console.log(`OSIRIS JSON [GENERATED] ${relOut} (sha256: ${hash.slice(0, 12)}...)`);
    changed++;
  }
}

if (errors > 0) {
  console.error(`\n${errors} error(s). Fix source files and re-run.`);
  process.exit(1);
}

console.log(`\nDone. ${changed} file(s) updated.`);
