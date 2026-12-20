# Produktvision

**Für** Facharbeiter in der metallverarbeitenden Industrie, **die** unterwegs an der Maschine oder in der Werkstatt schnell wissen müssen, was einen Werkstoff ausmacht, **ist** der Werkstoffkompass **eine** mobile Nachschlage-App, **die** genormte Metall-Legierungen mit ihren Metadaten und Legierungselementen samt Gehalt übersichtlich, durchsuchbar und filterbar anzeigt. **Anders als** Normblätter, Tabellenbücher oder Desktop-Datenbanken **bietet sie** schnelle Hilfe direkt auf dem Smartphone, mehrsprachig und barrierefrei.

## Ziele
- Werkstoffe aus einem hinterlegten Katalog in einer Übersicht anzeigen.
- Werkstoffe suchen und filtern.
- Die Details eines Werkstoffs anzeigen: Metadaten sowie Legierungselemente mit Gehalt.
- Mehrsprachigkeit: Im ersten Release Deutsch (Quelle) und Französisch.
- Barrierefreie Bedienung.
- Eine erweiterbare Architektur: Die App wird in weiteren Schritten ausgebaut.
- Ab Release 2: Offline-Nutzung (z. B. in Hallen ohne Empfang), Entsprechungen in anderen Normen und Normvergleich im Umfang des Demokatalogs, fachlich geprüfte französische Texte (Umfang bestätigt durch den PO, 2026-12-09).

## Nicht-Ziele (bewusst ausgeschlossen)
- Nutzerkonten, Anmeldung, persönliche Daten
- Echte, lizenzpflichtige Normdaten (es werden lizenzfreie Demodaten aus öffentlichen Quellen genutzt)
- Weitere Plattformen neben iOS (kein Fokus, aber nicht ausgeschlossen)
- Release 2 zusätzlich nicht: großer Katalog mit echten Normdaten, Gerätefunktionen (Kamera, Push), Sprachsteuerung, weitere Sprachen, Anbindung an Messgeräte, Recherche per KI (siehe „Später“)

Hinweis: „Offline-Nutzung“ war Nicht-Ziel von Release 1 (Online-Nutzung reichte) und ist ab Release 2 Ziel (Feature F-03).

## Nutzergruppen / Personas
| Persona | Beschreibung | Wichtigste Aufgaben |
|---|---|---|
| Facharbeiter (Metallverarbeitung) | arbeitet in der Fertigung, oft mit Handschuhen, wenig Zeit, nutzt das Smartphone als schnelle Hilfe | Werkstoff anhand einer Bezeichnung finden, Zusammensetzung und Eckdaten nachsehen |

## Randbedingungen
- Plattform(en): Fokus iOS (iPhone), ausgeliefert als Web-App (PWA) über Safari mit Ablage auf dem Homescreen; Release 1 nur online, ab Release 2 auch offline nutzbar; kein Server (Entscheidung PO, 2026-12-09)
- Budget / Betrieb: Release 1 fertig in höchstens 2 Tagen
- Daten: lizenzfreie Demodaten aus öffentlichen Quellen, als statische Katalogdatei mit der App ausgeliefert; Werkstoffgruppen Stähle, nichtrostende Stähle und Aluminium (Entscheidung PO, 2026-12-09)
- Sprachen: Deutsch (Quelle) und Französisch
- Rechtliches: Barrierefreiheit erforderlich (WCAG 2.2 AA); DSGVO nicht relevant, weil keine personenbezogenen Daten verarbeitet werden

## Gestaltung (Vorgaben PO, 2026-12-09)
- Marke, Logo, Farben, Schrift: keine Vorgaben, das Team gestaltet frei.
- Stil: wie eine iOS-App (Systemschrift, Listen und Navigation nach iOS-Konventionen).
- Hell/Dunkel: folgt der Systemeinstellung, Dunkelmodus ist Pflicht.
- Einsatzumgebung: keine Besonderheiten über die Persona hinaus (Handschuhe, Werkstatt → große Tippziele, hoher Kontrast).
- App-Symbol und Name auf dem Homescreen: frei, Vorschlag durch das Team.
- Farben und Schriften werden zentral als Design-Variablen geführt, damit sie später leicht geändert werden können.

## Absehbare Erweiterungen (nach Release 1)
Diese Erweiterungen waren nicht Teil von Release 1. Die Architektur muss sie ermöglichen, ohne dass die App neu gebaut werden muss (Angabe PO, 2026-12-09).

**Release 2 (Umfang bestätigt durch den PO, 2026-12-09)**
- Offline-Nutzung (F-03)
- Entsprechungen in anderen Normen, Verweise auf Werkstoffe mit gleicher Bezeichnung und Filter „Normsystem“, im Umfang des Demokatalogs (F-04); der Nebeneinander-Vergleich ist zurückgestellt
- Fachliche Prüfung der französischen Texte vorbereiten und danach den Beta-Vermerk entfernen (F-02)
- Nachbesserungen aus dem Review von Release 1 (F-05)

**Später (nicht in Release 2)**
- Gerätefunktionen (z. B. Kamera/Scan, Push-Mitteilungen)
- Großer, redaktionell gepflegter Katalog mit echten Normdaten
- Berechnung (der Vergleich von Werkstoffen und das Finden von Entsprechungen gehören zu Release 2, soweit in F-04 beschrieben)
- Sprachsteuerung für die Suche und Vorlesen von Antworten
- Weitere Sprachen
- Engere Integration mit einer Partner-Anwendung: gemeinsamer Katalog und Datenaustausch
- Integration mit RFA-Geräten (Röntgenfluoreszenzanalyse)
- Recherche von Hintergrundinformationen zur Legierung im Web oder per KI

## Offene Punkte
- Entscheidung PO (2026-12-09): Release 2 umfasst alle Features in der Reihenfolge F-05, F-03, F-04, Französisch-Prüfung. Katalog getrennt von der App mit Hintergrundprüfung; Normvergleich als Entsprechungen, Verweise und Filter „Normsystem“ (Nebeneinander-Vergleich zurückgestellt); Französisch darf mit Beta erscheinen.
- Entscheidung PO (2026-12-09): Seitentitel-Format, Rückfallreihenfolge bei Katalogtexten, keine Altersschwelle für den Katalogstand, NFR-12 bis NFR-14, Arbeitsweise-Gates und die ergänzten Randfall-Akzeptanzkriterien sind bestätigt.
- Offen (wird gegen Ende von Release 2 geklärt): Prüfer und Format der Prüfliste für Französisch (US-012).
