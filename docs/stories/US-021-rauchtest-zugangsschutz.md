---
id: US-021
titel: Rauchtest hinter Zugangsschutz
feature: F-05
prioritaet: soll
status: zurueckgestellt
nfr: [NFR-08]
---

# US-021: Rauchtest hinter Zugangsschutz

**Als** PO und Betreiber **möchte ich**, dass der Rauchtest nach einer Auslieferung auch die durch den Zugangsschutz (ADR-0012) geschützte Adresse prüfen kann, **damit** die Auslieferung weiter automatisch bestätigt wird, ohne die App ungeschützt zu lassen.

Bezug: ADR-0012 Abschnitt 5 (Service Token), US-018 (AK-5, AK-6 des Rauchtests), NFR-08 (Header und `sw.js` der Auslieferung).

## Akzeptanzkriterien
- **AK-1:** **Gegeben** beide Umgebungsvariablen für das Service Token sind gesetzt (Namen z. B. `SMOKE_ACCESS_CLIENT_ID`, `SMOKE_ACCESS_CLIENT_SECRET`), **wenn** `scripts/deploy/smoke.sh <adresse>` läuft, **dann** sendet jede Anfrage die Header `CF-Access-Client-Id` und `CF-Access-Client-Secret`, und die Prüfungen aus US-018 AK-5 gelten unverändert.
- **AK-2:** **Gegeben** die Variablen sind nicht gesetzt, **wenn** der Rauchtest läuft, **dann** verhält er sich wie vor dieser Story (keine zusätzlichen Header; US-018 AK-5 und AK-6 bleiben grün).
- **AK-3:** **Gegeben** die Zugangsdaten stehen nie im Repository, **wenn** die Prüfkette läuft, **dann** enthält `.env.example` nur Platzhalter für beide Variablen, und die Suche nach Secret-Mustern in eingecheckten Dateien bleibt grün.
- **AK-4:** **Gegeben** gesetzte Variablen, **wenn** der Rauchtest Meldungen oder Protokolle ausgibt (auch bei Fehlern), **dann** erscheint nie der Wert von `CF-Access-Client-Secret` oder der Client-ID.
- **AK-5:** **Gegeben** nur eine der beiden Variablen ist gesetzt, **wenn** der Rauchtest startet, **dann** bricht er mit Exit-Code ≠ 0 und einer Meldung ab, die die fehlende Variable nennt (nie einen Wert).
- **AK-6:** **Gegeben** die Adresse antwortet auf die Anfrage mit Token mit einer Weiterleitung auf die Anmeldeseite oder mit 401/403 (Token abgelaufen oder ohne Policy), **wenn** der Rauchtest läuft, **dann** endet er mit Exit-Code ≠ 0 und nennt, dass der Zugangsschutz die Anfrage abgelehnt hat.

Nachweis aller AK: Selbsttest unter `scripts/deploy/` gegen den lokalen Testserver (mit und ohne Token-Header, mit Weiterleitung, 401/403), Testnamen `US-021/AK-n`.

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-15): Der Rauchtest-Teil ist eine eigene Story (aus US-020 herausgelöst).
- Abhängigkeit: US-018 (Rauchtest `smoke.sh`).
- Sperre bis Montag 2026-12-21, 13:00 (Entscheidung PO 2026-12-15): keine Auslieferung an die Produktion, keine Änderung an Cloudflare. Das Service Token wird erst danach angelegt. Umsetzung und Selbsttest laufen vorher lokal; der erste Lauf gegen die echte Adresse folgt nach der Token-Anlage.
- Ablaufdatum des Tokens und seine Rotation gehören nach Anlage in `docs/manual/hosting-cloudflare.md` (ADR-0012 Abschnitt 5).
- Bis das Token existiert, prüft der PO die Adresse im angemeldeten Browser und vermerkt das im Auslieferungsbericht (ADR-0012).
- Entscheidung PO (2026-12-15): AK-5 und AK-6 übernommen.
- INVEST: unabhängig von der App (nur `scripts/deploy/`), klein; Größe S.
- **Projektabschluss (Entscheidung PO, 2026-12-29):** Der Werkstoffkompass wird nicht weiterentwickelt und bleibt nur Begleit-Repo zum Buch. Die Story wird nicht weiter umgesetzt; Status `zurueckgestellt`.
