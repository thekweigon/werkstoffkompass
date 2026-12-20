# ADR-0007: Gestaltung – iOS-Stil, Design-Variablen, Dunkelmodus nach Systemeinstellung

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** Vision „Gestaltung“, NFR-03, NFR-07, NFR-08, US-001…US-004, Qualitätsziel 2

## Kontext
Der PO gibt keine Marke vor; die App soll wie eine iOS-App wirken (Systemschrift, iOS-Listen und -Navigation), dem Hell-/Dunkelmodus des Systems folgen (Dunkelmodus Pflicht) und Farben/Schriften zentral als Design-Variablen führen. Kontrast ≥ 4,5:1 (NFR-03) muss in **beiden** Modi gelten. Werkstatt und Handschuhe: große Tippziele, hoher Kontrast.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Semantische CSS-Variablen + Tailwind-v4-`@theme`, Umschaltung per `prefers-color-scheme`** | eine Quelle für Farben/Schrift; Dunkelmodus ohne JS und ohne Flackern; Klassen wie `bg-surface`, `text-label` bleiben in beiden Modi gleich | eigene Tokenliste pflegen |
| B: Tailwind-`dark:`-Varianten je Komponente | Standardweg | Farbwerte verstreut, jede Komponente doppelt; Kontrast schwer zentral zu sichern |
| C: UI-Bibliothek im iOS-Stil (z. B. Framework7, Konsta UI) | fertige iOS-Optik | zusätzliche Laufzeitabhängigkeit, Bundle, weniger Kontrolle über a11y |

## Entscheidung
Option A.
- **Eine Datei** `src/styles/theme.css`: semantische Tokens als CSS-Variablen für hell (`:root`) und dunkel (`@media (prefers-color-scheme: dark)`), angelehnt an iOS-Systemfarben, Kontrast in beiden Modi ≥ 4,5:1 (Text) bzw. ≥ 3:1 (Bedienelement-Ränder, Fokus). Mindest-Tokens: `--color-bg`, `--color-surface` (gruppierte Liste), `--color-label`, `--color-label-secondary`, `--color-separator`, `--color-accent` (Links/Schaltflächen), `--color-accent-contrast`, `--color-danger`, `--color-focus`, `--font-sans` (`-apple-system, system-ui, …`), Schriftgrößen-Stufen (Body 17 px wie iOS).
- Tailwind v4 `@theme` bildet die Tokens auf Klassen ab (`bg-surface`, `text-label`, `font-sans` …); Standard-Palette wird nicht verwendet.
- `index.html`: `<meta name="color-scheme" content="light dark">`, `theme-color` je Modus per `media`-Attribut.
- **iOS-Muster:** Kopfzeile mit großem Titel und Zurück-Schaltfläche links (Chevron + Text), gruppierte Listen mit Trennlinien und Chevron, Suchfeld im iOS-Stil, native `select`. Mindesthöhe aller Tippziele 44 px, Body-Text skaliert mit (rem), Safe-Area-Ränder.
- **Guard G10** (Stufe 15): keine Farbwerte (`#hex`, `rgb()`, `oklch()` …), keine Tailwind-Standardpalette (`bg-gray-…`) und keine Schriftangaben außerhalb von `theme.css`.
- **Prüfung:** axe- und Kontrastprüfung jeder Ansicht in beiden Modi (`page.emulateMedia({ colorScheme })`); Komponenten nutzen nur semantische Klassen.
- **App-Symbol und Homescreen-Name:** Vorschlag des Teams (Frage an den PO): Name „Werkstoffkompass“, Kurzname `Werkstoffe` (iOS kürzt Homescreen-Namen ab etwa 12 Zeichen); Symbol: stilisierte Kompassnadel auf einer Element-Kachel, Akzentfarbe auf ruhigem Hintergrund, ohne Text, als SVG-Quelle mit PNG 180/192/512 px.

## Konsequenzen
- Farb- oder Schriftwechsel betreffen nur `theme.css`; eine spätere Marke ist eine Tokenänderung.
- Ein manueller Hell/Dunkel-Schalter wäre später eine zusätzliche Klasse am `html`-Element mit denselben Tokens (nicht in Release 1).
