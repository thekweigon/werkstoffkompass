# Delivery contract demo catalog (schema v1)

> English version of [`docs/data/katalog-liefervertrag.md`](../../data/katalog-liefervertrag.md). The German file is the source.

This contract is addressed to the team that delivers the demo data for the Material Compass. It describes storage, fields, rules and self-check. The schema `schemas/catalog/v1/catalog.schema.json` is authoritative (decision: ADR-0002); in case of contradiction, the schema applies.

## Purpose
The app shows a material overview (steels, stainless steels, aluminum alloys) with metadata and alloying elements per material. The file is also the contract for later extensions (larger catalog, partner applications). It is **language-neutral**: no translated texts.

## Storage and delivery
- File: `public/data/catalog.json` (UTF-8, JSON, 2 spaces indentation).
- Delivery via pull request. Only this file and (recommended) `docs/data/katalog-quellen.md` with a list of sources, access date and the note “Demodaten ohne Gewähr” (demo data without guarantee) are to be delivered.
- Do not touch: `schemas/`, `src/`, translation files. If you need an element that is not translated below, report it (see “Element names and group names”).

## Scope
- About 40–50 materials in total (check warns outside 30–60).
- At least 10 materials per group.
- At least 3 materials **without** equivalent designations (omit `designations`, do not leave it empty) where nothing is publicly documented.

## Structure
```text
catalog
├─ schemaVersion   "1.0.0"  (pattern ^1\.\d+\.\d+$)
├─ catalogVersion  "YYYY-MM-DD"  (date of the data version)
├─ groups[]        { id, order }
├─ sources[]       { id, title, publisher, url, license, accessed }
└─ materials[]     { id, number, name, group, standard, designations?[], composition[], sourceId }
```
No other fields (`additionalProperties: false`), not on sublevels either.

### Groups (`groups`)
Exactly these three, with these IDs and orders (PO decision):

| `id` | `order` |
|---|---|
| `steel` | 1 |
| `stainless-steel` | 2 |
| `aluminium` | 3 |

### Sources (`sources`)
| Field | Meaning |
|---|---|
| `id` | stable identifier, e.g. `src-hersteller-a` |
| `title` | title of the document |
| `publisher` | publisher/manufacturer/association |
| `url` | publicly accessible address (valid URI) |
| `license` | basis for using the adopted data, e.g. “öffentlich zugängliches Datenblatt; nur Faktenangaben übernommen” (publicly accessible data sheet; only factual information adopted) |
| `accessed` | access date `YYYY-MM-DD` |

Rules: Each material refers via `sourceId` to **exactly one** source with license information (mandatory). Each source should be used by at least one material. Only license-free or public **facts** (composition limits) are adopted, no tables or texts as a whole, no standard texts, no sources with ShareAlike/copyleft obligations. The delivering team is responsible for ensuring that the data is license-free.

### Materials (`materials[]`)
| Field | Mandatory | Meaning and rules |
|---|---|---|
| `id` | yes | stable, URL-safe, unique, pattern `^[a-z0-9][a-z0-9.-]*$`. Steels: material number, e.g. `1.4301`; aluminum: `en-aw-6082` |
| `number` | yes | material number, unique. **For aluminum the EN AW number**, e.g. `EN AW-6082` |
| `name` | yes | short name, e.g. `X5CrNi18-10`, `EN AW-AlSi1MgMn` |
| `group` | yes | `steel`, `stainless-steel` or `aluminium` |
| `standard` | yes | standard, e.g. `EN 10088-2`, `EN 573-3` |
| `designations` | no | equivalent designations `{ system, value }`, e.g. `{ "system": "AISI", "value": "304" }`; only where publicly documented, otherwise omit the field |
| `composition` | yes | at least 1 entry; **the order is the display order** (deliver it as it should be displayed). Uniform: base element (`balance`) first, then the usual order of the standard (e.g. C, Si, Mn, P, S, … Cr, Ni, Mo) |
| `sourceId` | yes | reference to `sources[].id` |

### Content (`composition[]`)
Unit: **% by mass**, numbers 0 to 100, decimal point (JSON number, no texts). Exactly one of the three forms per element:

| Form | Example | Display |
|---|---|---|
| Range/limit `min` and/or `max` (at least one) | `{ "element": "Cr", "min": 17.5, "max": 19.5 }`, `{ "element": "C", "max": 0.07 }`, `{ "element": "Al", "min": 0.02 }` | “17,5 – 19,5”, “≤ 0,07”, “≥ 0,02” |
| fixed value `value` | `{ "element": "Mn", "value": 0.7 }` | “0,7” |
| balance `balance: true` | `{ "element": "Fe", "balance": true }` | “Rest” (balance) |

Data rules (checked in stage 26, with a rule identifier in the error message `<Datei>: <Pfad>: <Kennung>: <Detail>` (file, path, identifier, detail)). `element` is an element symbol (pattern `^[A-Z][a-z]?$`, e.g. `Fe`, `Cr`). There are two kinds of rules (ADR-0002, change in release 2):

- **Integrity rules** are additionally checked by the app when loading (`parseCatalog`, US-015): A catalog that violates them is never displayed or saved. Their content is unchanged; they just have an identifier now.
- **Delivery rules** are only checked by stage 26 at the data team; the app does not need them at runtime and accepts such a catalog.

