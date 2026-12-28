# Rohtexte Kapitel 8 – Die Vision schreiben

Wörtlich aus der Sitzung „Werkstoffkompass mobile app“ (Cloud-Sitzung), 09.12.2026, 17:47–18:04 MEZ, und aus dem Arbeitsbranch `claude/modest-allen-r07zk8` im Repo `werkstoffkompass`. Nur lesend übernommen. Eingaben von Klaus ungeglättet. Im Buch: Rechtschreibung geglättet, Inhalt und Stil unverändert, Kürzungen mit „…“.

## V1 – Sprache und Anrede festhalten (17:47:04 MEZ)

Klaus:

> Halte Sprache und Anrede in der CLAUDE.md fest.

Team (17:47:16, nach ca. 12 Sekunden, nach Änderung und Commit):

> Ich habe Sprache und Anrede in der `CLAUDE.md` festgehalten. Dafür gibt es dort jetzt den neuen Abschnitt **„Kommunikation mit dem Product Owner“**:
>
> - Du, Klaus, bist der Product Owner und triffst die fachlichen Entscheidungen.
> - Mit dir wird Deutsch gesprochen, und du wirst geduzt. Das gilt für Antworten, Rückfragen, Freigabeanfragen, Berichte und Texte in Pull Requests.
>
> Die Änderung ist committet und auf den Arbeitsbranch `claude/modest-allen-r07zk8` gepusht. Einen Pull Request habe ich noch nicht angelegt; das machen wir, sobald es etwas Inhaltliches zum Freigeben gibt. Weil die Änderung keiner Story zugeordnet ist, beginnt die Commit-Nachricht mit „Projekt:“ statt mit einer Story-ID.
>
> Damit weiß jede künftige Sitzung und jeder Agent Bescheid. …

Ergebnis in `CLAUDE.md`:

> ## Kommunikation mit dem Product Owner
> - Der Product Owner ist **Klaus**. Er trifft die fachlichen Entscheidungen.
> - Mit Klaus wird **Deutsch** gesprochen, und er wird **geduzt**. …

## V2 – Briefing zur Vision (17:55:53 MEZ, ca. 8 Minuten nach V1)

Klaus, Antwort auf die sechs Fragen aus Kapitel 7 (D2), wörtlich:

> 1. Zweck: Die App ermöglicht die Recherche von Werkstoffen auf Basis eines hinterlegten Werkstoffkatalogs. Es handelt sich um Metall-Legierungen, die weltweit standardisiert sind und neben Metadaten insbesondere Informationen zu Legierungselemente und Ihrem Gehalt beinhalten. Dieser Katalog ist für Facharbeiter in der metallverarbeitenden Industrie eine schnelle Hilfe, wenn unklar ist, was die Spezifika eines Werkstoffs sind. Im ersten Schritt wird die App im wesentlichen eine Übersicht über Werkstoffe haben, die Suche / Filtern erlauben und die Details einen Werkstoffs ermöglichen. Sie ist mehrsprachig. Im ersten Release DE/FR.
> 2. Zielgruppe: Facharbeiter in der metallverarbeitenden Industrie.
> 3. Kernnutzen: schnelle Hilfe im mobilen Kontext
> 4. Daten: Wir arbeiten mit Demodaten, die wir aus öffentlichen Quellen lizenzfrei beziehen.
> 5. Plattform und Betrieb: Fokus auf iOs. Zunächst reicht online Nutzung. Keine Nutzerkonten. Server nach Bedarf.
> 6. Fertig in max 2 Tagen, Sprachen s.o., Barrierefrei, DSGVO irrelevant
> 7. Wichtig: Wir werden die App in weiteren Schritten erweitern. Falls Du das jetzt wissen musst, dann schreib es mir. Ansonsten voller Fokus auf diese Anforderungen. Aber plane ein, dass die App erweitert werden kann (falls relevant für Stack: stelle mir diesbezüglich bestimmende Fragen).

Team: Visionsentwurf in `docs/vision.md` geschrieben und committet (17:56:15, ca. 20 Sekunden nach dem Briefing).

## V3 – Rückfragen des Teams (17:56:32 MEZ, ca. 40 Sekunden nach dem Briefing)

Vier Fragen, gebündelt, mit Optionen:

