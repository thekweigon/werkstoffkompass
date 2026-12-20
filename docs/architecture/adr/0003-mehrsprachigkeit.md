# ADR-0003: Mehrsprachigkeit – datengetriebene Textkataloge, eigenes i18n-Modul, ein Formatmodul

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** US-004 (alle AK), US-001…US-003 (Texte), NFR-09, NFR-11, Qualitätsziele 2 und 3

## Kontext
Deutsch ist Quelle, Release 1 liefert zusätzlich Französisch; weitere Sprachen sollen allein durch zusätzliche Dateien möglich sein (NFR-11). Zahlen folgen der App-Sprache (US-004 AK-4), `html lang` wechselt mit (AK-5). Gruppen- und Elementnamen sind übersetzt, genormte Bezeichnungen nicht (AK-3).

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| A: i18next + react-i18next | ausgereift, Plural, Namensräume | zwei Laufzeitabhängigkeiten (~15 KB gz), mehr Konfiguration als nötig |
| **B: eigenes kleines Modul (~150 Zeilen) auf JSON-Katalogen + `Intl`** | keine Abhängigkeit, volle Kontrolle, Plural über `Intl.PluralRules`, genau auf Prüfskript abgestimmt | eigener Code muss getestet werden |
| C: Texte im Code, später auslagern | am schnellsten heute | teuerste spätere Änderung; widerspricht US-004 AK-6 |

## Entscheidung
Option B.

**Dateien und Struktur**
- `src/i18n/locales/<lang>/meta.json`: `{ "code": "fr", "nativeName": "Français", "status": "beta", "source": false }` – das **Sprachregister** entsteht aus diesen Dateien (Lieferstand `released`/`beta`); `de` hat `source: true`.
- `src/i18n/locales/<lang>/<namespace>.json`: verschachtelte Schlüssel, Platzhalter `{name}`, Plural über Suffixe `_one`/`_other` (CLDR-Kategorien). Namensräume je Baustein, damit parallele Aufgaben verschiedene Dateien schreiben: `common`, `overview`, `search`, `detail`, `language`, `catalog` (Gruppen `group.<id>`, Elemente `element.<symbol>`).
- `src/i18n/locks/<lang>/<namespace>.lock.json`: Hash des deutschen Quelltexts zum Zeitpunkt der Übersetzung (**generiert**, neu erzeugen mit `node scripts/check.d/lib/i18n-check.mjs --update-lock <lang>`). So erkennt die Prüfkette veraltete Übersetzungen.
- Laden: `import.meta.glob('./locales/*/*.json', { eager: true })` – eine neue Sprache ist damit ohne Codeänderung im Register (NFR-11).

**Schnittstellen** (`src/i18n/`)
```ts
type Translate = (key: string, params?: Record<string, string | number>) => string;
function buildRegistry(modules: Record<string, unknown>): LanguageRegistry;   // pure, testbar mit Dummy-Sprache
function resolveInitialLanguage(stored: string | null, deviceLanguages: readonly string[], registry): LanguageCode; // AK-1, AK-9
<I18nProvider>, useI18n(): { lang, setLanguage, t, languages }                 // setzt document.documentElement.lang (AK-5)
// format.ts – einziges Formatmodul (Guard G3):
formatNumber(value: number, lang): string; formatCount(n, lang): string;
formatContent(entry: CompositionEntry, lang, t): string;  // "0,07 – 0,12", "≤ 0,07", "≥ 10,5", "18", "Rest"
```
- Sprachwahl: zuerst gespeicherter Wert (wenn im Register), sonst Präfix `fr` der Gerätesprache → `fr`, sonst `de`. Speichern über `src/platform/preferences.ts`; Speicherfehler werden geschluckt (AK-8).
- Zahlen: `Intl.NumberFormat(lang, { maximumFractionDigits: 3 })`, Sprache aus der App, nicht aus dem Gerät (AK-4).
- Fehlt zur Laufzeit ein Schlüssel, zeigt `t` den deutschen Text (Rückfall), im Test wird stattdessen ein Fehler geworfen.

**Prüfung** `scripts/check.d/25-i18n.sh` (reines Node, eigener Selbsttest): fehlende/leere/überzählige Schlüssel je Sprache und Namensraum, Platzhalter-Gleichheit, Plural `_other`, veraltete Übersetzungen (Lock), Gruppen und Elemente des Katalogs im Namensraum `catalog`. Fehlermeldungen nennen Datei und Schlüssel (US-004 AK-6). Guards G8/G9 verhindern Texte direkt im JSX.

