# Liefervertrag Demokatalog (Schema v1)

Dieser Vertrag richtet sich an das Team, das die Demodaten für den Werkstoffkompass liefert. Er beschreibt Ablage, Felder, Regeln und Selbstprüfung. Maßgeblich ist das Schema `schemas/catalog/v1/catalog.schema.json` (Entscheidung: ADR-0002); bei Widerspruch gilt das Schema.

## Zweck
Die App zeigt eine Werkstoffübersicht (Stähle, nichtrostende Stähle, Aluminiumlegierungen) mit Metadaten und Legierungselementen je Werkstoff. Die Datei ist zugleich der Vertrag für spätere Erweiterungen (größerer Katalog, Partner-Anwendungen). Sie ist **sprachneutral**: keine übersetzten Texte.

## Ablage und Lieferung
- Datei: `public/data/catalog.json` (UTF-8, JSON, 2 Leerzeichen Einrückung).
- Lieferung per Pull Request. Zu liefern sind nur diese Datei und (empfohlen) `docs/data/katalog-quellen.md` mit Quellenliste, Abrufdatum und Hinweis „Demodaten ohne Gewähr“.
- Nicht anfassen: `schemas/`, `src/`, Übersetzungsdateien. Braucht ihr ein Element, das unten nicht übersetzt ist, meldet es (siehe „Elementnamen und Gruppennamen“).

## Umfang
- Insgesamt ca. 40–50 Werkstoffe (Prüfung warnt außerhalb 30–60).
- Je Gruppe mindestens 10 Werkstoffe.
- Mindestens 3 Werkstoffe **ohne** Vergleichsbezeichnungen (`designations` weglassen, nicht leer lassen), wo öffentlich nichts belegt ist.

## Aufbau
```text
catalog
├─ schemaVersion   "1.0.0"  (Muster ^1\.\d+\.\d+$)
├─ catalogVersion  "JJJJ-MM-TT"  (Datum der Datenfassung)
├─ groups[]        { id, order }
├─ sources[]       { id, title, publisher, url, license, accessed }
└─ materials[]     { id, number, name, group, standard, designations?[], composition[], sourceId }
```
Keine weiteren Felder (`additionalProperties: false`), auch nicht auf Unterebenen.

### Gruppen (`groups`)
Genau diese drei, mit diesen IDs und Reihenfolgen (Entscheidung PO):

| `id` | `order` |
|---|---|
| `steel` | 1 |
| `stainless-steel` | 2 |
| `aluminium` | 3 |

### Quellen (`sources`)
| Feld | Bedeutung |
|---|---|
| `id` | stabile Kennung, z. B. `src-hersteller-a` |
| `title` | Titel des Dokuments |
| `publisher` | Herausgeber/Hersteller/Verband |
| `url` | öffentlich erreichbare Adresse (gültiger URI) |
| `license` | Nutzungsgrundlage der übernommenen Daten, z. B. „öffentlich zugängliches Datenblatt; nur Faktenangaben übernommen“ |
| `accessed` | Abrufdatum `JJJJ-MM-TT` |

Regeln: Jeder Werkstoff verweist über `sourceId` auf **genau eine** Quelle mit Lizenzangabe (Pflicht). Jede Quelle soll von mindestens einem Werkstoff verwendet werden. Übernommen werden nur lizenzfreie bzw. öffentliche **Fakten** (Grenzwerte der Zusammensetzung), keine Tabellen oder Texte im Ganzen, keine Normtexte, keine Quellen mit ShareAlike-/Copyleft-Pflichten. Die Verantwortung für Lizenzfreiheit liegt beim liefernden Team.

### Werkstoffe (`materials[]`)
| Feld | Pflicht | Bedeutung und Regeln |
|---|---|---|
| `id` | ja | stabil, URL-tauglich, eindeutig, Muster `^[a-z0-9][a-z0-9.-]*$`. Stähle: Werkstoffnummer, z. B. `1.4301`; Aluminium: `en-aw-6082` |
| `number` | ja | Werkstoffnummer, eindeutig. **Bei Aluminium die EN-AW-Nummer**, z. B. `EN AW-6082` |
| `name` | ja | Kurzname, z. B. `X5CrNi18-10`, `EN AW-AlSi1MgMn` |
| `group` | ja | `steel`, `stainless-steel` oder `aluminium` |
| `standard` | ja | Norm, z. B. `EN 10088-2`, `EN 573-3` |
| `designations` | nein | Vergleichsbezeichnungen `{ system, value }`, z. B. `{ "system": "AISI", "value": "304" }`; nur wo öffentlich belegt, sonst Feld weglassen |
| `composition` | ja | mindestens 1 Eintrag; **die Reihenfolge ist die Anzeigereihenfolge** (so liefern, wie sie angezeigt werden soll). Einheitlich: Basiselement (`balance`) zuerst, danach übliche Reihenfolge der Norm (z. B. C, Si, Mn, P, S, … Cr, Ni, Mo) |
| `sourceId` | ja | Verweis auf `sources[].id` |

### Gehalt (`composition[]`)
Einheit: **Massen-%**, Zahlen 0 bis 100, Dezimalpunkt (JSON-Zahl, keine Texte). Je Element genau eine der drei Formen:

| Form | Beispiel | Anzeige |
|---|---|---|
| Bereich/Grenzwert `min` und/oder `max` (mindestens eines) | `{ "element": "Cr", "min": 17.5, "max": 19.5 }`, `{ "element": "C", "max": 0.07 }`, `{ "element": "Al", "min": 0.02 }` | „17,5 – 19,5“, „≤ 0,07“, „≥ 0,02“ |
| fester Wert `value` | `{ "element": "Mn", "value": 0.7 }` | „0,7“ |
| Rest `balance: true` | `{ "element": "Fe", "balance": true }` | „Rest“ |