> **Frage 1 – iOS-Weg:** Wie soll der Werkstoffkompass auf das iPhone kommen? Unser Team arbeitet in einer Linux-Cloud ohne Mac/Xcode, und Release 1 soll in höchstens 2 Tagen fertig sein.
> - **Web-App (PWA) (Empfohlen):** Läuft in Safari und lässt sich auf den Homescreen legen. Vollständig in der Cloud bau- und testbar (inkl. automatischer Barrierefreiheitstests), kein Apple-Konto und keine App-Store-Prüfung nötig, Android gibt es gratis dazu. Grenze: kein Eintrag im App Store.
> - App-Store-App (Expo): Echte iOS-App mit React Native/Expo in TypeScript. Für die Verteilung (TestFlight/App Store) brauchst du ein Apple-Developer-Konto (99 $/Jahr). Ein Teil der Tests läuft nur auf dem Gerät; in 2 Tagen ist das knapp.
> - Erst PWA, später Store: Release 1 als PWA. Bei Bedarf kommt später eine Store-App per Expo, die Logik und Daten wiederverwendet.
>
> **Frage 2 – Ausbau (Mehrfachauswahl):** Welche Erweiterungen sind nach Release 1 absehbar? Sie bestimmen, wie offen der Stack sein muss.
> - Offline-Nutzung · Gerätefunktionen (z. B. Kamera/Scan, Push) · Großer/gepflegter Katalog (echte Normdaten, Redaktion, spricht für Server) · Vergleich/Berechnung (z. B. Äquivalente in anderen Normen)
>
> **Frage 3 – Server:** Wie liefern wir den Demokatalog in Release 1 aus?
> - **Statische Daten (Empfohlen):** Der Katalog liegt als geprüfte JSON-Datei bei der App, Suchen und Filtern laufen im Gerät. Es gibt keinen Server, den man betreiben muss. Der Datenzugriff wird so gekapselt, dass später ein Server dahinter treten kann.
> - Kleiner Server mit API: FastAPI mit SQLite. Ist schon jetzt auf einen großen Katalog vorbereitet, braucht aber Betrieb und Hosting und ist mehr Aufwand für 2 Tage.
>
> **Frage 4 – Katalog (Mehrfachauswahl):** Welche Werkstoffgruppen soll der Demokatalog in Release 1 enthalten? Ich schlage etwa 30–60 Werkstoffe mit Werkstoffnummer, Kurzname nach EN und Zusammensetzung (min/max in %) vor.
> - Stähle · Nichtrostende Stähle · Aluminium · Kupfer/Messing/Bronze

## V4 – Antworten von Klaus (18:02:25 MEZ, ca. 6 Minuten nach den Rückfragen)

| Frage | Antwort | Empfehlung? |
|---|---|---|
| iOS-Weg | Web-App (PWA) | angenommen |
| Ausbau | alle vier Optionen **plus eigene Ergänzung** (wörtlich, Namen verallgemeinert): „Sprachsteuerung für Suche, Antworten vorlesen. Weitere Sprachen. Stärkere Integration mit anderer Anwendung (Partner-Anwendung) – gemeinsamer Katalog, Datenaustausch. Integration mit Messgeräten. Recherche im Web oder via KI nach Hintergrundinformationen zur Legierung.“ | (keine Empfehlung bei Mehrfachauswahl) |
| Server | Statische Daten | angenommen |
| Katalog | Stähle, nichtrostende Stähle, Aluminium (ohne Kupfer/Messing/Bronze) | (keine Empfehlung) – bewusst eingegrenzt |

Team: Vision um Entscheidungen und absehbare Erweiterungen ergänzt (Commit 18:02:38, ca. 13 Sekunden nach der Antwort); danach ohne weitere Aufforderung Features F-01 (Werkstoffrecherche), F-02 (Mehrsprachigkeit) und Stories US-001 bis US-004 als Entwurf angelegt (Commit 18:03:17) und die Anforderungsanalyse beauftragt, die Stories zu prüfen (18:03:28; lief um 18:04 noch – gehört zu Kapitel 9).

## V5 – Die entstandene Vision (Auszug, `docs/vision.md`, Stand 18:02)

