# Changelog

All notable changes to the OSIRIS JSON Toolbox packages will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Package versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> [!NOTE]
> This changelog tracks the toolbox packages (`@osirisjson/core`, `@osirisjson/cli`, `@osirisjson/sdk`).
> For changes to the architectural guidelines and documentation, see [`docs/guidelines/v1.0/CHANGELOG.md`](docs/guidelines/v1.0/CHANGELOG.md).
> For changes to the OSIRIS specification, core schema and core architectural guidelines, see the [OSIRIS repository](https://github.com/osirisjson/osiris).

---

## [Unreleased]

### Added - 2026-02-22

- **V-TYPE-007** — custom type prefix validation in Stage 2: types using `osiris.` prefix must have at least 3 dot-separated segments (`osiris.<namespace>.<type>`) per OSIRIS-1.0 section 8.3.2. Applied to resources, connections, and groups.
- 8 new unit tests for V-TYPE-007 covering valid/invalid prefixes across all entity types and diagnostic capping
- 7 new unit tests for Stage 1 precise code attribution: V-META-001, V-META-002, V-TPGY-002, V-RES-004, V-RES-007, V-CONN-006, V-GRP-006

### Changed - 2026-02-22

- **Stage 1 code precision** — replaced `codeFromPath()` with `classifyAjvError()` in `stage1.ts`. Ajv errors are now classified using `instancePath` + `keyword` + `params` together, emitting 15+ specific V-* codes (e.g. V-RES-004 for empty resource type, V-META-002 for bad timestamp format) instead of coarse parent-level fallbacks (e.g. everything under `/topology/resources` was V-RES-001).

### Changed - 2026-02-21

- `src/registry/v1.0/codes.json` updated with OSIRIS-1.0.0 specification validation rules
- `scripts/generate-assets.mjs` updated to handle array-format registry, added per-asset validation hook, deterministic sort by code
- `scripts/check-deps-direction.mjs` updated ROOT path calculation to use `dirname`
- `src/diagnostic/registry.ts` updated to expose `specRef`, `tags`, `deprecated`, `replacedBy` from `CodeEntry`
- `src/engine/stage1.ts` updated V-DOC-002/003 assignments to match spec registry (V-DOC-002 = missing required fields, V-DOC-003 = invalid version format)


### Added - 2026-02-21

- Community and governance files: `CHANGELOG.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `MAINTAINERS.md`
- Monorepo root configuration: Empty source skeleton pnpm workspaces `pnpm-workspace.yaml`, turborepo pipeline (`turbo.json`), shared `tsconfig.base.json`
- Empty source skeleton build scripts: `scripts/generate-assets.mjs` JSON -> TS asset generation, `scripts/check-deps-direction.mjs` (forbidden dependency guard)
- `@osirisjson/core` package scaffold: `package.json`, `tsconfig.json`, `tsup.config.ts`
- `@osirisjson/cli` workspace stub
- `@osirisjson/sdk` workspace stub
- Empty source skeleton for `@osirisjson/core`:
  - `src/index.ts` - public API entry point
  - `src/types/osiris.ts` - OSIRIS document TypeScript types
  - `src/diagnostic/types.ts` - diagnostic model and validation options
  - `src/diagnostic/pointer.ts` - RFC 6901 JSON Pointer builder
  - `src/diagnostic/registry.ts` - V-* diagnostic code registry loader
  - `src/engine/loader.ts` - schema loader with Ajv 2020-12 and version routing
  - `src/engine/stage1.ts` - Stage 1 structural validation
  - `src/engine/stage2.ts` - Stage 2 semantic validation
  - `src/engine/stage3.ts` - Stage 3 domain validation
  - `src/engine/pipeline.ts` - pipeline orchestrator
  - `src/schema/v1.0/osiris.schema.json` - bundled OSIRIS JSON Schema v1.0
  - `src/registry/v1.0/codes.json` - V-* diagnostic code registry v1.0
  - `tests/fixtures/v1.0/` - 13 OSIRIS v1.0 specification example documents (IT and OT) 

---

## [0.1.0] - **not yet released**

Will be tagged when:
- All source files are implemented
- Integration test suite passes clean against all 13 specification fixtures
- Package is published to NPM as `@osirisjson/core@0.1.0`