# ADR-0004: Routing auf statischem Hosting – Hash-Adressen, Zustand der Übersicht in der Adresse

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** US-001 AK-3, US-002, US-003 AK-4, AK-5, AK-8, AK-10, NFR-08, Qualitätsziel 2

## Kontext
Die Detailansicht braucht eine eigene, direkt aufrufbare Adresse (US-003 AK-5), auch in der frisch gestarteten Homescreen-App. Das Hosting ist noch offen (Frage an den PO) und ist statisch; viele statische Hoster (z. B. GitHub Pages) haben keine Rückfallregel „alle Pfade → index.html“. Zurück-Navigation soll Suche, Filter und Scrollposition erhalten (US-003 AK-4).

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Hash-Adressen** `#/material/1.4301` | funktioniert auf jedem statischen Hosting, unter jedem Unterpfad, in einer späteren Capacitor-Hülle und ohne Server-Konfiguration | Adressen mit `#`, für Suchmaschinen unerheblich (keine Anforderung) |
| B: History-API-Pfade `/material/1.4301` | schönere Adressen | braucht Server-Rückfallregel oder `404.html`-Trick; bei GitHub Pages HTTP-Status 404 für Deep Links; Unterpfad-Konfiguration |
| C: react-router (HashRouter) | bekannt, viele Funktionen | Laufzeitabhängigkeit (~20 KB gz) für zwei Routen |

## Entscheidung
Option A mit eigenem, kleinem Router in `src/app/router/` (keine Abhängigkeit):
- `parseRoute(hash: string): Route` und `formatRoute(route: Route): string` sind reine Funktionen.
  `Route = { name: 'overview', query: OverviewQuery } | { name: 'detail', id: string } | { name: 'notFound' }`.
  `OverviewQuery = { q?: string; group?: string; element?: string }`.
- Adressen: Übersicht `#/` bzw. `#/?q=1.43&group=stainless-steel&element=Ni`; Detail `#/material/<id>` (id aus dem Katalog, URL-kodiert).
- `useRoute()` abonniert `hashchange`; `navigate(route, { replace })` nutzt `history.pushState`/`replaceState` und ist die **einzige** Stelle für Navigation (Guard G7).
- Suche und Filter schreiben die Adresse mit `replace` (keine Verlaufseinträge je Tastendruck); das Öffnen eines Werkstoffs erzeugt einen Verlaufseintrag. Zurück-Geste und App-eigene Zurück-Schaltfläche (`history.back()`, ohne Vorgänger `navigate(overview)`) stellen damit Suche und Filter wieder her.
- Scrollposition der Übersicht wird beim Verlassen im Speicher (Modulzustand) gesichert und nach dem Rendern der Liste wiederhergestellt; der Katalog bleibt über Routenwechsel im App-Zustand geladen (kein erneutes Laden).
- Unbekannte Werkstoff-id → Ansicht „Werkstoff nicht gefunden“ (US-003 AK-8); unbekannter Pfad → Übersicht.

## Konsequenzen
- Deep Links funktionieren ohne Hosting-Konfiguration; Release 1 ist mit `vite preview` vollständig testbar.
- Wechsel auf Pfad-Adressen später möglich: nur `src/app/router/` ändert sich.
- Gefilterte Übersichten sind als Adresse teilbar (Nebeneffekt, keine Anforderung).

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)
- `OverviewQuery` erhält `system` (US-010): `OverviewQuery = { q?: string; group?: string; element?: string; system?: string }`, Adresse z. B. `#/?q=304&system=AISI`. Reihenfolge in `formatRoute`: `q`, `group`, `element`, `system`. Ein Wert, den der Katalog nicht anbietet, wird wie bei Gruppe und Element ignoriert (US-010 AK-5).
- Die Vergleichsroute (`compare`, US-011) ist zurückgestellt; der Router bleibt dafür offen.
- Seitentitel (US-014) entstehen zentral aus Route und Katalogzustand (`src/app/title/`), nicht in jeder Ansicht. `titleFor(route, state, t)` unterscheidet alle `Route['name']` erschöpfend (`switch` mit `never`-Prüfung); eine neue Route ohne Titel lässt Typcheck und Test scheitern (US-014 AK-8).
- Der Service Worker (ADR-0009) beantwortet jede Navigation mit der vorgehaltenen App-Shell; Hash und Query werten wie bisher erst `parseRoute` aus. Deep Links funktionieren dadurch auch offline.