> **Für** Facharbeiter in der metallverarbeitenden Industrie, **die** unterwegs an der Maschine oder in der Werkstatt schnell wissen müssen, was einen Werkstoff ausmacht, **ist** der Werkstoffkompass **eine** mobile Nachschlage-App, **die** genormte Metall-Legierungen mit ihren Metadaten und Legierungselementen samt Gehalt übersichtlich, durchsuchbar und filterbar anzeigt. **Anders als** Normblätter, Tabellenbücher oder Desktop-Datenbanken **bietet sie** schnelle Hilfe direkt auf dem Smartphone, mehrsprachig und barrierefrei.
>
> **Nicht-Ziele (Release 1):** Nutzerkonten, Anmeldung, persönliche Daten · Offline-Nutzung · echte, lizenzpflichtige Normdaten · weitere Plattformen neben iOS (kein Fokus, aber nicht ausgeschlossen)
>
> **Persona:** Facharbeiter (Metallverarbeitung) – arbeitet in der Fertigung, oft mit Handschuhen, wenig Zeit, nutzt das Smartphone als schnelle Hilfe.
>
> **Randbedingungen:** iOS als Web-App (PWA) über Safari mit Ablage auf dem Homescreen; Online-Nutzung; kein Server in Release 1 · Release 1 in höchstens 2 Tagen · lizenzfreie Demodaten als statische Katalogdatei; Stähle, nichtrostende Stähle, Aluminium · Deutsch (Quelle) und Französisch · WCAG 2.2 AA; DSGVO nicht relevant, weil keine personenbezogenen Daten verarbeitet werden.
>
> **Absehbare Erweiterungen (nach Release 1):** … „Die Architektur muss sie aber ermöglichen, ohne dass die App neu gebaut werden muss.“ (neun Punkte, u. a. Offline, Gerätefunktionen, großer Katalog, Vergleich, Sprachsteuerung, weitere Sprachen, Integration mit einer Partner-Anwendung, Messgeräte, Hintergrundrecherche per KI)
>
> **Offene Punkte:** Keine

## Beobachtungen fürs Buch

- **A6 sofort umgesetzt:** Klaus' erste Handlung war, Sprache und Anrede in die Hausordnung schreiben zu lassen – genau das Gegenmittel aus Kapitel 3. In 12 Sekunden erledigt, mit Begründung, warum die Commit-Nachricht „Projekt:“ statt einer Story-ID trägt.
- **Ein Briefing in sieben Stichpunkten** reichte für eine vollständige Vision (Zielgruppe, Nutzen, Abgrenzung, Persona, Randbedingungen). Das Team ergänzte selbst die Persona-Details „oft mit Handschuhen, wenig Zeit“.
- **Punkt 7 im Briefing ist vorbildlich:** Klaus gibt Fokus vor („voller Fokus auf diese Anforderungen“), bittet aber um „bestimmende Fragen“, wo Erweiterungen den Stack beeinflussen – das Team stellte genau diese Frage (Frage 2) und macht daraus eine Architekturvorgabe.
- **Das Team erkennt eine technische Randbedingung selbst:** Arbeit in einer Linux-Cloud ohne Mac/Xcode → empfiehlt PWA statt App-Store-App und rechnet die Kosten des Store-Wegs vor (Apple-Konto 99 $/Jahr, Tests nur am Gerät). Klaus' „Fokus auf iOS“ wird so ohne Mac machbar.
- **Empfehlungen:** 2 von 2 Empfehlungen angenommen; bei den Mehrfachauswahlen hat Klaus eingegrenzt (Katalog ohne Kupfer) und erweitert (fünf eigene Ausbauideen).
- **Tempo:** Briefing → Visionsentwurf 20 s; Briefing → Rückfragen 40 s; Antwort → überarbeitete Vision 13 s; Klaus' eigene Zeit: ca. 8 min fürs Briefing, ca. 6 min für die Rückfragen.
- **Das Team geht ungefragt weiter:** Nach der Vision legte es Features und erste Stories an und ließ sie von der Anforderungsanalyse prüfen – Übergang zu Kapitel 9.
- **Kein Pull Request bisher:** Alles liegt auf dem Arbeitsbranch; das Team will einen PR erst, „sobald es etwas Inhaltliches zum Freigeben gibt“.

## Abweichungen vom Buchplan (für Steckbrief/Kapitel 9–14 prüfen)

- Steckbrief nennt für Release 1 „Suche per Handelsname“ und „Import“ – im Briefing nicht enthalten; Stories suchen nach Werkstoffnummer und Kurzname.
- Steckbrief nennt „Smartphone und Tablet“ – Vision: Fokus iOS/iPhone als PWA.
- Katalog ohne Kupferwerkstoffe (bewusste Eingrenzung).
