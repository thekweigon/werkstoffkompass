# Rohtexte Kapitel 10 – Freigabe 1 (09.12.2026)

Quelle: Bausitzung „Werkstoffkompass mobile app“, nur lesend mitgeschnitten; Commits im Repo `werkstoffkompass`. Uhrzeiten MEZ (UTC+1). Wortlaut des Teams unverändert, gekürzt mit „…“. Hinweis: Das Team nennt in seinen Texten Namen von Erweiterungen und Messgeräten, die im Buch nicht vorkommen dürfen; im Buch nur allgemein („Anbindung an Messgeräte“, „späterer gemeinsamer Katalog“).

## Zeitleiste (aus Commits und Sitzung)

| Zeit (MEZ) | Ereignis |
|---|---|
| 18:09:57 | Commit „Stories US-001 bis US-004 geprüft, NFRs und Qualitätsziele angepasst“; Architekt startet (ADRs, Prüfkette, Pläne) |
| 18:17 | Klaus fragt: „Wann benötigst du Anforderungen für das Design?“ |
| 18:17 | Team (nach ca. 10 s): „Spätestens bevor die Oberfläche gebaut wird, also direkt nach Freigabe 1 …“ – fünf Fragen (Erscheinungsbild, Stil, Hell/Dunkel, Einsatzumgebung, App-Symbol und Name) |
| 18:20 | Klaus: „Zu 1. frei, 2. wie iOS-App, 3. ja, 4. keine Besonderheiten, 5. frei“ |
| 18:20:19 | Commit „Gestaltungsvorgaben des PO in die Vision aufgenommen“ |
| 18:23:48 | Commit „Architektur Release 1 (ADR 0001–0007, arc42, Prüfkette, Pläne US-001 bis US-004) zur Freigabe“ – Architekt ca. 14 Minuten |
| 18:24 | Kurzfassung für Freigabe 1 und Auswahldialog mit vier Fragen |
| 18:26:49 | Commit „Freigabe 1 erteilt – ADR 0001–0007 angenommen, Entscheidungen des PO im Plan vermerkt“ |
| 18:27 | Bestätigung des Teams, Frontend-Entwickler baut das Gerüst |
| 18:30:50 | Erster Code-Commit „US-001: Gerüst, Werkzeuge, Router und Plattform-Ports (T1)“ |

## Design-Rückfrage (18:17)

> **Spätestens bevor die Oberfläche gebaut wird**, also direkt nach Freigabe 1 und vor dem ersten Frontend-Auftrag zu US-001. Bis dahin arbeiten Architekt und Datenanalyst an Dingen, die vom Design nicht abhängen: Gerüst, Katalog und Prüfkette. …
> 1. Erscheinungsbild: Gibt es Marke, Logo, Farben oder Schrift …? Oder sind wir frei?
> 2. Stil: Soll sich die App wie eine iOS-App anfühlen …, oder soll sie eigenständig gestaltet sein?
> 3. Hell/Dunkel: Soll sie der Systemeinstellung folgen, also einen Dunkelmodus haben, oder nur hell sein?
> 4. Einsatzumgebung: Gibt es Besonderheiten über das Bekannte hinaus? Bekannt sind Handschuhe und Werk…
> 5. App-Symbol und Name auf dem Homescreen: Gibt es eine Vorgabe, oder soll das Team einen Vorschlag machen?
> Wenn du nichts vorgibst, nimmt das Team einen schlichten iOS-nahen Stil: Systemschrift, hoher Kontrast, eine zurückhaltende Akzentfarbe, Dunkelmodus nach Systemeinstellung, als Symbol ein einfaches Kompass-Motiv …

Antwort Team nach Klaus' Vorgaben (18:20): „Freie Gestaltung … Stil wie eine iOS-App … Dunkelmodus ist Pflicht und folgt der Systemeinstellung. Den Kontrast prüfen wir in beiden Modi. Design-Variablen: Farben und Schriften werden zentral festgelegt, damit sie sich später leicht ändern lassen. … Danach kommt Freigabe 1 zu dir. Dort kannst du auch entscheiden, ob du vor dem Bau ein klickbares Muster der drei Ansichten sehen möchtest.“

## Kurzfassung für Freigabe 1 (18:24, wörtlich, Namen anonymisiert)

