# ADR-0002: Catalog format, schema validation and data access layer

> English version of [`docs/architecture/adr/0002-katalogformat-und-datenzugriff.md`](../../../architecture/adr/0002-katalogformat-und-datenzugriff.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** US-001 (AK-1, AK-5, AK-7–AK-9), US-002, US-003, NFR-05, NFR-10, NFR-11, quality goals 1–3

## Context
Release 1 delivers the demo catalog (30–60 materials) as a static file with the app. Later, a large, maintained catalog with a server and a shared catalog with a partner application are to follow. The format is therefore a **contract** and must be versioned, language-neutral and checkable independently of the programming language.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: JSON file, loaded at runtime via `fetch`, JSON Schema (2020-12) as the contract** | catalog can be exchanged without a rebuild; loading errors can be tested realistically (NFR-10); schema also usable for Python/a partner application; a server later is just a different URL | one more request at startup |
| B: JSON via `import` into the bundle | no loading error possible, simpler | catalog fixed in the code; US-001 AK-5/AK-7 not meaningful; later switch to a server affects all callers |
| C: SQLite/IndexedDB | queries, offline | oversized for 60 entries, contradicts “no server”, more dependencies |
| Runtime check with zod | one type system for checking and types | runtime dependency (~13 KB gz), second contract source next to JSON Schema |

## Decision
Option A. Runtime check by a small, handwritten parser; full schema check in the check chain.

**Files**
- Contract: `schemas/catalog/v1/catalog.schema.json` (JSON Schema 2020-12, `additionalProperties: false`).
- Data: `public/data/catalog.json` (delivered unchanged to `dist/data/`).
- Source record: `docs/data/katalog-quellen.md` (human-readable, supplements the field `sources`).

**Schema v1 (fields)**
| Path | Type | Rule |
|---|---|---|
| `schemaVersion` | string | SemVer, pattern `^1\.\d+\.\d+$` (major version = schema folder) |
| `catalogVersion` | string | date `JJJJ-MM-TT` (YYYY-MM-DD) of the data version |
| `groups[]` | `{ id, order }` | `id` pattern `^[a-z][a-z0-9-]*$` (release 1: `steel`, `stainless-steel`, `aluminium`), `order` integer ≥ 1, unique |
| `sources[]` | `{ id, title, publisher, url, license, accessed }` | `url` format `uri`, `accessed` date; `license` describes the basis for use |
| `materials[]` | object | see below; list may be empty (US-001 AK-9) |
| `materials[].id` | string | stable, URL-safe, pattern `^[a-z0-9][a-z0-9.-]*$`, e.g. `1.4301`, `en-aw-6082` |
| `materials[].number` | string | material number; for aluminum the EN AW number (e.g. `EN AW-6082`) |
| `materials[].name` | string | short name, e.g. `X5CrNi18-10`, `EN AW-AlSi1MgMn` |
| `materials[].group` | string | reference to `groups[].id` |
| `materials[].standard` | string | standard, e.g. `EN 10088-2` |
| `materials[].designations[]` | `{ system, value }` | optional, e.g. `{ "system": "AISI", "value": "304" }` |
| `materials[].composition[]` | object | at least 1 entry; order = display order (US-003 AK-3) |
| `composition[].element` | string | element symbol, pattern `^[A-Z][a-z]?$` |
| `composition[]` content | exactly one form | `{ min?, max? }` (at least one), `{ value }` or `{ balance: true }`; numbers 0–100 in % by mass |
| `materials[].sourceId` | string | reference to `sources[].id` |

Translatable catalog texts (group and element names) are **not** in the catalog, but under stable keys `group.<id>` and `element.<symbol>` in the text catalog `catalog` (ADR-0003). The catalog stays language-neutral.

**Data access layer** `src/catalog/` (framework-free)
```ts
export interface CatalogRepository { load(signal?: AbortSignal): Promise<Catalog>; }
export class HttpCatalogRepository implements CatalogRepository { constructor(url: string, timeoutMs = 8000) }
export function parseCatalog(input: unknown): Catalog;            // throws CatalogFormatError
export class CatalogLoadError extends Error { kind: 'network' | 'http' | 'timeout' | 'format' }
```
- Types `Catalog`, `Material`, `CompositionEntry` in `src/domain/catalog.ts` (handwritten, mirror of the schema).
- Catalog URL from `import.meta.env.VITE_CATALOG_URL`, default `./data/catalog.json` (relative to the app). A catalog on a **foreign origin** is blocked by the CSP (`default-src 'self'`); for this, `connect-src` must be extended by that origin – in the meta CSP (`vite.config.ts`) and in the header (`public/_headers`, ADR-0008); in addition, the foreign server must allow CORS.
- Time limit 8 s (`AbortSignal.timeout`) → `CatalogLoadError('timeout')`; this ensures that the error message appears before 10 s (NFR-10).
- `parseCatalog` rejects an unknown schema major version (`kind: 'format'`).
- Only `src/catalog/` may call `fetch` or reference the catalog file (guards G2, G5).

**Check** `scripts/check.d/26-catalog.sh`: ajv against the schema, plus data rules (unique `id`/`number`, valid references, `min ≤ max`, at most one base element, unique group order). The demo catalog and all valid test fixtures `src/test/fixtures/**/*.catalog.json` are checked; deliberately invalid fixtures are named `invalid-*.json`.

## Consequences
- Schema changes are contract changes: compatible additions raise the minor version; incompatible ones get `schemas/catalog/v2/` and an adjustment of the parser in the same task.
- A later server catalog or an offline cache is another implementation of `CatalogRepository`; views stay unchanged.
- New development dependencies: `ajv`, `ajv-formats` (check chain only).

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10) – without a schema change
Schema v1.0.0 stays unchanged (PO decision on F-04, minimal variant).

