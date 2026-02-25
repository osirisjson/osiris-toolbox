/**
 * JSON Pointer builder - RFC 6901
 * {@link https://datatracker.ietf.org/doc/html/rfc6901|RFC 6901}
 * 
 * All public functions in this module are pure and have no side effects.
 * They are exported from the package's public API surface so that
 * CLI formatters and editor integrations can build consistent paths.
 *
 * Escaping rules (normative per RFC 6901):
 *    ~  ->  ~0 (must be escaped first)
 *    /  ->  ~1
 */

/**
 * Escape a single pointer segment.
 * Numeric segments are returned as-is (array indices need no escaping).
 */
export function escapeSegment(segment: string | number): string {
  if (typeof segment === 'number') return String(segment);
  return segment.replace(/~/g, '~0').replace(/\//g, '~1');
}

/**
 * Build a JSON Pointer from one or more path segments.
 *
 * Example usage:
 *   pointer('topology', 'resources', 0, 'id')
 *   // -> '/topology/resources/0/id'
 *
 *   pointer()
 *   // -> '' (document root)
 */
export function pointer(...segments: Array<string | number>): string {
  if (segments.length === 0) return '';
  return '/' + segments.map(escapeSegment).join('/');
}

/**
 * Append additional segments to an existing JSON Pointer.
 *
 * Example usage:
 *   pointerAppend('/topology/resources', 0, 'id')
 *   // -> '/topology/resources/0/id'
 */
export function pointerAppend(
  base: string,
  ...segments: Array<string | number>
): string {
  if (segments.length === 0) return base;
  const suffix = segments.map(escapeSegment).join('/');
  if (base === '') return '/' + suffix;
  return base.endsWith('/') ? base + suffix : base + '/' + suffix;
}

/**
 * Parse a JSON Pointer string back into its unescaped segments.
 *
 * @throws if the pointer does not start with '/' (unless it is the root '').
 *
 * Example usage:
 *   parsePointer('/topology/resources/0/id')
 *   // -> ['topology', 'resources', '0', 'id']
 *
 *   parsePointer('')
 *   // -> []  (document root)
 */
export function parsePointer(ptr: string): string[] {
  if (ptr === '') return [];
  if (!ptr.startsWith('/')) {
    throw new Error(`Invalid JSON Pointer: "${ptr}" - must be empty or start with '/'`);
  }
  return ptr
    .slice(1)
    .split('/')
    .map(s => s.replace(/~1/g, '/').replace(/~0/g, '~'));
}

/**
 * Resolve a JSON Pointer against a parsed JSON value.
 * Returns `undefined` if the path does not exist.
 *
 * Useful for building diagnostic `range` information from source text.
 */
export function resolvePointer(root: unknown, ptr: string): unknown {
  const segments = parsePointer(ptr);
  let current: unknown = root;
  for (const seg of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[seg];
  }
  return current;
}