## Konsequenzen
- Jede Aufgabe mit Oberfläche schreibt ihre Texte in **ihren** Namensraum in DE und FR und erzeugt den FR-Lock neu.
- Französisch gilt intern als `beta`, bis ein Mensch die Texte fachlich geprüft hat (kein sichtbarer Hinweis, Entscheidung PO).
- Spätere Sprachen mit Schrift von rechts nach links bräuchten zusätzlich `dir`; Tailwind-Klassen dafür werden logisch (`ps-`, `me-`) statt `pl-`/`mr-` verwendet.

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)
**Rückfall bei Katalogtexten (US-016, Entscheidung PO: gewählte Sprache → Deutsch → Kennung bzw. Symbol).** Für Gruppen- und Elementnamen gibt es eine eigene Funktion statt `t`, weil sie Text **und** Sprache liefern muss:
```ts
// src/i18n/catalogText.ts
export type CatalogTextKind = 'group' | 'element';
export interface CatalogText { text: string; lang?: string } // lang only when it differs from the app language
export function catalogText(registry: LanguageRegistry, lang: string, kind: CatalogTextKind, id: string): CatalogText;
export function useCatalogText(): (kind: CatalogTextKind, id: string) => CatalogText; // hook for views
```
Ansichten setzen `lang={ct.lang}` am umgebenden Element (WCAG 3.1.2, US-016 AK-6); bei Kennung/Symbol als letztem Rückfall bleibt `lang` leer (Eigenname). In `<option>` wird `lang` ebenfalls gesetzt. `t` gibt für Katalogschlüssel nie mehr den Schlüssel aus, weil Ansichten Katalogtexte ausschließlich über `catalogText` holen (Guard G14: kein `t('catalog:` außerhalb von `src/i18n/`). Fehlende Katalogtexte bleiben ein Fehler in Stufe 25 (US-016 AK-8).

**Datum (US-007).** `format.ts` erhält `formatDate(isoDate: string, lang: string): string` für `JJJJ-MM-TT` mit `Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' })` (z. B. „9. Dezember 2026“, „9 décembre 2026“); ungültige Eingabe → leere Zeichenkette, die Statuszeile erscheint dann nicht (US-007 AK-6).

**Seitentitel (US-014).** Neuer Namensraum `title` (DE/FR), Format „<Ansicht> – Werkstoffkompass“, Detail „<Nummer> <Kurzname> – Werkstoffkompass“ (Entscheidung PO). Der App-Name steht als Text im Katalog `title`, nicht im Code.

**Neue Namensräume Release 2:** `title` (US-014), `offline` (US-007: Statuszeile), `updates` (US-008: Hinweise und manuelle Prüfung), `equivalents` (US-009: Abschnitt Entsprechungen); `search` wird von US-010 erweitert. Jede Aufgabe schreibt nur ihren Namensraum; die Locks werden nach jeder Integration neu erzeugt.

**Fachliche Prüfung Französisch (US-012, US-013).**
- Prüfliste: `node scripts/i18n-review.mjs list [--since-approval]` erzeugt `docs/review/fr-pruefliste-<stand>.md` (Stand = erste 12 Hexzeichen eines SHA-256 über alle Zeilen Namensraum, Schlüssel, Deutsch, Französisch in fester Reihenfolge). Bibliothek `scripts/check.d/lib/i18n-review.mjs` nutzt Laden und Abflachen aus `i18n-check.mjs`; Selbsttest `i18n-review.test.mjs` läuft in Stufe 25. Bestehende Datei wird nie überschrieben (Abbruch mit Hinweis).
- Freigabe-Vermerk: `docs/review/fr-freigabe.md` mit Kopfdaten `datum`, `stand`, `ergebnis: freigegeben`, `rolle`, `liste: fr-pruefliste-<stand>.md`. Die Liste dient als Momentaufnahme der geprüften Texte; „seit letzter Freigabe“ vergleicht die aktuellen Texte mit ihren Zeilen.
- Stufe 25: Status `released` in `fr/meta.json` verlangt einen Vermerk, dessen `stand` dem aktuellen Stand entspricht; sonst Fehler mit Liste der neuen oder geänderten Schlüssel (US-013 AK-2, AK-6). Status `beta` erzeugt wie bisher nur eine Warnung.
