# Handtest Release 0.3.0 (iPhone): Englisch

Ergänzt die Checkliste `docs/manual/handtest-iphone.md`. Prüfer: PO. Nach der Auslieferung auf der Produktion.

- Stand: Release 0.3.0 · Datum: 2026-12-28 · Gerät/iOS: iPhone, Safari und Homescreen-App

Ergebnis je Punkt: ✅ in Ordnung · ❌ Fehler (kurz notieren) · ➖ nicht prüfbar

**Reihenfolge:** Zuerst Punkt 1, solange auf dem Gerät noch 0.2.0 läuft. Danach Website-Daten nur dort löschen, wo es verlangt ist.

| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 1 | Nach der Auslieferung die bisherige App mit Netz öffnen bzw. nach über einer Minute zu ihr zurückkehren | „Neue Version verfügbar“ (in der bisher angezeigten Sprache); nach „Jetzt neu laden“ steht „English“ im Sprachumschalter; eine selbst gewählte Sprache bleibt | ✅ |
| 2 | Gerätesprache auf Englisch stellen, Website-Daten löschen, Adresse in Safari öffnen und anmelden | App startet auf Englisch („Material Compass“, „Materials“) | ✅ |
| 3 | Sprache auf „Deutsch“, dann „Français“, dann „English“ umschalten | Alle Texte, Werkstoffgruppen und Elementnamen wechseln sofort ohne Neuladen; keine Resttexte der anderen Sprache | ✅ |
| 4 | „Deutsch“ wählen, App schließen und neu öffnen (Gerät weiter Englisch), danach „English“ wählen | Deutsch bleibt nach dem Neustart; Englisch lässt sich wieder wählen | ✅ |
| 5 | Detailansicht auf Englisch, z. B. Werkstoff mit Molybdän; Hochformat, schmalste verfügbare Breite bzw. Seitenzoom | Zahlen wie „0.07“; „Molybdenum“ und „Element“ nicht im Wort getrennt; kein seitliches Scrollen; Nummer, Kurzname, Norm und Bezeichnungen unübersetzt | ✅ |
| 6 | Übersicht auf Englisch, hell und dunkel | Kopfleiste einzeilig (ab 390 px Breite), Katalogstand mit Datum wie „December 9, 2026“, Sprachumschalter gut antippbar, alles lesbar | ✅ |
| 7 | App zum Home-Bildschirm hinzufügen bzw. Homescreen-App öffnen und anmelden | Vollbild, Kompass-Symbol; Englisch wählbar und bleibt nach dem Neustart | ✅ |
| 8 | Flugmodus an, Homescreen-App öffnen | Liste und Detail nutzbar, „Offline – saved version“, Sprachwechsel funktioniert | ✅ |

Ergebnis und Datum: alle 8 Punkte bestanden (PO, 2026-12-28). Auslieferung vom Mac des PO, hinter Cloudflare Access.
