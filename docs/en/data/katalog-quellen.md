# Demo catalog: sources and limits

> English version of [`docs/data/katalog-quellen.md`](../../data/katalog-quellen.md). The German file is the source.

As of: 2026-12-09 · File: `public/data/catalog.json` · Schema: v1 (ADR-0002) · `catalogVersion` 2026-12-09

## What the catalog contains

41 materials in three groups:

| Group | Number | Standards (reference for the limits) |
|---|---|---|
| Steels (`steel`) | 14 | EN 10025-2, EN 10083-2, EN 10083-3, EN 10084, EN 10087, EN ISO 683-17, EN ISO 4957 |
| Stainless steels (`stainless-steel`) | 14 | EN 10088-3 (long products) |
| Aluminum (`aluminium`) | 13 | EN 573-3 |

For each material: material number, short name, group, standard, limits of the chemical composition in % by mass (range, maximum or minimum value; base element as “Rest” (balance) always at the end), for 36 materials a common equivalent designation (AISI, UNS or AA). 5 materials deliberately have no equivalent designation (US-003 AK-11).

## Origin and basis for use

- The values are **factual information** (limits of the chemical composition) on standardized materials in common use worldwide. **No standard texts, no tables as a whole and no content from sources with ShareAlike or copyleft obligations** were adopted.
- The compilation was created by a separate AI team on behalf of the product owner and is provided under **CC0 1.0**.
- The limits come from generally accessible expert knowledge about the standards mentioned. **They were not individually checked against the standards or manufacturers' data sheets**, because the sources could not be accessed from the working environment. That is why there is only one source in the catalog (`werkstoffkompass-demo`), which refers to this document.
- For values that depend on the product form (e.g. sulfur in stainless steels), the information applies to long products (EN 10088-3). For titanium-stabilized grades (1.4541, 1.4571), only the upper limit is given; the lower limit depends on the carbon content.
- Equivalent designations are **approximations** for orientation, not statements of equivalence.

## Demo data without guarantee

The catalog serves to demonstrate the app (release 1). It replaces neither a standard nor a material test certificate. This is displayed in the app for each material (US-003 AK-7).

## Open check by the product owner

- [x] Subject-matter spot check of the limits – checked and confirmed by the PO (2026-12-09)
- [x] Check equivalent designations – checked and confirmed by the PO (2026-12-09)
- [x] Approval that the catalog is shipped in release 1 – approved by the PO (2026-12-09)
