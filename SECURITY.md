# Security policy

## Supported versions

Only the latest published version of each package receives security fixes.
Older versions are not backported unless the severity warrants it.

| Package            | Version | Supported |
|--------------------|---------|-----------|
| `@osirisjson/core` | 0.1.x   | Yes       |
| `@osirisjson/cli`  | 0.1.x   | Yes       |

---

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

Use one of the following private channels:

1. **GitHub private security advisory (preferred)**
   Navigate to the repository on GitHub and open a [private security advisory](https://github.com/osirisjson/osiris/security/advisories/new).
   This keeps the report confidential until a fix is published.

2. **Email**
   Send a report to [tiazanella@osirisjson.org](mailto:tiazanella@osirisjson.org).
   Encrypt sensitive reports with the maintainer's public key if available.

### What to include

A useful report contains:

- A clear description of the vulnerability and its potential impact
- The affected package(s) and version(s)
- Step-by-step reproduction instructions or a minimal proof-of-concept
- Any relevant log output, stack traces, or example payloads
- Your suggested severity (Critical / High / Medium / Low / Informational)

### Response timeline

| Event | Target |
|---|---|
| Acknowledgement | Within 3 business days |
| Initial assessment | Within 7 business days |
| Fix or mitigation | Depends on severity - critical issues are prioritised immediately |
| Public disclosure | Coordinated with the reporter; typically after a fix is released |

If you have not received an acknowledgement within 3 business days, follow up by email at [tiazanella@osirisjson.org](mailto:tiazanella@osirisjson.org).

---

## Disclosure policy

This project follows **coordinated (responsible) disclosure**:

1. The reporter submits a private report.
2. Maintainers confirm the issue and work on a fix.
3. A patched release is published.
4. A GitHub Security Advisory (CVE if applicable) is published simultaneously.
5. The reporter is credited unless they request anonymity.

---

## Security considerations for users

### Offline-first validation

The validation engine (`@osirisjson/core`) and CLI (`@osirisjson/cli`) **are designed to be fully offline**. The `validate()` function **never makes network requests**. Schema resolution uses only bundled or locally cached schemas. A future `osiris schema update` command - when implemented - will be the only explicit, opt-in step that contacts the network.

This means:

- Validating untrusted JSON documents **does and MUST NOT expose your network**.
- No external server MUST be contacted implicitly when you run `osirisjson validate`.

### Plugin safety

If you load third-party plugins via `@osirisjson/core`, be aware that the plugin API contract requires plugin `check` functions to be synchronous and perform no I/O or network calls. However, the engine **cannot enforce** this at runtime - a malicious or poorly written plugin could violate the contract. Only load plugins from sources you trust.

### Dependency supply chain

This project uses `pnpm` with a locked `pnpm-lock.yaml`. Before installing dependencies in a production or CI environment:

- Verify the lockfile is committed and unmodified.
- Use `pnpm audit` to check for known vulnerabilities in dependencies.
- Pin your Node.js version to `>=20.0.0` (the minimum supported runtime).

### Running the CLI on untrusted input

The CLI reads files from the local filesystem and passes their contents through the validation pipeline. No content is sent externally. However, follow standard least-privilege practices when running the CLI in automated pipelines:

- Do not run it as root.
- Restrict filesystem access to only the directories being validated.

---

## Out of Scope

The following are **not** considered security vulnerabilities for this project:

- Denial-of-service via very large or deeply nested JSON documents (no size limits are enforced by design; callers are responsible for input size limits).
- Issues in Node.js itself or third-party dependencies - report those upstream.
- Social engineering attacks on maintainers.
- Theoretical vulnerabilities without a working proof of concept.

---

## Security-Related contacts

| Role | Contact |
|---|---|
| Lead Maintainer (email) | Tia Zanella `@skhell` - [tiazanella@osirisjson.org](mailto:tiazanella@osirisjson.org) |
| Lead Maintainer (Matrix) | [@skhell:matrix.org](https://matrix.to/#/@skhell:matrix.org) |
| General community | [community@osirisjson.org](mailto:community@osirisjson.org) |
