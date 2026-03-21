/**
 * Unit tests for the update-check module.
 *
 * Tests cover:
 *   - isNewer() version comparison
 *   - readCache() / writeCache() round-trip and corruption handling
 *   - checkForUpdate() suppression (CI, NO_UPDATE_NOTIFIER)
 *   - checkForUpdate() cache hit / miss / stale logic
 *   - checkForUpdate() when registry fetch returns no newer version
 *   - formatUpdateNotice() output shape
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { writeFileSync, unlinkSync } from 'node:fs';

import {
  isNewer,
  readCache,
  writeCache,
  checkForUpdate,
  formatUpdateNotice,
  PACKAGE_NAME,
} from '../../src/update-check.js';


// =============================================================================
// Helpers
// =============================================================================

const CACHE_PATH = join(tmpdir(), `osirisjson-test-update-${process.pid}.json`);

function cleanupCache(): void {
  try { unlinkSync(CACHE_PATH); } catch { /* already gone */ }
}

function seedCache(latestVersion: string, ageMs: number): void {
  writeFileSync(
    CACHE_PATH,
    JSON.stringify({ latestVersion, checkedAt: Date.now() - ageMs }),
    'utf-8',
  );
}


// =============================================================================
// isNewer()
// =============================================================================
describe('isNewer', () => {
  it('returns true when latest MAJOR is higher', () => {
    expect(isNewer('2.0.0', '1.0.0')).toBe(true);
  });

  it('returns true when latest MINOR is higher (same MAJOR)', () => {
    expect(isNewer('1.2.0', '1.1.0')).toBe(true);
  });

  it('returns true when latest PATCH is higher (same MAJOR.MINOR)', () => {
    expect(isNewer('1.0.2', '1.0.1')).toBe(true);
  });

  it('returns false when versions are equal', () => {
    expect(isNewer('1.0.0', '1.0.0')).toBe(false);
  });

  it('returns false when latest is older', () => {
    expect(isNewer('0.9.9', '1.0.0')).toBe(false);
  });

  it('returns false when latest MINOR is lower (higher MAJOR same)', () => {
    expect(isNewer('1.0.5', '1.1.0')).toBe(false);
  });
});


// =============================================================================
// readCache() / writeCache()
// =============================================================================
describe('readCache / writeCache', () => {
  beforeEach(cleanupCache);
  afterEach(cleanupCache);

  it('returns null when no cache file exists', () => {
    expect(readCache(CACHE_PATH)).toBeNull();
  });

  it('round-trips an entry', () => {
    const entry = { latestVersion: '1.2.3', checkedAt: 1_700_000_000_000 };
    writeCache(entry, CACHE_PATH);
    const result = readCache(CACHE_PATH);
    expect(result).toEqual(entry);
  });

  it('returns null when cache file is corrupt JSON', () => {
    writeFileSync(CACHE_PATH, 'not-json', 'utf-8');
    expect(readCache(CACHE_PATH)).toBeNull();
  });

  it('returns null when cache entry is missing required fields', () => {
    writeFileSync(CACHE_PATH, JSON.stringify({ latestVersion: '1.0.0' }), 'utf-8');
    expect(readCache(CACHE_PATH)).toBeNull();
  });
});


// =============================================================================
// checkForUpdate() - env suppression
// =============================================================================
describe('checkForUpdate - suppression', () => {
  beforeEach(cleanupCache);
  afterEach(() => {
    cleanupCache();
    delete process.env['CI'];
    delete process.env['NO_UPDATE_NOTIFIER'];
    vi.restoreAllMocks();
  });

  it('returns null when CI is set', async () => {
    process.env['CI'] = 'true';
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });

  it('returns null when NO_UPDATE_NOTIFIER is set', async () => {
    process.env['NO_UPDATE_NOTIFIER'] = '1';
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });
});


// =============================================================================
// checkForUpdate() - cache hit / stale / miss
// =============================================================================
describe('checkForUpdate - caching', () => {
  beforeEach(cleanupCache);
  afterEach(() => {
    cleanupCache();
    vi.restoreAllMocks();
  });

  it('returns latest from fresh cache without fetching', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    seedCache('2.0.0', 0); // written just now - fresh
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBe('2.0.0');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns null from fresh cache when current is already up-to-date', async () => {
    seedCache('0.1.0', 0);
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });

  it('fetches from registry when cache is stale (> 24 h)', async () => {
    const staleAgeMs = 25 * 60 * 60 * 1000; // 25 hours
    seedCache('0.1.0', staleAgeMs);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ version: '2.0.0' }), { status: 200 }),
    );

    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBe('2.0.0');
  });

  it('fetches from registry when no cache exists', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ version: '0.2.0' }), { status: 200 }),
    );

    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBe('0.2.0');
  });

  it('returns null when fetch returns no newer version', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ version: '0.1.0' }), { status: 200 }),
    );

    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });

  it('returns null when fetch fails (network error)', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network error'));
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });

  it('returns null when registry returns non-200 status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('', { status: 404 }),
    );
    const result = await checkForUpdate(CACHE_PATH, '0.1.0');
    expect(result).toBeNull();
  });

  it('writes cache after a successful fetch', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ version: '1.5.0' }), { status: 200 }),
    );

    await checkForUpdate(CACHE_PATH, '0.1.0');

    const cached = readCache(CACHE_PATH);
    expect(cached?.latestVersion).toBe('1.5.0');
  });
});


// =============================================================================
// formatUpdateNotice()
// =============================================================================
describe('formatUpdateNotice', () => {
  it('includes the current and latest version', () => {
    const notice = formatUpdateNotice('2.0.0', '1.0.0');
    expect(notice).toContain('1.0.0');
    expect(notice).toContain('2.0.0');
  });

  it('includes the package name', () => {
    const notice = formatUpdateNotice('2.0.0', '1.0.0');
    expect(notice).toContain(PACKAGE_NAME);
  });

  it('includes an install command', () => {
    const notice = formatUpdateNotice('2.0.0', '1.0.0');
    expect(notice).toContain('npm install -g');
  });

  it('uses an ASCII arrow (no Unicode)', () => {
    const notice = formatUpdateNotice('2.0.0', '1.0.0');
    expect(notice).toContain('->');
    // No Unicode right arrow
    expect(notice).not.toContain('\u2192');
  });

  it('begins and ends with a newline (non-intrusive spacing)', () => {
    const notice = formatUpdateNotice('2.0.0', '1.0.0');
    expect(notice.startsWith('\n')).toBe(true);
    expect(notice.endsWith('\n')).toBe(true);
  });
});
