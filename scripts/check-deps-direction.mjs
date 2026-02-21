#!/usr/bin/env node
/**
 * check-deps-direction.mjs
 *
 * Enforces the OSIRIS JSON forbidden dependency rule:
 *   @osirisjson/core MUST NOT depend on @osirisjson/cli or @osirisjson/sdk
 *   @osirisjson/sdk  MUST NOT depend on @osirisjson/cli
 *
 * Back-reference: OSIRIS-ADG-1.0 (ecosystem boundary rules)
 *
 * Usage: node scripts/check-deps-direction.mjs
 * Exit: 0 = OK, 1 = violation found
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');

const FORBIDDEN = {
  '@osirisjson/core': ['@osirisjson/cli', '@osirisjson/sdk'],
  '@osirisjson/sdk':  ['@osirisjson/cli'],
};

let violations = 0;

for (const [pkg, forbidden] of Object.entries(FORBIDDEN)) {
  const shortName  = pkg.replace('@osirisjson/', '');
  const pkgJsonPath = join(ROOT, 'packages', shortName, 'package.json');

  let pkgJson;
  try {
    pkgJson = JSON.parse(readFileSync(pkgJsonPath, 'utf-8'));
  } catch {
    console.warn(`OSIRIS JSON [SKIP] ${pkgJsonPath} not found`);
    continue;
  }

  const allDeps = {
    ...pkgJson.dependencies,
    ...pkgJson.devDependencies,
    ...pkgJson.peerDependencies,
  };

  for (const banned of forbidden) {
    if (banned in allDeps) {
      console.error(`OSIRIS JSON [FAIL] ${pkg} must not depend on ${banned} (found in package.json)`);
      violations++;
    }
  }

  if (violations === 0) {
    console.log(`OSIRIS JSON [OK] ${pkg} - dependency direction is correct`);
  }
}

if (violations > 0) {
  console.error(`\n${violations} forbidden dependency direction violation(s). Fix package.json before committing.`);
  process.exit(1);
}

console.log('\nDependency direction check passed.');