> Klaus, der Architekt ist fertig. Alles ist committet und gepusht, und die Prüfkette läuft grün. Hier die Kurzfassung für **Freigabe 1**:
>
> **Lösungsansatz**
> - Die App ist eine statische Web-App mit TypeScript, React, Vite und Tailwind, wie im Tech-Radar vorgesehen. Zur Laufzeit hängt sie nur von React ab. Den Router und die Mehrsprachigkeit schreiben wir als kleine eigene Module.
> - Der Katalog ist eine JSON-Datei mit einem versionierten Schema. Das Schema ist der Vertrag, auch für einen späteren Austausch mit ⟦anderem System⟧. Die App lädt den Katalog über eine Schnittstelle. Ein späterer Server oder die Offline-Nutzung wird dann nur eine weitere Umsetzung dieser Schnittstelle.
> - Sortierung, Suche, Filter und Gehaltsdarstellung liegen als Fachlogik ohne Framework-Bezug in einem eigenen Bereich. Die Gerätefunktionen sind getrennt davon gekapselt. Später lässt sich die App so in eine native Hülle packen, etwa für die ⟦Messgeräte⟧-Anbindung per Bluetooth.
> - Für die Mehrsprachigkeit gibt es Textdateien je Sprache. Eine neue Sprache braucht nur neue Dateien und keinen neuen Code.
> - Detailseiten haben eigene Adressen wie `…#/material/1.4301`. Das funktioniert auf jedem einfachen Webhosting.
> - Die Gestaltung folgt dem iOS-Stil mit zentralen Design-Variablen und einem Dunkelmodus nach Systemeinstellung. Den Kontrast prüfen wir in beiden Modi.
>
> **ADRs 0001–0007:** Stack, Katalogformat, Mehrsprachigkeit, Routing, späterer Weg zur nativen App, Prüfkette und Gestaltung. Sie liegen in `docs/architecture/adr/`.
>
> **Ablauf (Pläne in `docs/plan/`)**
> - Tag 1: Gerüst und Demokatalog laufen parallel. Der Demokatalog umfasst 40–50 Werkstoffe mit Quellenangaben. Danach folgen Mehrsprachigkeit, Fachlogik und Design, ebenfalls parallel. Am Ende des Tages steht die Übersicht.
> - Tag 2: Suche und Filter, Detailansicht und Sprachumschalter entstehen parallel. Danach folgen Test, Review und Doku.
>
> **Neue Abhängigkeiten:** Zur Laufzeit ist es nur `react` und `react-dom`. Alles andere sind Entwicklungswerkzeuge für Build, Tests, Lint und Prüfung des Katalogs. Bewusst weggelassen haben wir zusätzliche Bibliotheken für Router, Übersetzung und PWA.
>
> **Zwei Risiken solltest du kennen:**
> 1. **Safaris Browser-Engine (WebKit) fehlt in unserer Cloud**, und der Download ist gesperrt. Lokal testen wir deshalb mit Chromium in iPhone-Größe. Den echten Safari-Test übernimmt die GitHub-Prüfung (CI) bei jedem Pull Request.
> 2. **Die Quellen der Demodaten:** Der Datenanalyst hat keine Websuche. Reicht das nicht, recherchiere ich die Quellen und liefere sie ihm zu.
>
> **Zum Arbeitsablauf:** Unser Projektprozess sieht einen Branch pro Story vor. Diese Cloud-Session darf aber nur auf ihren Arbeitsbranch pushen. Ich schlage deshalb einen gemeinsamen Release-Pull-Request für US-001 bis US-004 vor. Der Merge ist dann deine Freigabe 2.

## Auswahldialog (18:24) und Antworten von Klaus

1. **Freigabe 1:** „Gibst du die Architektur für Release 1 frei? Dazu gehören ADR 0001–0007, die Pläne US-001 bis US-004, die Abhängigkeiten und ein gemeinsamer Release-Pull-Request statt eines Branches je Story. Vorläufig geplant ist außerdem diese Reihenfolge der Gruppen: Stähle, nichtrostende Stähle, Aluminium, in jeder Sprache gleich.“ Optionen: „Freigeben (Empfohlen) – Das Team beginnt sofort mit Gerüst und Demokatalog.“ / „Ändern – Schreib mir, was anders sein soll; vorher wird kein Code geschrieben.“
   **Klaus (eigene Antwort):** „Ich gebe frei und nenne gleich eine Quelle für Demodaten“
2. **Hosting:** „Wo soll die App später im Netz liegen? Euer GitHub-Repository ist privat, und GitHub Pages braucht dafür einen kostenpflichtigen Plan (GitHub Pro, ca. 4 $/Monat). Release 1 ist unabhängig davon testbar.“ Optionen: Cloudflare Pages (Empfohlen) – „Kostenlos, HTTPS, auch für private Repositories; Veröffentlichung automatisch per GitHub. Du brauchst ein Cloudflare-Konto.“ / GitHub Pages / Netlify / „Später entscheiden – Wir bauen und testen erst; das Hosting klären wir vor dem Release.“
   **Klaus:** „Später entscheiden“
