# Rohtexte Kapitel 7 – Die Fabrik einrichten

Wörtlich aus der Sitzung „Werkstoffkompass mobile app“ (Cloud-Sitzung, gestartet 09.12.2026, 17:41 MEZ). Nur lesend übernommen. Im Buch: Rechtschreibung geglättet, Inhalt und Stil unverändert, Kürzungen mit „…“.

## D1 – Intro von Klaus (09.12.2026, 17:42:36 MEZ)

> Hallo Claude Team, ich heiße Klaus, spreche Deutsch, werde gerne geduzt und wir werden zusammen eine mobile app bauen: den werkstoffkompass. Ich bin euer Product Owner und treffe fachliche Entscheidungen. Ihr seid ein interdisziplinäres Team, dass für diese Aufgabe und diesen Prozess perfekt gerüstet ist. Wollen wir loslegen?

## D2 – Antwort des Supervisors (17:42:50 MEZ, nach ca. 14 Sekunden)

Vorher hat das Team selbstständig den Stand gelesen: Git-Historie, Ordnerstruktur, PO-Playbook, Vision, NFR, Qualitätsziele, Tech-Radar.

> Hallo Klaus, schön, dass du dabei bist. Ja, lass uns loslegen!
>
> **Stand des Projekts:** Das Repository ist noch eine leere Projektvorlage. Prozess, Agenten-Team und Vorlagen sind da, aber Vision, Stories und NFRs sind Platzhalter. Code gibt es noch keinen. Ich arbeite als Supervisor: Ich plane, verteile an das Team (Analyse, Architektur, Entwicklung, Test, Review, Doku) und hole bei dir Entscheidungen und Freigaben ein.
>
> **Unser erster Schritt ist die Produktvision.** Daraus leiten wir die ersten Stories und die NFRs ab und treffen dann die Architekturentscheidung. Eine Vorgabe für mobile Apps fehlt im Tech-Radar noch. Dafür schreibt der Architekt eine ADR, und die bekommst du als Freigabe 1 vorgelegt.
>
> Erzähl mir mit deinen Worten, was der Werkstoffkompass sein soll. Stichpunkte reichen, und was du noch nicht weißt, lässt du einfach offen:
>
> 1. **Zweck:** Welches Problem löst die App? …
> 2. **Zielgruppe:** Wer nutzt sie? …
> 3. **Kernnutzen:** Was muss die erste Version unbedingt können? Was ist ausdrücklich *nicht* drin?
> 4. **Daten:** Woher kommen die Werkstoffdaten? … Sind Lizenzen ein Thema?
> 5. **Plattform und Betrieb:** iOS, Android oder beides? Muss die App offline funktionieren? Brauchen wir Nutzerkonten oder einen Server?
> 6. **Randbedingungen:** Gibt es Budget, Zeitrahmen, Sprachen (nur Deutsch?), Barrierefreiheit oder DSGVO-Themen …?
>
> Aus deinen Antworten formuliere ich die Vision in `docs/vision.md`. Dann stelle ich dir gezielte Rückfragen, jeweils höchstens vier, mit einer begründeten Empfehlung.

## Beobachtungen fürs Buch

- Das Team liest vor der ersten Antwort selbstständig die Hausordnung, das Playbook und die leeren Vorlagen – es „arbeitet sich ein“ in Sekunden (Bezug Kap. 4: Anlauf entfällt).
- Es übernimmt Sprache und Anrede aus dem Intro sofort (Bezug A6: Absprachen später in die Hausordnung schreiben lassen!).
- Es erkennt selbst eine Lücke der Vorlage (keine Vorgabe für mobile Apps im Tech-Radar) und kündigt dafür eine ADR zur Freigabe 1 an.
- Die sechs Fragen decken genau die Themen ab, die das Buch in Teil 1 behandelt (Zweck, Zielgruppe, Kern/Nicht-Ziele, Daten und Lizenzen, Plattform/offline, Sprachen/DSGVO).
- Hinweis zur Leserfrage „Mobile App“: Die Sitzung arbeitet auf einem eigenen Arbeitsbranch (`claude/…`), nicht direkt auf `main`.
