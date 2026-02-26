/**
 * OSIRIS JSON Stage 2 - Semantic validation (referential integrity).
 *
 * Assumes Stage 1 passed (document is structurally valid).
 * Builds in-memory indexes in a single pass, then runs checks:
 *
 *   1. ID uniqueness - V-ID-001/002/003
 *   2. Connection referential integrity - V-REF-001/002
 *   3. Group member resolution - V-REF-003
 *   4. Group child resolution - V-REF-004
 *   5. Group hierarchy cycle detection (DFS) - V-REF-005
 *
 * Important: Stage 2 errors do NOT block Stage 3. Stage 3 rules must
 * tolerate potentially broken references and handle missing data gracefully.
 *
 * Back-reference: OSIRIS-ADG-TLB-CORE-1.0 section 1.2.2
 * {@link https://github.com/osirisjson/osiris-toolbox/blob/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md#122-stage-2-semantic-integrity|OSIRIS-ADG-TLB-CORE-1.0}
 */

import type { OsirisDocument } from '../types/osiris.js';
import type {
  Diagnostic,
  DocumentIndexes,
  StageResult,
  ValidationOptions,
} from '../diagnostic/types.js';
import { pointer } from '../diagnostic/pointer.js';


// =============================================================================
// Capping helper (mirrors Stage 1's cap approach for consistency)
// =============================================================================

interface CapState {
  perCode: Map<string, number>;
  total: number;
  maxPerCode: number;
  maxTotal: number;
  capped: boolean;
}

function tryEmit(diag: Diagnostic, out: Diagnostic[], cap: CapState): boolean {
  if (cap.capped) return false;

  const count = (cap.perCode.get(diag.code) ?? 0) + 1;
  cap.perCode.set(diag.code, count);

  if (count <= cap.maxPerCode) {
    out.push(diag);
    cap.total++;
  } else if (count === cap.maxPerCode + 1) {
    out.push({
      ...diag,
      message: `${cap.maxPerCode} occurrences of ${diag.code} emitted - additional occurrences suppressed`,
    });
    cap.total++;
  }

  if (cap.total >= cap.maxTotal) {
    out.push({
      code: 'V-DIAG-001',
      stage: 2,
      severity: 'warning',
      message: `Diagnostic output capped at ${cap.maxTotal} total entries.`,
      path: '/',
    });
    cap.capped = true;
    return false;
  }
  return true;
}

// =============================================================================
// Index builder - single pass over the document
// =============================================================================

/**
 * Build DocumentIndexes from the document.
 * On duplicate IDs the first occurrence wins (consistent with uniqueness errors).
 */
function buildIndexes(doc: OsirisDocument): DocumentIndexes {
  const resources = new Map<string, number>();
  const connections = new Map<string, number>();
  const groups = new Map<string, number>();

  for (let i = 0; i < doc.topology.resources.length; i++) {
    const id = doc.topology.resources[i]!.id;
    if (!resources.has(id)) resources.set(id, i);
  }
  for (let i = 0; i < (doc.topology.connections ?? []).length; i++) {
    const id = doc.topology.connections![i]!.id;
    if (!connections.has(id)) connections.set(id, i);
  }
  for (let i = 0; i < (doc.topology.groups ?? []).length; i++) {
    const id = doc.topology.groups![i]!.id;
    if (!groups.has(id)) groups.set(id, i);
  }

  return { resources, connections, groups };
}

// =============================================================================
// Group cycle detection - O(V+E) DFS with colour marking
// =============================================================================

type Color = 'white' | 'grey' | 'black'; // unvisited | in-stack | done

function detectCycles(
  doc: OsirisDocument,
  indexes: DocumentIndexes,
  out: Diagnostic[],
  cap: CapState,
): void {
  const groups = doc.topology.groups ?? [];
  const color = new Map<string, Color>();

  for (const g of groups) {
    color.set(g.id, 'white');
  }

  function dfs(id: string, ancestorPath: string[]): void {
    if (cap.capped) return;
    color.set(id, 'grey');

    const groupIdx = indexes.groups.get(id);
    if (groupIdx === undefined) return; // dangling child - V-REF-004 already reported

    const group = groups[groupIdx]!;
    for (const childId of group.children ?? []) {
      const childColor = color.get(childId);

      if (childColor === 'grey') {
        // Back-edge = cycle. Build cycle path for the message.
        const cycleStart = ancestorPath.indexOf(childId);
        const cyclePath  = [...ancestorPath.slice(cycleStart), childId].join(' -> ');
        const childGroupIdx = indexes.groups.get(childId) ?? groupIdx;
        tryEmit(
          {
            code: 'V-REF-005',
            stage: 2,
            severity: 'error',
            message: `Group hierarchy cycle detected: ${cyclePath}`,
            path: pointer('topology', 'groups', childGroupIdx, 'children'),
            related: [{
              path: pointer('topology', 'groups', groupIdx, 'id'),
              message: `Cycle enters via group "${id}"`,
            }],
          },
          out,
          cap,
        );
      } else if (childColor === 'white') {
        dfs(childId, [...ancestorPath, childId]);
      }
      // black = already fully processed, no cycle through this path
    }

    color.set(id, 'black');
  }

  for (const g of groups) {
    if ((color.get(g.id) ?? 'white') === 'white') {
      dfs(g.id, [g.id]);
    }
  }
}