3. **iPhone-Test:** „Machst du vor dem Release einen kurzen Handtest auf deinem iPhone? Der Grund: In unserer Cloud fehlt Safaris Browser-Engine.“ Optionen: „Ja, ca. 10 Minuten (Empfohlen) – Mit Checkliste: auf den Homescreen legen, VoiceOver, Dunkelmodus, Französisch.“ / „Nein, nur automatisiert – Wir verlassen uns auf die WebKit-Tests in der GitHub-Prüfung.“
   **Klaus:** „Ja, ca. 10 Minuten (Empfohlen)“
4. **App-Name:** „Wie soll die App auf dem Homescreen heißen und aussehen?“ Optionen: „‚Werkstoffe‘ + Kompass (Empfohlen) – Voller Name ‚Werkstoffkompass‘, unter dem Symbol der Kurzname ‚Werkstoffe‘, weil iOS längere Namen abschneidet. Symbol: eine Kompassnadel auf einer Element-Kachel.“ / „‚Werkstoffkompass‘ ungekürzt – iOS zeigt dann evtl. ‚Werkstoffko…‘ an.“
   **Klaus:** „‚Werkstoffe‘ + Kompass (Empfohlen)“

## Bestätigung des Teams (18:27)

> Danke für die Freigabe, Klaus! Ich habe deine Entscheidungen festgehalten, committet und gepusht:
> - Die ADRs 0001–0007 stehen jetzt auf **angenommen**, mit Datum.
> - Die **Gruppenreihenfolge** ist wie geplant freigegeben: Stähle, nichtrostende Stähle, Aluminium.
> - Der **Name** auf dem Homescreen ist „Werkstoffe“, voll „Werkstoffkompass“, mit einer Kompassnadel als Symbol.
> - Das **Hosting** ist offen und wird vor dem Release entschieden.
> - Vor dem Release machst du einen **Handtest auf dem iPhone**. Die Checkliste dafür erstellt der Tester.
>
> **Gerade läuft:** Der Frontend-Entwickler baut das Gerüst. … Dafür braucht er die Demodaten noch nicht.
> **Ich warte auf deine Quelle für die Demodaten.** …

## Auszüge aus den ADRs (Repo, Stand Release)

- ADR-0001 Optionen: A Tech-Radar-Standard (TypeScript, React + Vite, Tailwind); B Preact oder Svelte; C Native iOS-App (Swift) – „widerspricht PO-Entscheidung PWA, nicht in 2 Tagen, kein Web-Weg für andere Plattformen“. Entscheidung A; Konsequenz: „Jede weitere Laufzeitabhängigkeit braucht eine Begründung im Plan.“
- ADR-0005 Erweiterungspfad: „Release 1 baut nichts davon, darf es aber nicht verbauen.“ Optionen: A Ports, später native Hülle um dieselbe Web-App; B jetzt schon native Hülle („App-Store-Prozess, Signierung, Mehraufwand > 2 Tage, nicht gefordert“); C später Neuentwicklung nativ („Wiederholung der ganzen App“). Entscheidung A. Konsequenz: „Eine native Hülle erfordert ein eigenes ADR (… App-Store, Signierung, CI auf macOS).“
- ADR-0006 Prüfkette und Test-Browser: „WebKit fehlt, und der Download ist durch den Netzwerk-Proxy gesperrt (Befund 2026-12-09).“ Option A: lokal Chromium mit Warnung, in CI WebKit Pflicht – Nachteil: „Safari-Eigenheiten fallen lokal erst in CI auf“. Entscheidung A, „ergänzt um einen kurzen Handtest auf einem echten iPhone vor dem Release“. Konsequenz: „Lokal grün heißt: alles außer WebKit nachgewiesen. Ein PR ist erst mit grünem CI-Lauf (inkl. WebKit) abnahmefähig.“ Zehn Prüfstufen (Lint, Guards, Typen, Texte, Katalog, Unit-Tests ≥ 80 % Abdeckung, Größenbudget 500 KB, E2E mit Barrierefreiheit in hell und dunkel, Abhängigkeits-Audit, Rückverfolgung).
- ADR-0004 Routing: „Das Hosting ist noch offen (Frage an den PO) und ist statisch“ → Hash-Adressen, laufen auf jedem statischen Hosting.
