/**
 * OSIRIS JSON v1.0 Integration tests - all 13 specification example documents.
 *
 * Every fixture MUST validate with zero errors against the engine
 * using the 'strict' profile (all three stages).
 *
 * Warnings and info diagnostics are acceptable (they indicate best-practice
 * suggestions, not conformance failures).
 *
 * If a fixture fails this test suite, either:
 *   a) The fixture contains an error -> fix the fixture
 *   b) The engine has a false positive -> investigate and fix the engine
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from '../../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES  = join(__dirname, '../fixtures/v1.0');

function loadFixture(relativePath: string): object {
  const fullPath = join(FIXTURES, relativePath);
  const raw = readFileSync(fullPath, 'utf-8');
  return JSON.parse(raw) as object;
}

function errors(doc: object, profile: 'default' | 'strict' = 'strict') {
  return validate(doc, { profile }).filter(d => d.severity === 'error');
}

// =============================================================================
// IT - Hyperscalers
// =============================================================================
describe('IT / hyperscalers', () => {
  it('osiris_hyperscaler_infrastructure_belonging.json - no errors', () => {
    const doc = loadFixture('IT/hyperscalers/osiris_hyperscaler_infrastructure_belonging.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_minimal_hyperscalers_infrastructure.json - no errors', () => {
    const doc = loadFixture('IT/hyperscalers/osiris_minimal_hyperscalers_infrastructure.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_multi_hyperscaler_environment.json - no errors', () => {
    const doc = loadFixture('IT/hyperscalers/osiris_multi_hyperscaler_environment.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_simple_hyperscaler_infrastructure.json - no errors', () => {
    const doc = loadFixture('IT/hyperscalers/osiris_simple_hyperscaler_infrastructure.json');
    expect(errors(doc)).toEqual([]);
  });
});

// =============================================================================
// IT - Cloud Providers
// =============================================================================
describe('IT / cloud', () => {
  it('osiris_minimal_cloud_provider_infrastructure.json - no errors', () => {
    const doc = loadFixture('IT/cloud/osiris_minimal_cloud_provider_infrastructure.json');
    expect(errors(doc)).toEqual([]);
  });
});

// =============================================================================
// IT - Hybrid environments
// =============================================================================
describe('IT / hybrid', () => {
  it('osiris_hybrid_hyperscaler_on_premise.json - no errors', () => {
    const doc = loadFixture('IT/hybrid/osiris_hybrid_hyperscaler_on_premise.json');
    expect(errors(doc)).toEqual([]);
  });
});

// =============================================================================
// IT - On-premise environments
// =============================================================================
describe('IT / on-premise', () => {
  it('osiris_minimal_on_premise_infrastructure.json - no errors', () => {
    const doc = loadFixture('IT/on-premise/osiris_minimal_on_premise_infrastructure.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_on_premise_network_topology.json - no errors', () => {
    const doc = loadFixture('IT/on-premise/osiris_on_premise_network_topology.json');
    expect(errors(doc)).toEqual([]);
  });
});

// =============================================================================
// OT - On-premise environments
// =============================================================================
describe('OT / on-premise', () => {
  it('osiris_door_access_control.json - no errors', () => {
    const doc = loadFixture('OT/on-premise/osiris_door_access_control.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_industrial_printer.json - no errors', () => {
    const doc = loadFixture('OT/on-premise/osiris_industrial_printer.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_it_ot_cross_network_topology.json - no errors', () => {
    const doc = loadFixture('OT/on-premise/osiris_it_ot_cross_network_topology.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_minimal_ot_infrastructure.json - no errors', () => {
    const doc = loadFixture('OT/on-premise/osiris_minimal_ot_infrastructure.json');
    expect(errors(doc)).toEqual([]);
  });

  it('osiris_security_camera.json - no errors', () => {
    const doc = loadFixture('OT/on-premise/osiris_security_camera.json');
    expect(errors(doc)).toEqual([]);
  });
});