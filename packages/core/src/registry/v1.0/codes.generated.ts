// =============================================================================
// OSIRIS JSON GENERATED FILE - DO NOT EDIT
// Source:  packages/core/src/registry/v1.0/codes.json
// SHA-256: 9f7230e4bde0c923e362498eb8e6936ec70064c2ab6ef1d733a98c58789fc539
// Run `node scripts/generate-assets.mjs` to regenerate.
// =============================================================================

const codes = {
  "specVersion": "1.0",
  "toolboxVersion": "0.1.0",
  "docsBaseUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation",
  "description": "OSIRIS JSON diagnostic code registry aligned to OSIRIS-1.0.0 validation rules (Level 1/2/3).",
  "codes": [
    {
      "code": "V-CONN-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing required connection fields",
      "description": "Connection MUST contain 'id', 'source', 'target', and 'type'.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "structural"
      ]
    },
    {
      "code": "V-CONN-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Connection id is empty",
      "description": "Connection id MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-004"
    },
    {
      "code": "V-CONN-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate connection id",
      "description": "Connection id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-002"
    },
    {
      "code": "V-CONN-004",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid connection source reference",
      "description": "Connection source MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "ref"
      ],
      "deprecated": true,
      "replacedBy": "V-REF-001"
    },
    {
      "code": "V-CONN-005",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid connection target reference",
      "description": "Connection target MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "ref"
      ],
      "deprecated": true,
      "replacedBy": "V-REF-002"
    },
    {
      "code": "V-CONN-006",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Connection type is empty",
      "description": "Connection type MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "type"
      ]
    },
    {
      "code": "V-CONN-007",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Invalid connection type format",
      "description": "Connection type MUST match dot-notation pattern ^[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*)*$.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.5",
      "tags": [
        "connection",
        "type"
      ],
      "deprecated": true,
      "replacedBy": "V-TYPE-006"
    },
    {
      "code": "V-DIAG-001",
      "stage": 1,
      "defaultSeverity": "warning",
      "title": "Diagnostic output capped",
      "description": "Total diagnostics exceeded the configured limit; additional findings were suppressed.",
      "tags": [
        "diagnostic",
        "engine"
      ]
    },
    {
      "code": "V-DOC-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Document is not a JSON object",
      "description": "Top-level value MUST be a JSON object (not an array, string, number, etc.).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.1",
      "tags": [
        "doc",
        "structural"
      ]
    },
    {
      "code": "V-DOC-002",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing required top-level fields",
      "description": "Document MUST contain 'version', 'metadata', and 'topology' fields.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.1",
      "tags": [
        "doc",
        "structural"
      ]
    },
    {
      "code": "V-DOC-003",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Invalid document version format",
      "description": "'version' MUST be a string matching SemVer (MAJOR.MINOR.PATCH).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.1",
      "tags": [
        "doc",
        "version"
      ]
    },
    {
      "code": "V-DOC-004",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Unsupported OSIRIS version",
      "description": "For OSIRIS documents, 'version' MUST be 1.0.0 or later v1.x.y versions supported by the consumer.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.1",
      "tags": [
        "doc",
        "version"
      ]
    },
    {
      "code": "V-DOM-001",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Unrecognized resource type",
      "description": "Resource types SHOULD be standard types; consumers MAY warn but MUST NOT reject documents.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.7",
      "tags": [
        "domain",
        "type"
      ]
    },
    {
      "code": "V-DOM-002",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Unrecognized connection type",
      "description": "Connection types SHOULD be standard types; consumers MAY warn but MUST NOT reject documents.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.7",
      "tags": [
        "domain",
        "type"
      ]
    },
    {
      "code": "V-DOM-003",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Unrecognized group type",
      "description": "Group types SHOULD be standard types; consumers MAY warn but MUST NOT reject documents.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.7",
      "tags": [
        "domain",
        "type"
      ]
    },
    {
      "code": "V-DOM-004",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Non-standard properties",
      "description": "Properties SHOULD follow naming conventions for the given resource type.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.7",
      "tags": [
        "domain",
        "properties"
      ]
    },
    {
      "code": "V-DOM-005",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Questionable connection semantics",
      "description": "Connections SHOULD make semantic sense for resource type pairs.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.7",
      "tags": [
        "domain",
        "semantics"
      ]
    },
    {
      "code": "V-EXT-001",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid extension namespace prefix",
      "description": "Extension namespaces MUST use 'osiris.<namespace>' prefix.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.6",
      "tags": [
        "ext",
        "namespace"
      ]
    },
    {
      "code": "V-EXT-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid extension namespace format",
      "description": "Extension namespaces MUST match ^osiris\\.[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*)*$.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.6",
      "tags": [
        "ext",
        "namespace"
      ]
    },
    {
      "code": "V-EXT-003",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Unknown extension namespace",
      "description": "Consumers MUST accept unknown extension namespaces; they MAY log warnings but MUST NOT reject documents.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.6",
      "tags": [
        "ext",
        "compat"
      ]
    },
    {
      "code": "V-EXT-004",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Extension namespace not documented",
      "description": "Producers SHOULD document custom extension namespaces and SHOULD use reverse-domain notation (e.g., osiris.com.acme).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.6",
      "tags": [
        "ext",
        "convention"
      ]
    },
    {
      "code": "V-GRP-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing required group fields",
      "description": "Group MUST contain 'id' and 'type'.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "structural"
      ]
    },
    {
      "code": "V-GRP-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Group id is empty",
      "description": "Group id MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-004"
    },
    {
      "code": "V-GRP-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate group id",
      "description": "Group id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-003"
    },
    {
      "code": "V-GRP-004",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Group type is empty",
      "description": "Group type MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "type"
      ]
    },
    {
      "code": "V-GRP-005",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Invalid group type format",
      "description": "Group type MUST match dot-notation pattern ^[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*)*$.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "type"
      ],
      "deprecated": true,
      "replacedBy": "V-TYPE-006"
    },
    {
      "code": "V-GRP-006",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Group members is not an array",
      "description": "If present, group.members MUST be an array of strings.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "members"
      ]
    },
    {
      "code": "V-GRP-007",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid group member reference",
      "description": "Each group.members entry MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "ref"
      ],
      "deprecated": true,
      "replacedBy": "V-REF-003"
    },
    {
      "code": "V-GRP-008",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Group children is not an array",
      "description": "If present, group.children MUST be an array of strings.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "children"
      ]
    },
    {
      "code": "V-GRP-009",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid group child reference",
      "description": "Each group.children entry MUST reference an existing group id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.6",
      "tags": [
        "group",
        "ref"
      ],
      "deprecated": true,
      "replacedBy": "V-REF-004"
    },
    {
      "code": "V-ID-001",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate resource id",
      "description": "Every resource id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id",
        "resource"
      ]
    },
    {
      "code": "V-ID-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate connection id",
      "description": "Every connection id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id",
        "connection"
      ]
    },
    {
      "code": "V-ID-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate group id",
      "description": "Every group id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id",
        "group"
      ]
    },
    {
      "code": "V-ID-004",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "ID is empty",
      "description": "Resource, connection, and group ids MUST be non-empty strings.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id"
      ]
    },
    {
      "code": "V-ID-005",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Non-recommended resource id format",
      "description": "Resource ids SHOULD use provider::native-id format when applicable.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id",
        "convention"
      ]
    },
    {
      "code": "V-ID-006",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Cross-scope id reuse",
      "description": "Resource, connection and group IDs occupy separate namespaces; the same string MAY be used across scopes without conflict.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.2",
      "tags": [
        "id",
        "guidance"
      ]
    },
    {
      "code": "V-META-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing metadata.timestamp",
      "description": "metadata object MUST contain 'timestamp'.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.2",
      "tags": [
        "meta",
        "structural"
      ]
    },
    {
      "code": "V-META-002",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Invalid metadata.timestamp format",
      "description": "metadata.timestamp MUST be a valid ISO 8601 timestamp with timezone designator.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.2",
      "tags": [
        "meta",
        "timestamp"
      ]
    },
    {
      "code": "V-META-003",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "metadata.timestamp missing timezone",
      "description": "metadata.timestamp MUST include date, time, and timezone (Z or offset).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.2",
      "tags": [
        "meta",
        "timestamp"
      ]
    },
    {
      "code": "V-PROV-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing provider.name",
      "description": "Provider object MUST contain 'name'.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4.1",
      "tags": [
        "provider",
        "structural"
      ]
    },
    {
      "code": "V-PROV-002",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Provider name is empty",
      "description": "Provider name MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4.1",
      "tags": [
        "provider",
        "name"
      ]
    },
    {
      "code": "V-PROV-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid provider name format",
      "description": "Provider name MUST match ^[a-z0-9]+(\\.[a-z0-9]+)*$ (lowercase letters, digits, dots).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4.1",
      "tags": [
        "provider",
        "name"
      ]
    },
    {
      "code": "V-PROV-004",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Non-canonical provider name",
      "description": "Provider name SHOULD be a well-known canonical name (aws, azure, gcp, vmware, cisco, arista, etc.).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4.1",
      "tags": [
        "provider",
        "name",
        "convention"
      ]
    },
    {
      "code": "V-PROV-005",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Provider name not lowercase",
      "description": "Provider name MUST be lowercase.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.5",
      "tags": [
        "provider",
        "name"
      ],
      "deprecated": true,
      "replacedBy": "V-PROV-003"
    },
    {
      "code": "V-PROV-006",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Provider name violates allowed characters",
      "description": "Provider name MUST match ^[a-z0-9]+(\\.[a-z0-9]+)*$; hyphens/underscores/spaces/uppercase are not allowed.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.5",
      "tags": [
        "provider",
        "name"
      ],
      "deprecated": true,
      "replacedBy": "V-PROV-003"
    },
    {
      "code": "V-PROV-007",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Provider name not canonical",
      "description": "Producers SHOULD use canonical provider names for well-known vendors.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.5",
      "tags": [
        "provider",
        "name",
        "convention"
      ],
      "deprecated": true,
      "replacedBy": "V-PROV-004"
    },
    {
      "code": "V-PROV-008",
      "stage": 3,
      "defaultSeverity": "info",
      "title": "Provider recommended fields missing",
      "description": "Provider objects SHOULD include type, native_id and region when applicable.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.5",
      "tags": [
        "provider",
        "recommendation"
      ]
    },
    {
      "code": "V-REF-001",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Connection source does not resolve",
      "description": "Connection source MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "connection"
      ]
    },
    {
      "code": "V-REF-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Connection target does not resolve",
      "description": "Connection target MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "connection"
      ]
    },
    {
      "code": "V-REF-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Group member does not resolve",
      "description": "Each group.members entry MUST reference an existing resource id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "group"
      ]
    },
    {
      "code": "V-REF-004",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Group child does not resolve",
      "description": "Each group.children entry MUST reference an existing group id.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "group"
      ]
    },
    {
      "code": "V-REF-005",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Circular group nesting detected",
      "description": "Group hierarchies MUST NOT contain cycles.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "group",
        "cycle"
      ]
    },
    {
      "code": "V-REF-006",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Dangling references encountered",
      "description": "Consumers SHOULD report dangling references as warnings and MAY skip invalid connections/groups while processing valid resources.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.3",
      "tags": [
        "ref",
        "resilience"
      ]
    },
    {
      "code": "V-RES-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing required resource fields",
      "description": "Resource MUST contain 'id', 'type', and 'provider'.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "structural"
      ]
    },
    {
      "code": "V-RES-002",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Resource id is empty",
      "description": "Resource id MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-004"
    },
    {
      "code": "V-RES-003",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Duplicate resource id",
      "description": "Resource id MUST be unique within the document.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "id"
      ],
      "deprecated": true,
      "replacedBy": "V-ID-001"
    },
    {
      "code": "V-RES-004",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Resource type is empty",
      "description": "Resource type MUST be a non-empty string.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "type"
      ]
    },
    {
      "code": "V-RES-005",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Invalid resource type format",
      "description": "Resource type MUST match dot-notation pattern ^[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*)*$.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "type"
      ],
      "deprecated": true,
      "replacedBy": "V-TYPE-006"
    },
    {
      "code": "V-RES-006",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Resource type has too few segments",
      "description": "Resource type MUST contain at least two segments (e.g., compute.vm).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "type"
      ],
      "deprecated": true,
      "replacedBy": "V-TYPE-005"
    },
    {
      "code": "V-RES-007",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Resource provider is not an object",
      "description": "Resource provider MUST be an object.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.4",
      "tags": [
        "resource",
        "provider"
      ]
    },
    {
      "code": "V-TPGY-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Missing topology.resources",
      "description": "topology object MUST contain 'resources' field.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.3",
      "tags": [
        "topology",
        "structural"
      ]
    },
    {
      "code": "V-TPGY-002",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "topology.resources is not an array",
      "description": "topology.resources MUST be an array (may be empty).",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.3",
      "tags": [
        "topology",
        "structural"
      ]
    },
    {
      "code": "V-TPGY-003",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "topology.connections is not an array",
      "description": "If present, topology.connections MUST be an array.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.3",
      "tags": [
        "topology",
        "structural"
      ]
    },
    {
      "code": "V-TPGY-004",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "topology.groups is not an array",
      "description": "If present, topology.groups MUST be an array.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.2.3",
      "tags": [
        "topology",
        "structural"
      ]
    },
    {
      "code": "V-TYPE-001",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type contains uppercase",
      "description": "Type strings MUST contain only lowercase letters and digits.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-002",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type uses invalid separators",
      "description": "Type segments MUST be separated by dots; underscores, hyphens and spaces are not allowed.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-003",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type starts or ends with dot",
      "description": "Type strings MUST NOT start or end with a dot.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-004",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type contains consecutive dots",
      "description": "Type strings MUST NOT contain consecutive dots ('..').",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-005",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type has too few segments",
      "description": "Type strings MUST contain at least two segments.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-006",
      "stage": 1,
      "defaultSeverity": "error",
      "title": "Type does not match required pattern",
      "description": "Type strings MUST match ^[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*)+$.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "format"
      ]
    },
    {
      "code": "V-TYPE-007",
      "stage": 2,
      "defaultSeverity": "error",
      "title": "Invalid custom type prefix usage",
      "description": "Custom types MUST use 'osiris.' prefix; standard types MUST NOT use 'osiris.' prefix.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "namespace"
      ]
    },
    {
      "code": "V-TYPE-008",
      "stage": 3,
      "defaultSeverity": "warning",
      "title": "Type is overly deep",
      "description": "Type strings SHOULD NOT exceed 4–5 segments; highly specific details belong in properties.",
      "docsUrl": "https://osirisjson.org/en/docs/spec/v10/09-validation/",
      "specRef": "OSIRIS-1.0.0 chapter 9.3.4",
      "tags": [
        "type",
        "convention"
      ]
    }
  ]
} as const;

export { codes };
export default codes;
export type CodesRegistry = typeof codes;
export type CodeEntry = typeof codes['codes'][number];
export type CodeKey = CodeEntry['code'];
