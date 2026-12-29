# Produktvision

**Für** Facharbeiter in der metallverarbeitenden Industrie, **die** unterwegs an der Maschine oder in der Werkstatt schnell wissen müssen, was einen Werkstoff ausmacht, **ist** der Werkstoffkompass **eine** mobile Nachschlage-App, **die** genormte Metall-Legierungen mit ihren Metadaten und Legierungselementen samt Gehalt übersichtlich, durchsuchbar und filterbar anzeigt. **Anders als** Normblätter, Tabellenbücher oder Desktop-Datenbanken **bietet sie** schnelle Hilfe direkt auf dem Smartphone, mehrsprachig und barrierefrei.

## Projektabschluss (Entscheidung PO, 2026-12-29)

Der Werkstoffkompass ist abgeschlossen. Er wird **nicht weiterentwickelt** und dient nur noch als **Begleit-Repo zum Buch**. Der letzte Stand ist Release 0.3.1 (Abschluss); danach werden die Repositories archiviert (nur noch lesbar).

- **Produktion:** bleibt vorläufig **eingefroren** auf Release 0.3.0 hinter dem Zugangsschutz erreichbar. Es wird nichts mehr ausgeliefert.
- **Offene Stories** (US-011, US-018, US-019, US-021) sind zurückgestellt. Die Ziele und Erweiterungen unten beschreiben den Stand bei Abschluss und werden nicht mehr verfolgt.
- **Sprachen:** Deutsch (Quelle), Französisch und Englisch; Französisch und Englisch bleiben „Beta“ (nicht von einem Menschen fachlich geprüft).

## Ziele
- Werkstoffe aus einem hinterlegten Katalog in einer Übersicht anzeigen.
- Werkstoffe suchen und filtern.
- Die Details eines Werkstoffs anzeigen: Metadaten sowie Legierungselemente mit Gehalt.
- Mehrsprachigkeit: Im ersten Release Deutsch (Quelle) und Französisch.
- Barrierefreie Bedienung.
- Eine erweiterbare Architektur: Die App wird in weiteren Schritten ausgebaut.
- Ab Release 2: Offline-Nutzung (z. B. in Hallen ohne Empfang), Entsprechungen in anderen Normen und Normvergleich im Umfang des Demokatalogs, fachlich geprüfte französische Texte (Umfang bestätigt durch den PO, 2026-12-09).

## Nicht-Ziele (bewusst ausgeschlossen)
- Nutzerkonten und Anmeldung in der App sowie persönliche Daten in der App (Entscheidung PO, 2026-12-21). Der Zugang zur App ist davon getrennt: Ein vorgeschalteter Zugangsschutz des Betreibers (siehe Randbedingung „Zugang“) beschränkt ihn auf eingeladene Personen.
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
- Zugang (Entscheidung PO, 2026-12-21): Produktion und Vorschauen sind dauerhaft, auch nach der Präsentation, durch einen vorgeschalteten Zugangsschutz des Betreibers geschützt (Einmal-PIN per E-Mail, Dienst des Hosters, ADR-0012). Nur eingeladene Personen erreichen die App. Die App selbst hat keine Nutzerkonten und speichert keine persönlichen Daten.
- Rechtliches: Barrierefreiheit erforderlich (WCAG 2.2 AA). Datenschutz (Entscheidung PO, 2026-12-21): Die App selbst verarbeitet keine personenbezogenen Daten. Der Zugangsschutz verarbeitet jedoch die E-Mail-Adressen der eingeladenen Personen sowie Zugriffsdaten beim Hoster; die DSGVO ist damit relevant (bisherige Aussage „nicht relevant“ entfällt). Hinweis per Einladungsmail, Pflege der Liste nur durch den PO und Aufbewahrung nach Standardfrist des Hosters sind entschieden (Entscheidung PO, 2026-12-21, siehe Offene Punkte); die Frist selbst und eine Auftragsverarbeitung sind noch zu prüfen.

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
- Integration mit Messgeräten
- Recherche von Hintergrundinformationen zur Legierung im Web oder per KI

## Offene Punkte
- Entscheidung PO (2026-12-09): Release 2 umfasst alle Features in der Reihenfolge F-05, F-03, F-04, Französisch-Prüfung. Katalog getrennt von der App mit Hintergrundprüfung; Normvergleich als Entsprechungen, Verweise und Filter „Normsystem“ (Nebeneinander-Vergleich zurückgestellt); Französisch darf mit Beta erscheinen.
- Entscheidung PO (2026-12-09): Seitentitel-Format, Rückfallreihenfolge bei Katalogtexten, keine Altersschwelle für den Katalogstand, NFR-12 bis NFR-14, Arbeitsweise-Gates und die ergänzten Randfall-Akzeptanzkriterien sind bestätigt.
- Entscheidung PO (2026-12-21): Der Zugangsschutz (ADR-0012) bleibt dauerhaft; Vision und F-03 sind angepasst. Datenschutz: Hinweis als kurzer Text in der Einladungsmail, keine Story; ein Hinweis in der App erst, wenn der Kreis über Bekannte hinaus wächst. NFR-04 (Datenschutz) gilt wieder (`docs/nfr.md`). Die Einladungsliste pflegt nur der PO. Zugriffsprotokolle: Standardfrist des Hosters, keine eigene Ablage, kein Export. Muster und Abläufe stehen in `docs/manual/hosting-cloudflare.md`.
- Offen (wird gegen Ende von Release 2 geklärt): Prüfer und Format der Prüfliste für Französisch (US-012).
