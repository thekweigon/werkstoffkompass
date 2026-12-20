# Hosting auf Cloudflare Pages einrichten

Für Klaus (Product Owner). Dauer: ca. 15 Minuten, einmalig. Grundlage: ADR-0008. Cloudflare baut die App selbst aus dem GitHub-Repository und veröffentlicht sie unter `https://<projekt>.pages.dev`. Kosten: keine.

Hinweis: Cloudflare ändert Menünamen und Anordnung gelegentlich. Die Namen unten stammen aus ADR-0008 und wurden nicht an deinem Konto geprüft. Weichen sie ab, suche den sinngemäß gleichen Punkt.

**Live-Stand Release 0.1.0:** Das Projekt heißt `werkstoffkompass` und ist ein **Pages**-Projekt (kein Worker).
- Produktion: https://<projekt>.pages.dev
- Branch-Vorschau: `https://<branch>.<projekt>.pages.dev` (genaue Adresse je Branch im Dashboard unter Deployments ablesen)

## 1. Konto anlegen
1. Öffne https://dash.cloudflare.com/sign-up.
2. Registriere dich mit E-Mail und Passwort und bestätige die E-Mail.
3. Eine eigene Domain brauchst du nicht; bei Fragen danach überspringen.

## 2. Pages-Projekt mit Git verbinden
1. Im Dashboard: Workers & Pages.
2. Neues Projekt anlegen, Pages wählen und die Variante „mit Git verbinden“ („Connect to Git“).
   **Achtung:** Der Standard-Assistent („Create application“) legt ein **Worker**-Projekt an und schlägt als Deploy-Befehl `npx wrangler deploy` vor. Das ist der falsche Typ. Wähle stattdessen den Reiter „Pages“ bzw. „Import an existing Git repository“. Ein Worker-Projekt kann nicht in ein Pages-Projekt umgewandelt werden; lösche es und lege ein Pages-Projekt neu an.
3. GitHub wählen und mit deinem GitHub-Konto anmelden.
4. Beim Zugriff **nur ausgewählte Repositories** wählen und ausschließlich `thekweigon/werkstoffkompass` freigeben, nicht „alle Repositories“.
5. Das Repository `werkstoffkompass` auswählen und fortfahren.

## 3. Einstellungen
| Einstellung | Wert |
|---|---|
| Projektname | frei wählbar; bestimmt die Adresse `<projekt>.pages.dev` (öffentlich sichtbar) |
| Produktionsbranch | `main` |
| Framework-Preset | `None` |
| Build-Befehl | `npm run build` |
| Ausgabeordner | `dist` |
| Stammverzeichnis | leer lassen |
| Umgebungsvariable | `NODE_VERSION` = `22`, für **Produktion und Vorschau** |
| Weitere Variablen/Secrets | keine; `VITE_CATALOG_URL` **nicht** setzen |

Kann die Variable erst nach dem Anlegen gesetzt werden: Projekt › Einstellungen › Variablen und Secrets, dort für „Production“ und „Preview“ eintragen.

Vorschau-Deployments: Alle Branches außer `main` sollen eine Vorschau bekommen (Einstellung „alle Nicht-Produktionsbranches“). Prüfe das in den Projekteinstellungen unter Builds bzw. Branch-Steuerung.

Dann „Speichern und Bereitstellen“ („Save and Deploy“). Der erste Build dauert wenige Minuten.

## 4. Prüfung nach dem ersten Deployment
1. Öffne `https://<projekt>.pages.dev` auf dem iPhone in Safari.
2. Die App lädt und zeigt die Liste.
3. Der Katalog hat 41 Einträge (bis ganz nach unten scrollen).
4. Lege die App auf den Home-Bildschirm (siehe [Bedienungsanleitung](bedienung.md), Abschnitt 1) und starte sie von dort.
5. Gehe dann den [Handtest](handtest-iphone.md) durch.