**Runtime check like the check chain (US-015, NFR-14).** In addition to the structure, `parseCatalog` checks the same **integrity rules** as stage 26 and rejects the whole catalog with `CatalogLoadError('format')` (message with path and, where applicable, the duplicate value): `group` and `sourceId` refer to existing entries; `materials[].id` and `number` unique; element only once per material; `min ≤ max`; at most one `balance`; `groups[].id` and `order` unique; no duplicate combination of `designations[].system` and `value` per material (US-009).
- **Rule identifiers:** Every rule has an identifier (e.g. `ref-group`, `unique-material-id`, `unique-designation`). `scripts/check.d/lib/catalog-check.mjs` exports the list `DATA_RULES`; for each identifier there is a fixture `src/test/fixtures/invalid-rule-<kennung>.json`. A unit test runs **all** `invalid-*.json` through `parseCatalog` (they must be rejected), a self-test checks that every identifier has a fixture (US-015 AK-9). This keeps both checks in step, without shared code between the Node script and the app.
- **Delivery rules** apply only in the check chain, not at runtime: permitted standards systems (`AISI`, `UNS`, `AA`, delivery contract; US-009 AK-12), size of the demo catalog, unused sources (warning). Reason: another standards system should be able to appear through a data delivery without an app change (F-04); a list of systems in the app code would prevent that. Fixtures for this are named `delivery-invalid-*.json`; stage 26 must reject them, `parseCatalog` must accept them.
- **Forward compatible (US-015 AK-8):** Unknown fields are ignored at all levels (also in `composition[]`, where they were rejected until now), as long as the mandatory fields are valid and the major version is `1`. The fixture `future-minor.json` (minor version `1.9.0`, additional fields) lies outside the stage 26 patterns, because schema v1.0.0 rejects additional fields.

**Offline (ADR-0009).** `OfflineFirstCatalogRepository` is the announced additional implementation of `CatalogRepository`; `HttpCatalogRepository.fetchCatalog()` additionally returns the response text for the content comparison. Only what passes `parseCatalog` is stored; when reading from storage, it is checked again.

**Delivery contract.** A new schema major version may only be delivered once the matching app version is in production; otherwise older app versions keep the stored version (ADR-0009, Consequences).