// =============================================================================
// STAGE 2 entry point
// =============================================================================

export interface Stage2Result {
  result:  StageResult;
  indexes: DocumentIndexes;
}

export function runStage2(
  document: OsirisDocument,
  options:  ValidationOptions,
): Stage2Result {
  const diagnostics: Diagnostic[] = [];
  const maxPerCode = options.maxDiagnosticsPerCode ?? 50;
  const maxTotal   = options.maxTotalDiagnostics   ?? 500;
  const cap: CapState = { perCode: new Map(), total: 0, maxPerCode, maxTotal, capped: false };

  // Step 1: ID uniqueness (resource)
  const resourceFirstSeen = new Map<string, number>();
  for (let i = 0; i < document.topology.resources.length; i++) {
    const res = document.topology.resources[i]!;
    const id  = res.id;
    if (resourceFirstSeen.has(id)) {
      if (!tryEmit({
        code: 'V-ID-001',
        stage: 2,
        severity: 'error',
        message: `Duplicate resource ID: "${id}"`,
        path: pointer('topology', 'resources', i, 'id'),
        related: [{ path: pointer('topology', 'resources', resourceFirstSeen.get(id)!, 'id'), message: 'First occurrence' }],
      }, diagnostics, cap)) break;
    } else {
      resourceFirstSeen.set(id, i);
    }
  }

  // Step 2: ID uniqueness (connection)
  if (!cap.capped) {
    const connFirstSeen = new Map<string, number>();
    for (let i = 0; i < (document.topology.connections ?? []).length; i++) {
      const conn = document.topology.connections![i]!;
      const id   = conn.id;
      if (connFirstSeen.has(id)) {
        if (!tryEmit({
          code: 'V-ID-002',
          stage: 2,
          severity: 'error',
          message: `Duplicate connection ID: "${id}"`,
          path: pointer('topology', 'connections', i, 'id'),
          related: [{ path: pointer('topology', 'connections', connFirstSeen.get(id)!, 'id'), message: 'First occurrence' }],
        }, diagnostics, cap)) break;
      } else {
        connFirstSeen.set(id, i);
      }
    }
  }

  // Step 3: ID uniqueness (group)
  if (!cap.capped) {
    const groupFirstSeen = new Map<string, number>();
    for (let i = 0; i < (document.topology.groups ?? []).length; i++) {
      const group = document.topology.groups![i]!;
      const id = group.id;
      if (groupFirstSeen.has(id)) {
        if (!tryEmit({
          code: 'V-ID-003',
          stage: 2,
          severity: 'error',
          message: `Duplicate group ID: "${id}"`,
          path: pointer('topology', 'groups', i, 'id'),
          related: [{ path: pointer('topology', 'groups', groupFirstSeen.get(id)!, 'id'), message: 'First occurrence' }],
        }, diagnostics, cap)) break;
      } else {
        groupFirstSeen.set(id, i);
      }
    }
  }

  // Build indexes from the document (first-occurrence wins on duplicates)
  const indexes = buildIndexes(document);

  // Step 4: Connection referential integrity
  if (!cap.capped) {
    for (let i = 0; i < (document.topology.connections ?? []).length; i++) {
      const conn = document.topology.connections![i]!;

      if (!indexes.resources.has(conn.source)) {
        if (!tryEmit({
          code: 'V-REF-001',
          stage: 2,
          severity: 'error',
          message: `Connection "${conn.id}": source "${conn.source}" references a non-existent resource`,
          path: pointer('topology', 'connections', i, 'source'),
        }, diagnostics, cap)) break;
      }

      if (!indexes.resources.has(conn.target)) {
        if (!tryEmit({
          code: 'V-REF-002',
          stage: 2,
          severity: 'error',
          message: `Connection "${conn.id}": target "${conn.target}" references a non-existent resource`,
          path: pointer('topology', 'connections', i, 'target'),
        }, diagnostics, cap)) break;
      }
    }
  }

  // Step 5: Group member and child resolution
  if (!cap.capped) {
    for (let i = 0; i < (document.topology.groups ?? []).length; i++) {
      if (cap.capped) break;
      const group = document.topology.groups![i]!;

      // Self-reference (trivial cycle - emit before full DFS)
      if (group.children?.includes(group.id)) {
        tryEmit({
          code: 'V-REF-005',
          stage: 2,
          severity: 'error',
          message: `Group "${group.id}" lists itself in its own "children" array (self-reference)`,
          path: pointer('topology', 'groups', i, 'children'),
        }, diagnostics, cap);
      }

      // Member resolution
      for (let j = 0; j < (group.members ?? []).length; j++) {
        if (cap.capped) break;
        const memberId = group.members![j]!;
        if (!indexes.resources.has(memberId)) {
          tryEmit({
            code: 'V-REF-003',
            stage: 2,
            severity: 'error',
            message: `Group "${group.id}": member "${memberId}" references a non-existent resource`,
            path: pointer('topology', 'groups', i, 'members', j),
          }, diagnostics, cap);
        }
      }

      // Child resolution
      for (let j = 0; j < (group.children ?? []).length; j++) {
        if (cap.capped) break;
        const childId = group.children![j]!;
        if (!indexes.groups.has(childId)) {
          tryEmit({
            code: 'V-REF-004',
            stage: 2,
            severity: 'error',
            message: `Group "${group.id}": child "${childId}" references a non-existent group`,
            path: pointer('topology', 'groups', i, 'children', j),
          }, diagnostics, cap);
        }
      }
    }
  }

  // Step 6: Full cycle detection (DFS)
  if (!cap.capped && (document.topology.groups ?? []).length > 0) {
    detectCycles(document, indexes, diagnostics, cap);
  }

/**
 * Step 7: Custom type prefix validation (V-TYPE-007)
 * OSIRIS-1.0 section 8.3.2: custom types must use 'osiris.<namespace>.<type>'
 * format (at least 3 dot-separated segments).
 * Back-reference: OSIRIS-1.0 section 8.3.2: custom types must use 'osiris.<namespace>.<type>'
 * {@link https://github.com/osirisjson/osiris/blob/main/specification/v1.0/OSIRIS-JSON-v1.0.md#832-custom-type-naming|OSIRIS-1.0}
 */
  if (!cap.capped) {
    for (let i = 0; i < document.topology.resources.length; i++) {
      if (cap.capped) break;
      const r = document.topology.resources[i]!;
      if (r.type.startsWith('osiris.') && r.type.split('.').length < 3) {
        tryEmit({
          code: 'V-TYPE-007',
          stage: 2,
          severity: 'error',
          message: `Resource "${r.id}": type "${r.type}" uses 'osiris.' prefix but has fewer than 3 segments. Custom types must follow 'osiris.<namespace>.<type>' format.`,
          path: pointer('topology', 'resources', i, 'type'),
        }, diagnostics, cap);
      }
    }
    for (let i = 0; i < (document.topology.connections ?? []).length; i++) {
      if (cap.capped) break;
      const c = document.topology.connections![i]!;
      if (c.type.startsWith('osiris.') && c.type.split('.').length < 3) {
        tryEmit({
          code: 'V-TYPE-007',
          stage: 2,
          severity: 'error',
          message: `Connection "${c.id}": type "${c.type}" uses 'osiris.' prefix but has fewer than 3 segments. Custom types must follow 'osiris.<namespace>.<type>' format.`,
          path: pointer('topology', 'connections', i, 'type'),
        }, diagnostics, cap);
      }
    }
    for (let i = 0; i < (document.topology.groups ?? []).length; i++) {
      if (cap.capped) break;
      const g = document.topology.groups![i]!;
      if (g.type.startsWith('osiris.') && g.type.split('.').length < 3) {
        tryEmit({
          code: 'V-TYPE-007',
          stage: 2,
          severity: 'error',
          message: `Group "${g.id}": type "${g.type}" uses 'osiris.' prefix but has fewer than 3 segments. Custom types must follow 'osiris.<namespace>.<type>' format.`,
          path: pointer('topology', 'groups', i, 'type'),
        }, diagnostics, cap);
      }
    }
  }

  const hasErrors = diagnostics.some(d => d.severity === 'error');
  return {
    result: { diagnostics, passed: !hasErrors },
    indexes,
  };
}