Datenregeln (geprüft in Stufe 26, mit Regelkennung in der Fehlermeldung `<Datei>: <Pfad>: <Kennung>: <Detail>`). `element` ist ein Elementsymbol (Muster `^[A-Z][a-z]?$`, z. B. `Fe`, `Cr`). Es gibt zwei Arten von Regeln (ADR-0002, Änderung Release 2):

- **Integritätsregeln** prüft zusätzlich die App beim Laden (`parseCatalog`, US-015): Ein Katalog, der sie verletzt, wird nie angezeigt oder gespeichert. Sie sind inhaltlich unverändert, nur jetzt mit Kennung.
- **Lieferregeln** prüft nur Stufe 26 beim Datenteam; die App braucht sie zur Laufzeit nicht und akzeptiert einen solchen Katalog.

| Kennung | Art | Regel |
|---|---|---|
| `ref-group` | Integrität | `materials[].group` verweist auf eine vorhandene Gruppe |
| `ref-source` | Integrität | `materials[].sourceId` verweist auf eine vorhandene Quelle |
| `unique-material-id` | Integrität | `materials[].id` ist eindeutig |
| `unique-material-number` | Integrität | `materials[].number` ist eindeutig |
| `unique-element` | Integrität | Element je Werkstoff nur einmal |
| `min-le-max` | Integrität | `min` ≤ `max` |
| `single-balance` | Integrität | höchstens ein `balance` je Werkstoff |
| `unique-group-id` | Integrität | `groups[].id` ist eindeutig |
| `unique-group-order` | Integrität | `groups[].order` ist eindeutig |
| `unique-source-id` | Lieferung | `sources[].id` ist eindeutig |

Weitere Regeln folgen mit US-009 (Vergleichsbezeichnungen, siehe unten). Die App ignoriert unbekannte Felder und akzeptiert jede Nebenversion von `1.x`; eine andere Hauptversion wird abgelehnt. Schema und Regeln ändern sich dadurch nicht.

### Normsysteme der Vergleichsbezeichnungen (`designations[].system`)
Entscheidung PO (2026-12-09), Schema v1.0.0 bleibt unverändert. Zulässig sind genau diese Systeme, in genau dieser Schreibweise:

| `system` | Bedeutung |
|---|---|
| `AISI` | AISI/SAE-Bezeichnung (USA), z. B. `304` |
| `UNS` | Unified Numbering System, z. B. `S32205` |
| `AA` | Aluminum-Association-Bezeichnung, z. B. `6082` |

Regeln: Je Werkstoff höchstens ein Eintrag je Kombination aus `system` und `value`. Mehrere Bezeichnungen je Werkstoff und je System sind zulässig. Weitere Systeme sind eine Vertragsänderung und werden vorher mit dem PO abgestimmt. Heute kommt UNS nur einmal vor; das Datenteam darf **optional** weitere UNS-Einträge liefern, aber nur, wo öffentlich belegt (Faktenangaben, Quelle je Werkstoff, keine Tabellen im Ganzen). Vergleichsbezeichnungen sind Näherungen, keine Gleichwertigkeitsaussagen. Die Datenregeln werden in Stufe 26 geprüft: `designation-system` (System aus der Liste, Lieferregel; die App akzeptiert andere Systeme zur Laufzeit) und `unique-designation` (keine doppelte Kombination aus `system` und `value` je Werkstoff, Integritätsregel; die App lehnt den Katalog sonst ab). Für den Vergleich der Werte gilt dieselbe Normalisierung wie bei der Suche (Groß-/Kleinschreibung, Leerzeichen, Punkte und Bindestriche ignoriert): `304` und ` 304 ` sind dieselbe Bezeichnung, `304` und `304L` nicht.

## Elementnamen und Gruppennamen
Namen von Elementen und Gruppen gehören **nicht** in den Katalog, sondern in unsere Übersetzungsdateien `src/i18n/locales/{de,fr}/catalog.json` (Schlüssel `group.<id>`, `element.<symbol>`). Prüfstufe 25 schlägt fehl, wenn ein im Katalog vorkommendes Element dort fehlt. Bereits übersetzt (DE und FR) sind diese Symbole:

`Ag, Al, As, B, Be, Bi, C, Ca, Cd, Ce, Co, Cr, Cu, Fe, Ga, H, Hf, Li, Mg, Mn, Mo, N, Nb, Ni, O, P, Pb, S, Sb, Sc, Se, Si, Sn, Sr, Ta, Te, Ti, V, W, Zn, Zr`

Kommt ein anderes Symbol vor, bitte im Pull Request darauf hinweisen; wir ergänzen DE/FR.

## Beispiel (gültig)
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
Das Beispiel dient nur der Form; die Werte sind keine Lieferdaten, und die Quelle ist ein Platzhalter. Echte Quellen brauchen eine erreichbare `url`.

## Selbstprüfung
Im Repository (nach `npm ci`):

- Vollständige Prüfung (Schema und Datenregeln, wie in der Prüfkette): `scripts/check.sh 26`
- Nur Schema, einzeln: `npx ajv validate --spec=draft2020 -c ajv-formats -s schemas/catalog/v1/catalog.schema.json -d public/data/catalog.json` (setzt das Paket `ajv-cli` voraus, z. B. `npx -y ajv-cli@5 …`)
- Übersetzungen der Elemente: `scripts/check.sh 25`

Vor dem Pull Request bitte zusätzlich prüfen: jede `url` ist erreichbar (z. B. `curl -sI <url>`), jede Quelle hat eine Lizenzangabe, Umfang und Mindestzahlen aus „Umfang“ sind erfüllt.
