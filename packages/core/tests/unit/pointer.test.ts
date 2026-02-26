/**
 * OSIRIS JSON Unit tests for RFC 6901 JSON Pointer utilities - escaping, building, parsing and resolving.
 */
import { describe, it, expect } from 'vitest';
import {
  escapeSegment,
  pointer,
  pointerAppend,
  parsePointer,
  resolvePointer,
} from '../../src/diagnostic/pointer.js';

describe('escapeSegment', () => {
  it('returns numbers as strings unchanged', () => {
    expect(escapeSegment(0)).toBe('0');
    expect(escapeSegment(42)).toBe('42');
  });

  it('escapes ~ to ~0 (must be first)', () => {
    expect(escapeSegment('a~b')).toBe('a~0b');
  });

  it('escapes / to ~1', () => {
    expect(escapeSegment('a/b')).toBe('a~1b');
  });

  it('escapes ~ before / (RFC 6901 ordering)', () => {
    expect(escapeSegment('a~/b')).toBe('a~0~1b');
  });

  it('leaves plain strings unchanged', () => {
    expect(escapeSegment('topology')).toBe('topology');
    expect(escapeSegment('resources')).toBe('resources');
  });
});

describe('pointer', () => {
  it('returns empty string for no segments (document root)', () => {
    expect(pointer()).toBe('');
  });

  it('builds a simple path', () => {
    expect(pointer('topology', 'resources')).toBe('/topology/resources');
  });

  it('handles numeric segments for array indices', () => {
    expect(pointer('topology', 'resources', 0, 'id')).toBe('/topology/resources/0/id');
  });

  it('escapes special characters in segments', () => {
    expect(pointer('a/b', 'c~d')).toBe('/a~1b/c~0d');
  });
});

describe('pointerAppend', () => {
  it('appends to a base pointer', () => {
    expect(pointerAppend('/topology/resources', 0, 'id')).toBe('/topology/resources/0/id');
  });

  it('handles empty base (root)', () => {
    expect(pointerAppend('', 'version')).toBe('/version');
  });

  it('returns base unchanged when no segments', () => {
    expect(pointerAppend('/foo/bar')).toBe('/foo/bar');
  });

  it('handles trailing slash on base', () => {
    expect(pointerAppend('/foo/', 'bar')).toBe('/foo/bar');
  });
});

describe('parsePointer', () => {
  it('returns empty array for root pointer', () => {
    expect(parsePointer('')).toEqual([]);
  });

  it('parses a simple path', () => {
    expect(parsePointer('/topology/resources')).toEqual(['topology', 'resources']);
  });

  it('unescapes ~1 to /', () => {
    expect(parsePointer('/a~1b')).toEqual(['a/b']);
  });

  it('unescapes ~0 to ~', () => {
    expect(parsePointer('/a~0b')).toEqual(['a~b']);
  });

  it('unescapes in correct order (~1 before ~0)', () => {
    /**
     * ~01 -> first unescape ~1 -> ~0 -> then unescape ~0 -> ~ (RFC 6901 section 3)
     * Actually: ~01 -> the ~0 is decoded first giving ~, then 1 remains... 
     * Per RFC: replace ~1 first, then ~0
     * ~01 -> replace ~1: still ~01 (no ~1 found) -> replace ~0: ~1 -> so ~01 -> '~1' literal
    */
    expect(parsePointer('/~01')).toEqual(['~1']);
  });

  it('throws on invalid pointer (no leading /)', () => {
    expect(() => parsePointer('no-slash')).toThrow('Invalid JSON Pointer');
  });

  it('handles numeric array index segments', () => {
    expect(parsePointer('/topology/resources/0/id')).toEqual(['topology', 'resources', '0', 'id']);
  });
});

describe('resolvePointer', () => {
  const doc = {
    version: '1.0.0',
    topology: {
      resources: [{ id: 'r1', type: 'compute.vm' }],
    },
  };

  it('resolves a nested path', () => {
    expect(resolvePointer(doc, '/version')).toBe('1.0.0');
  });

  it('resolves an array element', () => {
    expect(resolvePointer(doc, '/topology/resources/0/id')).toBe('r1');
  });

  it('returns undefined for non-existent path', () => {
    expect(resolvePointer(doc, '/topology/connections')).toBeUndefined();
  });

  it('returns the whole document for root pointer', () => {
    expect(resolvePointer(doc, '')).toBe(doc);
  });
});