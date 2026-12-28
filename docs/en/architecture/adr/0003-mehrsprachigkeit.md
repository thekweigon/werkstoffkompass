# ADR-0003: Multilingual support – data-driven text catalogs, our own i18n module, one formatting module

> English version of [`docs/architecture/adr/0003-mehrsprachigkeit.md`](../../../architecture/adr/0003-mehrsprachigkeit.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** US-004 (all AKs), US-001…US-003 (texts), NFR-09, NFR-11, quality goals 2 and 3

## Context
German is the source, release 1 additionally delivers French; further languages should be possible through additional files alone (NFR-11). Numbers follow the app language (US-004 AK-4), `html lang` changes with it (AK-5). Group and element names are translated, standardized designations are not (AK-3).

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| A: i18next + react-i18next | mature, plural, namespaces | two runtime dependencies (~15 KB gz), more configuration than needed |
| **B: small module of our own (~150 lines) on JSON catalogs + `Intl`** | no dependency, full control, plural via `Intl.PluralRules`, tailored exactly to the check script | own code must be tested |
| C: texts in the code, extract later | fastest today | most expensive later change; contradicts US-004 AK-6 |

## Decision
Option B.

**Files and structure**
- `src/i18n/locales/<lang>/meta.json`: `{ "code": "fr", "nativeName": "Français", "status": "beta", "source": false }` – the **language registry** is built from these files (delivery status `released`/`beta`); `de` has `source: true`.
- `src/i18n/locales/<lang>/<namespace>.json`: nested keys, placeholders `{name}`, plural via suffixes `_one`/`_other` (CLDR categories). Namespaces per building block, so that parallel tasks write to different files: `common`, `overview`, `search`, `detail`, `language`, `catalog` (groups `group.<id>`, elements `element.<symbol>`).
- `src/i18n/locks/<lang>/<namespace>.lock.json`: hash of the German source text at the time of translation (**generated**, regenerate with `node scripts/check.d/lib/i18n-check.mjs --update-lock <lang>`). This is how the check chain detects outdated translations.
- Loading: `import.meta.glob('./locales/*/*.json', { eager: true })` – a new language is thus in the registry without a code change (NFR-11).

**Interfaces** (`src/i18n/`)
```ts
type Translate = (key: string, params?: Record<string, string | number>) => string;
function buildRegistry(modules: Record<string, unknown>): LanguageRegistry;   // pure, testable with a dummy language
function resolveInitialLanguage(stored: string | null, deviceLanguages: readonly string[], registry): LanguageCode; // AK-1, AK-9
<I18nProvider>, useI18n(): { lang, setLanguage, t, languages }                 // sets document.documentElement.lang (AK-5)
// format.ts – the only formatting module (guard G3):
formatNumber(value: number, lang): string; formatCount(n, lang): string;
formatContent(entry: CompositionEntry, lang, t): string;  // "0,07 – 0,12", "≤ 0,07", "≥ 10,5", "18", "Rest" (balance)
```
- Language selection: first the stored value (if in the registry), otherwise prefix `fr` of the device language → `fr`, otherwise `de`. Stored via `src/platform/preferences.ts`; storage errors are swallowed (AK-8).
- Numbers: `Intl.NumberFormat(lang, { maximumFractionDigits: 3 })`, language from the app, not from the device (AK-4).
- If a key is missing at runtime, `t` shows the German text (fallback); in tests, an error is thrown instead.

**Check** `scripts/check.d/25-i18n.sh` (pure Node, with its own self-test): missing/empty/surplus keys per language and namespace, matching placeholders, plural `_other`, outdated translations (lock), groups and elements of the catalog in the namespace `catalog`. Error messages name the file and key (US-004 AK-6). Guards G8/G9 prevent texts directly in the JSX.

## Consequences
- Every task with a user interface writes its texts into **its** namespace in DE and FR and regenerates the FR lock.
- French is internally considered `beta` until a human has checked the texts from a subject-matter point of view (no visible notice, PO decision).
- Later languages with right-to-left script would additionally need `dir`; Tailwind classes for this are used in logical form (`ps-`, `me-`) instead of `pl-`/`mr-`.

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)
**Fallback for catalog texts (US-016, PO decision: selected language → German → identifier or symbol).** For group and element names there is a separate function instead of `t`, because it must return text **and** language:
```ts
// src/i18n/catalogText.ts
export type CatalogTextKind = 'group' | 'element';
export interface CatalogText { text: string; lang?: string } // lang only when it differs from the app language
export function catalogText(registry: LanguageRegistry, lang: string, kind: CatalogTextKind, id: string): CatalogText;
export function useCatalogText(): (kind: CatalogTextKind, id: string) => CatalogText; // hook for views
```
Views set `lang={ct.lang}` on the surrounding element (WCAG 3.1.2, US-016 AK-6); with the identifier/symbol as the last fallback, `lang` stays empty (proper name). In `<option>`, `lang` is set as well. `t` never outputs the key for catalog keys anymore, because views get catalog texts exclusively via `catalogText` (guard G14: no `t('catalog:` outside `src/i18n/`). Missing catalog texts remain an error in stage 25 (US-016 AK-8).

**Date (US-007).** `format.ts` gets `formatDate(isoDate: string, lang: string): string` for `JJJJ-MM-TT` (YYYY-MM-DD) with `Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' })` (e.g. “9. Dezember 2026”, “9 décembre 2026”); invalid input → empty string, the status line then does not appear (US-007 AK-6).

**Page titles (US-014).** New namespace `title` (DE/FR), format “<Ansicht> – Werkstoffkompass” (<view> – Material Compass), detail “<Nummer> <Kurzname> – Werkstoffkompass” (<number> <short name> – Material Compass) (PO decision). The app name is stored as text in the catalog `title`, not in the code.

**New namespaces in release 2:** `title` (US-014), `offline` (US-007: status line), `updates` (US-008: notices and manual check), `equivalents` (US-009: section on equivalents); `search` is extended by US-010. Every task writes only its own namespace; the locks are regenerated after each integration.

**Subject-matter review of French (US-012, US-013).**
- Review list: `node scripts/i18n-review.mjs list [--since-approval]` generates `docs/review/fr-pruefliste-<stand>.md` (`stand` (version) = first 12 hex characters of a SHA-256 over all rows of namespace, key, German, French in a fixed order). The library `scripts/check.d/lib/i18n-review.mjs` uses loading and flattening from `i18n-check.mjs`; the self-test `i18n-review.test.mjs` runs in stage 25. An existing file is never overwritten (abort with a notice).
- Approval note: `docs/review/fr-freigabe.md` with header data `datum`, `stand`, `ergebnis: freigegeben`, `rolle`, `liste: fr-pruefliste-<stand>.md`. The list serves as a snapshot of the reviewed texts; “since last approval” compares the current texts with its rows.
- Stage 25: status `released` in `fr/meta.json` requires a note whose `stand` matches the current version; otherwise an error with a list of the new or changed keys (US-013 AK-2, AK-6). Status `beta` produces only a warning, as before.
