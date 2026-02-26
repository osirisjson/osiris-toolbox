/**
 * TypeScript types for OSIRIS JSON documents (v1.0).
 *
 * These types mirror the canonical JSON Schema at:
 *   https://osirisjson.org/schema/v1.0/osiris.schema.json
 *
 * Index signatures ([key: string]: unknown) on every interface preserve
 * forward-compatibility: future MINOR versions may add fields that
 * validators and consumers must not reject.
 */

// =============================================================================
// Provider
// =============================================================================
export interface OsirisProvider {
  // Canonical provider identifier (lowercase dot-notation, e.g. "aws", "cisco.nxos")
  name: string;

  // Required when name === "custom". Reverse-domain namespace (e.g. "osiris.com.acme")
  namespace?: string;

  // Native resource identifier in the originating system
  native_id?: string;
  account?: string;
  tenant?: string;

  // Native resource type in the originating system (e.g. "AWS::EC2::Instance")
  type?: string;
  region?: string;
  zone?: string;
  subscription?: string;
  project?: string;
  site?: string;
  system?: string;
  source?: string;
  version?: string;
  [key: string]: unknown;
}

// =============================================================================
// Resource
// =============================================================================
export type OsirisStatus = 'active' | 'inactive' | 'degraded' | 'retired' | 'unknown';

export interface OsirisResource {
  // Unique resource identifier within this document
  id: string;

  // Dot-notation type (e.g. "compute.vm", "network.switch")
  type: string;
  name?: string;
  description?: string;
  provider: OsirisProvider;
  status?: OsirisStatus;

  // Provider-defined lifecycle state; opaque to OSIRIS JSON
  state?: string;
  properties?: Record<string, unknown>;
  extensions?: Record<string, Record<string, unknown>>;
  tags?: Record<string, string>;
  [key: string]: unknown;
}

// =============================================================================
// Connection
// =============================================================================
export type OsirisConnectionDirection = 'bidirectional' | 'forward' | 'reverse';

export interface OsirisConnection {
  // Unique connection identifier within this document
  id: string;

  // Dot-notation connection type (e.g. "network", "network.layer3")
  type: string;

  // resource.id of the source endpoint
  source: string;

  // resource.id of the target endpoint
  target: string;
  direction?: OsirisConnectionDirection;
  name?: string;
  description?: string;
  status?: OsirisStatus;

  // Provider-defined lifecycle state; opaque to OSIRIS JSON
  state?: string;
  properties?: Record<string, unknown>;
  extensions?: Record<string, Record<string, unknown>>;
  tags?: Record<string, string>;
  [key: string]: unknown;
}

// =============================================================================
// Group
// =============================================================================
export interface OsirisGroup {
  // Unique group identifier within this document
  id: string;

  // Dot-notation group type (e.g. "datacenter.rack", "cloud.vpc")
  type: string;
  name?: string;
  description?: string;

  // Resource IDs that belong to this group
  members?: string[];

  // child group IDs (for hierarchical grouping)
  children?: string[];
  properties?: Record<string, unknown>;
  extensions?: Record<string, Record<string, unknown>>;
  tags?: Record<string, string>;
  [key: string]: unknown;
}

// =============================================================================
// Topology
// =============================================================================
export interface OsirisTopology {
  resources: OsirisResource[];
  connections?: OsirisConnection[];
  groups?: OsirisGroup[];
  [key: string]: unknown;
}

// =============================================================================
// Metadata
// =============================================================================
export interface OsirisGenerator {
  name: string;
  version: string;
  url?: string;
  [key: string]: unknown;
}

export interface OsirisScope {
  name?: string;
  description?: string;
  providers?: string[];
  regions?: string[];
  accounts?: string[];
  environments?: string[];
  sites?: string[];
  clusters?: string[];
  [key: string]: unknown;
}

export interface OsirisMetadata {
  // RFC 3339 / ISO 8601 snapshot timestamp
  timestamp: string;
  generator?: OsirisGenerator;
  scope?: OsirisScope;
  [key: string]: unknown;
}

// =============================================================================
// Top-level document
// =============================================================================
export interface OsirisDocument {
  $schema?: string;
  // OSIRIS specification version (SemVer, e.g. "1.0.0")
  version: string;
  metadata: OsirisMetadata;
  topology: OsirisTopology;
  [key: string]: unknown;
}