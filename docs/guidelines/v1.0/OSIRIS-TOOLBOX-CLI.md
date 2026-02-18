# OSIRIS JSON Toolbox CLI - Command Orchestration and CI/CD Behavior<!-- omit in toc -->
| Field     | Value |
| --------- | ----- |
| Authors   | Tia Zanella [skhell](https://github.com/skhell) |
| Revision  | 1.0.0-DRAFT |
| Creation date      | 14 February 2026 |
| Last revision date | 18 February 2026 |
| Status    | Draft |
| Document ID | OSIRIS-ADG-TLB-CLI-1.0 |
| Document URI | [OSIRIS-ADG-TLB-CLI-1.0](https://github.com/osirisjson/osiris-toolbox/tree/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CLI.md) |
| Document Name | OSIRIS JSON Toolbox CLI - Command Orchestration and CI/CD Behavior |
| Specification ID | OSIRIS-1.0 |
| Specification URI | [OSIRIS-1.0](https://github.com/osirisjson/osiris/tree/main/specification/v1.0/OSIRIS-JSON-v1.0.md) |
| Schema URI | [OSIRIS-1.0](https://osirisjson.org/schema/v1.0/osiris.schema.json) |
| License   | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Repository | [github.com/osirisjson/osiris-toolbox](https://github.com/osirisjson/osiris-toolbox) |

# Table of Content
<!-- work in progress -->


# 1 CLI design principles
`@osirisjson/cli` is the primary CI-friendly and developer-friendly interface to the OSIRIS validation engine. It reads OSIRIS documents from disk or `stdin`, delegates validation to `@osirisjson/core` and presents results in both human and machine-readable formats. The CLI **MUST NOT** re-implement validation logic; it is strictly an orchestration and presentation layer.

> [!NOTE]
> Back-reference: The CLI's role and boundaries are defined in [OSIRIS-ADG-1.0](https://github.com/osirisjson/osiris/tree/main/docs/guidelines/v1.0/OSIRIS-ARCHITECTURE.md) section 2.2.3.
> Validation engine internals (pipeline stages, diagnostics model, schema loading) are defined in [OSIRIS-ADG-TLB-CORE-1.0](https://github.com/osirisjson/osiris-toolbox/tree/main/docs/guidelines/v1.0/OSIRIS-TOOLBOX-CORE.md).
> The diagnostic code registry and severity model are defined in [OSIRIS-ADG-VL-1.0](https://github.com/osirisjson/osiris/tree/main/docs/guidelines/v1.0/OSIRIS-VALIDATION-LEVELS.md).

---

## 1.1 Unix philosophy and composition
The CLI follows Unix conventions so it composes naturally with existing shell workflows and CI systems.

**Separation of streams:**
- `stdout` carries command results (validation diagnostics and result envelopes). This is the only stream that downstream tools (pipes, redirects, `jq`) **SHOULD** consume.
- `stderr` carries **operational** messages only: usage errors, unreadable files, invalid JSON parse errors, and optional progress indicators. `stderr` **MUST NOT** contain validation diagnostics, and **MUST NOT** contain messages that change or explain validation outcomes (e.g. schema fallback decisions).

**Quiet JSON mode:**
When `--format json` is active, the CLI **SHOULD** keep `stderr` empty unless an `OPERATIONAL_ERROR` occurs. Progress indicators or summaries **MAY** be enabled only behind an explicit verbosity flag (e.g. `--verbose`), and **MUST** remain strictly optional.


**Stdin support:**
The CLI **MUST** accept documents from `stdin` when no file arguments are provided or when `-` is passed explicitly, enabling pipeline composition (e.g. `cat osiris-document-example.json | npx @osirisjson/cli validate -`). When reading from `stdin`, the CLI **SHOULD** buffer the full input before validation to provide accurate source-text ranges.

**Single responsibility:**
Each CLI command does one thing. The `validate` command validates; it does not transform, merge or generate documents. Future commands (e.g. `format`, `info`) **SHOULD** follow the same pattern: one verb, one job, composable via pipes.

---

## 1.2 Deterministic behavior
CI pipelines depend on predictable output. The CLI **MUST** produce identical results for identical inputs regardless of environment, locale or terminal capabilities.

**Invariants:**
- Same document + same flags + same `@osirisjson/core` version = same exit code and same diagnostics (ordering, content, count).
- No network calls during validation. Schema resolution is offline-first (see section 2.3).
- Color and formatting are presentation concerns that **MUST NOT** affect the content of `stdout` when `--format json` is active.
- Timestamps or wall-clock values **MUST NOT** appear in validation output. Diagnostics reference document content, not execution time.

**Environment isolation:**
The CLI **MUST NOT** read implicit configuration from home directories, environment variables or global config files unless explicitly documented. All behavior-affecting options are passed via flags. This prevents "works on my machine" drift between local and CI environments.