Schlägt der Build fehl: Unter Deployments das Build-Protokoll öffnen und die Meldung an den Supervisor weitergeben. Häufige Ursachen: `NODE_VERSION` fehlt, Build-Befehl oder Ausgabeordner falsch geschrieben.

## 5. Vorschau-Adresse eines Pull Requests finden
- Auf der GitHub-Seite des Pull Requests kann Cloudflare einen Kommentar mit der Vorschau-Adresse `https://<hash>.<projekt>.pages.dev` hinterlassen. Das hängt von der GitHub-Verbindung ab; ich konnte es nicht prüfen.
- Sicher: Cloudflare › Workers & Pages › dein Projekt › Deployments. Dort stehen die Vorschau-Deployments mit Branchnamen; die Adresse steht am Eintrag.

Trage diese Adresse im Handtest unter „Adresse der Test-Installation“ ein.

## 6. Wichtig: Alles ist öffentlich
Produktions- und Vorschau-Adressen sind für jeden erreichbar, der die Adresse kennt. Es gibt keine Anmeldung. Das Repository bleibt privat. Die App enthält keine personenbezogenen Daten und keine Secrets (ADR-0008). Gib Adressen trotzdem nur an Personen weiter, die sie brauchen.

Hinweis: Mit dem Zugangsschutz (ADR-0012) gilt das nicht mehr; siehe „Abgelaufene Sitzung“ weiter unten.

## 7. Rollback (zurück zu einer früheren Version)
1. Cloudflare › Workers & Pages › dein Projekt › Deployments.
2. Ein früheres, funktionierendes Produktions-Deployment wählen.
3. Im Menü des Eintrags „Rollback“ wählen und bestätigen.
4. Adresse neu laden und prüfen.

Dauerhaft korrigieren: einen Revert-Pull-Request auf `main` anlegen lassen, sonst überschreibt der nächste Merge das Rollback.

## Wann geht ein Release live?
Sobald der Release-Pull-Request nach `main` gemergt ist (Freigabe 2), baut Cloudflare automatisch neu. Die Prüfkette in GitHub Actions deployt nicht und braucht kein Cloudflare-Secret.

## Abgelaufene Sitzung: Verhalten der App (US-020)
Hinter dem Zugangsschutz (ADR-0012) gilt eine Anmeldung höchstens bis zum Ende der eingestellten Sitzungsdauer (1 Monat) oder bis du sie im Dashboard widerrufst (Zero Trust › Benutzer › Sitzungen widerrufen). Die App reagiert so:
- Sie startet weiter aus dem gespeicherten Stand und prüft im Hintergrund auf Neues. Antwortet der Zugangsschutz darauf mit einer Weiterleitung, 401/403 oder einer Anmeldeseite, zeigt sie „Anmeldung nötig – gespeicherter Stand“ mit „Anmelden“ statt „Offline“. Der gespeicherte Katalog bleibt unverändert und nutzbar.
- „Anmelden“ führt zur Anmeldeseite des Zugangsschutzes und danach zurück in die App. Neue Katalogstände und App-Versionen kommen erst danach an.
- Ohne gespeicherten Stand (erster Start) erscheint „Anmeldung nötig“ statt „Keine Verbindung“.
- Ohne Netz bleibt es bei „Offline“; die App wird dabei nicht verlassen.

Wichtig, wenn du Sitzungen widerrufst (z. B. für einen Test, H8 im Handtest):
- Widerrufe Sitzungen **nicht vor Montag, 2026-12-21, 13:00** (Sperre, Entscheidung PO).
- Öffne Vorschau-Geräte mit der bisherigen Vorschau-Version (ohne US-020) vorher einmal mit gültiger Sitzung, bis die neue Version übernommen ist. Sonst kommen sie mit abgelaufener Sitzung nicht von selbst heraus; Abhilfe: Homescreen-App löschen und neu hinzufügen.
- Die Produktion (0.1.0, ohne Service Worker) ist davon nicht betroffen: Dort führt eine abgelaufene Sitzung beim nächsten Laden direkt zur Anmeldeseite.