| Identifier | Kind | Rule |
|---|---|---|
| `ref-group` | Integrity | `materials[].group` refers to an existing group |
| `ref-source` | Integrity | `materials[].sourceId` refers to an existing source |
| `unique-material-id` | Integrity | `materials[].id` is unique |
| `unique-material-number` | Integrity | `materials[].number` is unique |
| `unique-element` | Integrity | element only once per material |
| `min-le-max` | Integrity | `min` ≤ `max` |
| `single-balance` | Integrity | at most one `balance` per material |
| `unique-group-id` | Integrity | `groups[].id` is unique |
| `unique-group-order` | Integrity | `groups[].order` is unique |
| `unique-source-id` | Delivery | `sources[].id` is unique |

Further rules follow with US-009 (equivalent designations, see below). The app ignores unknown fields and accepts every minor version of `1.x`; a different major version is rejected. This does not change the schema and rules.

### Standards systems of the equivalent designations (`designations[].system`)
PO decision (2026-12-09), schema v1.0.0 remains unchanged. Exactly these systems are permitted, in exactly this spelling:

| `system` | Meaning |
|---|---|
| `AISI` | AISI/SAE designation (USA), e.g. `304` |
| `UNS` | Unified Numbering System, e.g. `S32205` |
| `AA` | Aluminum Association designation, e.g. `6082` |

Rules: At most one entry per combination of `system` and `value` for each material. Several designations per material and per system are permitted. Further systems are a contract change and are agreed with the PO beforehand. Today UNS occurs only once; the data team may **optionally** deliver further UNS entries, but only where publicly documented (factual information, source per material, no tables as a whole). Equivalent designations are approximations, not statements of equivalence. The data rules are checked in stage 26: `designation-system` (system from the list, delivery rule; the app accepts other systems at runtime) and `unique-designation` (no duplicate combination of `system` and `value` per material, integrity rule; otherwise the app rejects the catalog). For comparing the values, the same normalization applies as for the search (upper/lower case, spaces, periods and hyphens ignored): `304` and ` 304 ` are the same designation, `304` and `304L` are not.

## Element names and group names
Names of elements and groups do **not** belong in the catalog but in our translation files `src/i18n/locales/{de,fr}/catalog.json` (keys `group.<id>`, `element.<symbol>`). Check stage 25 fails if an element that occurs in the catalog is missing there. These symbols are already translated (DE and FR):

`Ag, Al, As, B, Be, Bi, C, Ca, Cd, Ce, Co, Cr, Cu, Fe, Ga, H, Hf, Li, Mg, Mn, Mo, N, Nb, Ni, O, P, Pb, S, Sb, Sc, Se, Si, Sn, Sr, Ta, Te, Ti, V, W, Zn, Zr`

If another symbol occurs, please point this out in the pull request; we will add DE/FR.

## Example (valid)
```json
{
  "schemaVersion": "1.0.0",
  "catalogVersion": "2026-12-09",
  "groups": [
    { "id": "steel", "order": 1 },
    { "id": "stainless-steel", "order": 2 },
    { "id": "aluminium", "order": 3 }
  ],
  "sources": [
    {
      "id": "src-beispiel",
      "title": "Beispiel-Datenblatt (Platzhalter)",
      "publisher": "Beispielhersteller",
      "url": "https://example.invalid/datenblatt",
      "license": "öffentlich zugängliches Datenblatt; nur Faktenangaben übernommen",
      "accessed": "2026-12-09"
    }
  ],
  "materials": [
    {
      "id": "1.4301",
      "number": "1.4301",
      "name": "X5CrNi18-10",
      "group": "stainless-steel",
      "standard": "EN 10088-2",
      "designations": [{ "system": "AISI", "value": "304" }],
      "composition": [
        { "element": "Fe", "balance": true },
        { "element": "C", "max": 0.07 },
        { "element": "Cr", "min": 17.5, "max": 19.5 },
        { "element": "Ni", "min": 8, "max": 10.5 }
      ],
      "sourceId": "src-beispiel"
    },
    {
      "id": "en-aw-5083",
      "number": "EN AW-5083",
      "name": "EN AW-AlMg4,5Mn0,7",
      "group": "aluminium",
      "standard": "EN 573-3",
      "composition": [
        { "element": "Al", "balance": true },
        { "element": "Mn", "value": 0.7 },
        { "element": "Mg", "min": 4, "max": 4.9 }
      ],
      "sourceId": "src-beispiel"
    }
  ]
}
```
The example only serves to show the form; the values are not delivery data, and the source is a placeholder. Real sources need an accessible `url`.

## Self-check
In the repository (after `npm ci`):

- Full check (schema and data rules, as in the check chain): `scripts/check.sh 26`
- Schema only, individually: `npx ajv validate --spec=draft2020 -c ajv-formats -s schemas/catalog/v1/catalog.schema.json -d public/data/catalog.json` (requires the package `ajv-cli`, e.g. `npx -y ajv-cli@5 …`)
- Translations of the elements: `scripts/check.sh 25`

Before the pull request, please also check: every `url` is accessible (e.g. `curl -sI <url>`), every source has license information, the scope and minimum numbers from “Scope” are met.
