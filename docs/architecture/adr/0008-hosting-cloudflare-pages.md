# ADR-0008: Hosting auf Cloudflare Pages

- **Status:** angenommen (Entscheidung PO, 2026-12-09) · Auslieferungsweg: abgelöst durch [ADR-0010](0010-auslieferung-per-github-actions.md) (angenommen, Freigabe 1 PO, 2026-12-10) · Zugang: „öffentlich erreichbar“ ersetzt durch [ADR-0012](0012-zugangsschutz-cloudflare-access.md) (angenommen 2026-12-15)
- **Datum:** 2026-12-09
- **Bezug:** NFR-05, NFR-08, ADR-0001 (statische Web-App), ADR-0004 (Hash-Routing), ADR-0006 (Prüfkette), Qualitätsziel 3 (Sicherheit)

## Kontext
Die App ist eine rein statische Web-App (`dist/` aus `vite build`, ADR-0001) und braucht HTTPS, damit sie auf dem iPhone als Homescreen-App funktioniert. Das Repository ist privat und bleibt privat. Die App soll **öffentlich** erreichbar sein, ohne Kosten, ohne eigene Domain. Durch Hash-Routing (ADR-0004) ist keine Server-Rückfallregel nötig.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Cloudflare Pages** (`*.pages.dev`) | kostenlos; baut direkt aus dem privaten GitHub-Repository; Vorschau-Adresse je Pull Request; eigene HTTP-Header per `_headers` (CSP, Cache); Rollback per Klick; weltweites CDN | weiteres Konto (Cloudflare); Vorschau-Adressen sind ebenfalls öffentlich |
| B: Netlify | ähnlich wie A (`_headers`, Vorschauen) | Freikontingent an Build-Minuten/Bandbreite knapper; sonst gleichwertig |
| C: GitHub Pages | kein weiteres Konto | bei privatem Repository kostenpflichtig (Pro/Team); keine eigenen HTTP-Header (CSP nur per Meta, kein `frame-ancestors`); keine Vorschau je PR |
| D: Eigener Server | volle Kontrolle | Betrieb, Updates, TLS-Zertifikate, Kosten – unverhältnismäßig für eine statische App |

## Entscheidung
Option A, Entscheidung des PO am 2026-12-09. Cloudflare baut selbst aus dem Repository (Git-Integration); die GitHub-Actions-CI bleibt das Qualitäts-Gate und deployt nicht. Kein Secret im Repository oder in CI nötig.

**Einstellungen im Cloudflare-Projekt** (Workers & Pages → Pages → mit Git verbinden):

| Einstellung | Wert |
|---|---|
| Framework-Preset | `None` (Werte explizit setzen) |
| Build-Befehl | `npm run build` |
| Ausgabeordner | `dist` |
| Stammverzeichnis | leer (Repository-Wurzel) |
| Produktionsbranch | `main` (Release-PR wird nach Freigabe 2 nach `main` gemergt) |
| Vorschau-Deployments | alle Nicht-Produktionsbranches (Vorschau-Adresse je PR) |
| Node-Version | über `.nvmrc` (`22`); zusätzlich Umgebungsvariable `NODE_VERSION=22` in Produktion und Vorschau |
| Weitere Umgebungsvariablen | keine (`VITE_CATALOG_URL` bleibt leer → `./data/catalog.json`) |

Abhängigkeiten installiert Cloudflare selbst aus `package-lock.json`.

## Konsequenzen
- **Zugang: ergänzt durch ADR-0012** (Zugangsschutz, dauerhaft; die folgende Aussage „öffentlich“ gilt nicht mehr). **Öffentlich erreichbar** unter `https://<projekt>.pages.dev`; auch die Vorschau-Adressen (`https://<hash>.<projekt>.pages.dev`) sind öffentlich. Es gibt keine personenbezogenen Daten und keine Secrets; das ist vertretbar.
- **Security-Header** in `public/_headers` (von Vite nach `dist/` kopiert): CSP als HTTP-Header (Meta-CSP aus `vite.config.ts` plus `object-src 'none'`, `form-action 'self'`, `frame-ancestors 'none'`, das nur als Header wirkt), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, restriktive `Permissions-Policy`. Stufe 40 prüft, dass `dist/_headers` existiert und der CSP-Header mit der Meta-CSP beginnt (kein Auseinanderlaufen). HSTS ist für `*.pages.dev` durch die HSTS-Preload-Liste der Domain `.dev` bereits gegeben.
- **Cache:** `assets/*` (gehasht) ein Jahr `immutable`; `/`, `index.html`, `manifest.webmanifest` und `data/*` `no-cache` – neue Releases und Katalogänderungen kommen beim nächsten Öffnen an; Icons einen Tag.
- **Spätere Gerätefunktionen** (ADR-0005, z. B. Kamera) oder ein Katalog auf fremdem Ursprung (`VITE_CATALOG_URL`, ADR-0002) erfordern eine Anpassung von `Permissions-Policy` bzw. `connect-src` in `public/_headers` und der Meta-CSP.
- **Node-Version:** `.nvmrc` (`22`) gilt für Cloudflare und CI (`actions/setup-node` mit `node-version-file`), passend zur lokalen Node 22.
- **Rollback:** im Cloudflare-Dashboard unter Deployments ein früheres Produktions-Deployment „Rollback“ auswählen; alternativ Revert-PR auf `main`.
- Wechsel des Hosters bleibt billig: `dist/` ist hosting-neutral (relative Pfade, Hash-Routing); nur `public/_headers` ist Cloudflare-/Netlify-spezifisch.

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)
- `public/_headers` erhält den Block `/sw.js` mit `Cache-Control: no-cache`; die CSP (Meta in `vite.config.ts` und Header) erhält ausdrücklich `worker-src 'self'` (ADR-0009, US-005 AK-7). Stufe 40 prüft beides, sobald `dist/sw.js` existiert.
- Cloudflare leitet `/index.html` auf `/` um; der Service Worker hält deshalb `./` statt `./index.html` vor.
- Jede Vorschau-Adresse ist ein eigener Ursprung mit eigenem Service Worker und eigenem Speicher; Handtests auf einer Vorschau beeinflussen die Produktion nicht. Für Offline-Handtests muss die Vorschau einmal mit Netz geöffnet werden.
- CI (`.github/workflows/`) verweist ab US-017 auf Actions nur per vollständigem Commit-SHA mit Versionskommentar (Lieferkette, Qualitätsziel 3); Aktualisierung manuell je Release (siehe ADR-0006, Ergänzung Release 2).
