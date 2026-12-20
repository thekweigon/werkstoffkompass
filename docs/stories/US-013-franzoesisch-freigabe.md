---
id: US-013
titel: Französisch nach Freigabe als geprüft führen
feature: F-02
prioritaet: soll
status: in-arbeit
nfr: [NFR-09]
---

# US-013: Französisch nach Freigabe als geprüft führen

**Als** Product Owner **möchte ich**, dass der Beta-Vermerk für Französisch erst entfällt, wenn die fachliche Prüfung dokumentiert freigegeben ist, **damit** der Status „geprüft“ nachvollziehbar und nicht versehentlich gesetzt ist.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein Freigabe-Vermerk liegt vor (Datei unter `docs/review/` mit Datum, Stand-Hash der geprüften Texte, Ergebnis „freigegeben“ und Rolle der prüfenden Person) und der Stand-Hash entspricht den aktuellen französischen Texten, **wenn** der Status von Französisch auf `released` gesetzt wird, **dann** besteht die Prüfkette ohne Beta-Warnung der Übersetzungsprüfung (Stufe 25).
- **AK-2:** **Gegeben** der Status ist `released`, aber der Vermerk fehlt oder sein Stand-Hash passt nicht zu den aktuellen französischen Texten, **wenn** `scripts/check.sh` läuft, **dann** schlägt die Prüfung fehl und nennt die seit der Freigabe geänderten oder neuen Schlüssel (Entscheidung PO, 2026-12-09).
- **AK-3:** **Gegeben** die Prüfung ergab Änderungswünsche, **wenn** die französischen Texte angepasst wurden, **dann** wird der Lock neu erzeugt, die Prüfliste (US-012) neu erzeugt, und die Freigabe gilt erst mit einem Vermerk zum neuen Stand.
- **AK-4:** **Gegeben** Status `released`, **wenn** ich die App in beiden Sprachen bediene, **dann** gibt es weder vorher noch nachher einen sichtbaren Beta-Hinweis in der App (Regression zu US-004; die Oberfläche ändert sich durch diese Story nicht).
- **AK-5:** **Gegeben** die Dokumentation (README, Bedienungsanleitung, Release Notes, Architekturdokumentation), **wenn** das Prüfskript der Doku läuft, **dann** enthält sie keine Aussage mehr, Französisch sei Beta oder nicht fachlich geprüft; dies gilt nur nach Freigabe und wird als Prüfpunkt vor dem Merge abgefragt.
- **AK-6:** **Gegeben** ein später hinzugefügter französischer Text ohne Prüfung, **wenn** `scripts/check.sh` läuft, **dann** gilt AK-2; die Prüfliste „seit letzter Freigabe“ (US-012 AK-8) liefert genau diese Schlüssel (Folge aus AK-2, Entscheidung PO, 2026-12-09).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-3, AK-5) sind bestätigt.
- INVEST: Größe S; **setzt die fachliche Prüfung durch einen Menschen voraus** und kann erst danach abgeschlossen werden; bis dahin bleibt die Story in Bearbeitung des PO. Abhängig von US-012.
- Entscheidung PO (2026-12-09, aus US-004): Kein sichtbarer Beta-Hinweis in der App; „Beta“ ist ein interner Status (`status: "beta"` in `src/i18n/locales/fr/meta.json`).
- Nach Freigabe sind nachzuführen: `docs/manual/bedienung.md` („noch nicht fachlich geprüft (Beta)“), `README.md`, Release Notes, ADR-0003 (Konsequenz „gilt intern als `beta`“) und arc42 Abschnitt 11 (Risiko „Französische Texte maschinennah“). ADR-0003 und arc42 sind Sache des Architekten.
- Entscheidung PO (2026-12-09): Ein neuer, ungeprüfter französischer Text nach der Freigabe lässt die Prüfkette scheitern (AK-2), damit nie ungeprüfte Texte unter dem Status „geprüft“ ausgeliefert werden; neue Texte lösen eine Prüfung der Differenz aus.
- Entscheidung PO (2026-12-09): Release 2 darf mit Status Beta erscheinen; diese Story wird erst nach der menschlichen Prüfung abgeschlossen (Folgeauslieferung).
- Arbeitsweise (Lehre Release 1): Release Notes vor dem Merge prüfen (Stand Französisch, bekannte Einschränkungen). Kein iPhone-Handtest der Oberfläche nötig (keine Änderung), aber Stichprobe der französischen Ansicht auf der Vorschau.
