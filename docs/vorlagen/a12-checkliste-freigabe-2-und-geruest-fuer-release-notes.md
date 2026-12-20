# A12 Checkliste Freigabe 2 und Gerüst für Release Notes


**Wofür:** Das Release freigeben. Der Merge des Release-Pull-Requests ist deine Freigabe 2.
**Wann:** Wenn das Team das Release mit `/release` vorbereitet hat und alle Prüfungen grün sind.
**Erklärt in:** Kapitel 13.

**Checkliste**

- ☐ Alle Stories im Umfang stehen auf „fertig“.
- ☐ Zu jedem Akzeptanzkriterium gibt es einen Test, das Ergebnis steht im Abschlussbericht.
- ☐ Die Prüfkette (CI) im Pull Request ist grün, auf dem letzten Stand, nicht auf einem älteren.
- ☐ Das Review hat keine offenen Blocker.
- ☐ Meine Abnahme ist erledigt (A11), Handtest und Nachtest auf dem letzten Stand.
- ☐ Nichts ist drin, was ausdrücklich ausgeschlossen war.
- ☐ Bekannte Einschränkungen stehen in den Release Notes, nicht nur im Chat.
- ☐ Hosting ist eingerichtet, die Vorschau läuft dort, wo später auch das Release läuft.
- ☐ Ich weiß, was nach dem Merge passiert: Wer setzt die Version, wer prüft die Produktion?
- ☐ Erst dann mergen. Das Team mergt nie ohne meine ausdrückliche Freigabe.

**Nach dem Merge**

- ☐ Das Team hat bestätigt, dass die Produktion genau den Stand zeigt, den ich getestet habe.
- ☐ Version und Release sind angelegt (Tag und Release Notes auf GitHub).
- ☐ Die Statusübersicht steht auf „released“.
- ☐ Die Bilanz-Termine aus dem Pilot-Steckbrief stehen im Kalender.

**Gerüst für Release Notes**

```markdown
# <Produkt> <Version> – <Datum>

## Neu
- <Story-ID>: <Was Nutzende jetzt können, in einem Satz>

## Bekannte Einschränkungen
- <z. B. Übersetzung noch nicht fachlich geprüft (Beta)>
- <z. B. Demodaten ohne Gewähr>

## Nicht enthalten (geplant für später)
- <…>

## Hinweise für Nutzende
- <z. B. Website-Daten löschen, App neu zum Home-Bildschirm hinzufügen>
```

**Die letzte Meile einplanen**

„Fertig“ heißt noch nicht „releasefähig“. Zwischen dem letzten fertigen Stück und dem Release liegen Hosting, Prüfungen auf echten Geräten, Korrekturen und dein Nachtest. Das dauert oft länger als erwartet. Plane es als eigenen Abschnitt ein, nicht als Anhängsel.
