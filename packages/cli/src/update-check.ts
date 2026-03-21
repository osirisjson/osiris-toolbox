/**
 * Non-blocking update availability check for the OSIRIS JSON CLI.
 *
 * Checks the npm registry for the latest published version of @osirisjson/cli
 * and renders a notice when the running version is outdated.
 *
 * Behavior:
 *   - Runs in parallel with validation (fire-and-forget Promise).
 *   - Results are cached in os.tmpdir() with a 24-hour TTL to avoid hammering
 *     the registry on every invocation.
 *   - Any network or file-system error is silently ignored (offline-safe).
 *   - Suppressed when CI=true, NO_UPDATE_NOTIFIER=1, or output is not a TTY.
 *
 * No external dependencies - uses native fetch (Node 20+) and node:fs/node:os.
 *
 * Back-reference: OSIRIS-ADG-TLB-CLI-1.0 section 1.2 (deterministic behavior)
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CLI.md#12-deterministic-behavior|OSIRIS-ADG-TLB-CLI-1.0}
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { VERSION } from './version.js';

export const PACKAGE_NAME = '@osirisjson/cli';
const REGISTRY_URL = `https://registry.npmjs.org/${PACKAGE_NAME}/latest`;
const CACHE_FILE = join(tmpdir(), 'osirisjson-update-check.json');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FETCH_TIMEOUT_MS = 3_000;

// =============================================================================
// Cache
// =============================================================================

interface CacheEntry {
  latestVersion: string;
  checkedAt: number;
}

export function readCache(filePath = CACHE_FILE): CacheEntry | null {
  try {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as Record<string, unknown>)['latestVersion'] === 'string' &&
      typeof (parsed as Record<string, unknown>)['checkedAt'] === 'number'
    ) {
      return parsed as CacheEntry;
    }
  } catch {
    // Cache miss or corrupt - treat as cold start.
  }
  return null;
}

export function writeCache(entry: CacheEntry, filePath = CACHE_FILE): void {
  try {
    writeFileSync(filePath, JSON.stringify(entry), 'utf-8');
  } catch {
    // Ignore write failures (e.g. read-only filesystem in CI sandboxes).
  }
}

// =============================================================================
// Version comparison
// =============================================================================

/**
 * Returns true when `latest` is strictly newer than `current`.
 * Compares by MAJOR, then MINOR, then PATCH (SemVer, numeric).
 */
export function isNewer(latest: string, current: string): boolean {
  const parse = (v: string): [number, number, number] => {
    const parts = v.split('.');
    return [Number(parts[0] ?? 0), Number(parts[1] ?? 0), Number(parts[2] ?? 0)];
  };
  const [lMaj, lMin, lPat] = parse(latest);
  const [cMaj, cMin, cPat] = parse(current);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPat > cPat;
}

// =============================================================================
// Registry fetch
// =============================================================================

export async function fetchLatestVersion(): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => { controller.abort(); }, FETCH_TIMEOUT_MS);
    const response = await fetch(REGISTRY_URL, { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const data = await response.json() as unknown;
    const version = (data as Record<string, unknown>)['version'];
    if (typeof version === 'string') return version;
  } catch {
    // Network error, timeout, or parse failure - safe to ignore.
  }
  return null;
}

// =============================================================================
// Public API
// =============================================================================

/**
 * Resolves the latest published version, using the on-disk cache when fresh.
 * Returns the latest version string when an update is available, null otherwise.
 *
 * Always returns null when:
 *   - CI env var is set
 *   - NO_UPDATE_NOTIFIER env var is set
 *   - The registry / cache yields no result
 *   - The current version is already up to date
 */
export async function checkForUpdate(
  cacheFile = CACHE_FILE,
  currentVersion = VERSION,
): Promise<string | null> {
  if (process.env['CI'] ?? process.env['NO_UPDATE_NOTIFIER']) return null;

  const now = Date.now();
  const cached = readCache(cacheFile);

  let latestVersion: string | null;
  if (cached !== null && now - cached.checkedAt < CACHE_TTL_MS) {
    latestVersion = cached.latestVersion;
  } else {
    latestVersion = await fetchLatestVersion();
    if (latestVersion !== null) {
      writeCache({ latestVersion, checkedAt: now }, cacheFile);
    }
  }

  if (latestVersion !== null && isNewer(latestVersion, currentVersion)) {
    return latestVersion;
  }

  return null;
}

/**
 * Renders a human-readable update notice for stderr.
 * Uses plain ASCII so it is always legible regardless of color settings.
 */
export function formatUpdateNotice(latestVersion: string, currentVersion = VERSION): string {
  const line = `  Update available: ${currentVersion} -> ${latestVersion}  (${PACKAGE_NAME})`;
  const install = `  Run: npm install -g ${PACKAGE_NAME}`;
  const separator = `  ${'─'.repeat(Math.max(line.length - 2, install.length - 2))}`;
  return `\n${separator}\n${line}\n${install}\n${separator}\n`;
}
