# A10 Liefervertrag für Daten


**Wofür:** Daten, die von außen kommen, zum Beispiel von einer Fachabteilung, einem Dienstleister oder einem zweiten KI-Team, sauber und prüfbar übernehmen.
**Wann:** Bevor jemand Daten für dein Projekt liefert.
**Erklärt in:** Kapitel 11.

Eine Lieferung besteht aus zwei Teilen: dem Ergebnis und der Übergabe. Fehlt die Übergabe, liegt das Ergebnis herum, und niemand weiß davon. Der Liefervertrag regelt beides. Das Team schreibt ihn, du gibst ihn frei.

**Gliederung**

| Abschnitt | Was drinsteht |
|---|---|
| Zweck | Wofür die Daten gebraucht werden, was sie sind und was nicht |
| Ablage | Dateiname, Ort im Repository, Format, Zeichensatz |
| Umfang | Mengen (mindestens, höchstens), Gruppen, Pflichtfälle (z. B. auch Einträge ohne bestimmte Angabe) |
| Aufbau | Felder mit Bedeutung, Pflicht oder optional, erlaubte Werte; keine zusätzlichen Felder |
| Fachliche Regeln | Reihenfolgen, Einheiten, Schreibweisen (Beispiel: Basiselement zuerst) |
| Herkunft und Rechte | Quellen mit Titel, Herausgeber, Adresse, Lizenz, Abrufdatum; was nicht verwendet werden darf |
| Beispiel | Ein vollständiger, gültiger Datensatz |
| Selbstprüfung | Welche Prüfung der Lieferant vor der Lieferung laufen lässt, mit Befehl |
| Lieferung | Per Pull Request in den Arbeitsstand des Teams; nur die vereinbarten Dateien |
| Übergabe | Wer wen wie benachrichtigt, sofort nach dem Pull Request |
| Abnahme | Wer die fachliche Stichprobe macht und wer den Merge entscheidet (du) |

**Textbaustein für die Übergabe**

```text
Lieferung <Name> liegt als Pull Request #<nr> bereit.
Inhalt: <Dateien, Umfang>.
Selbstprüfung: <Befehl> grün.
Bekannte Grenzen: <z. B. nicht gegen Normen geprüft>.
Bitte prüfen und melden, ob eine Neulieferung nötig ist.
Den Merge entscheidet der Product Owner.
```

**Checkliste**

- ☐ Der Liefervertrag liegt im Repository, bevor geliefert wird.
- ☐ Herkunft und Rechte jeder Quelle sind angegeben.
- ☐ Die Lieferung kommt als Pull Request, nicht als Datei im Chat.
- ☐ Die Übergabe ist erfolgt: Das empfangende Team weiß von der Lieferung.
- ☐ Ich habe eine fachliche Stichprobe gemacht (A11).
- ☐ Grenzen der Daten stehen sichtbar dabei, z. B. „Demodaten ohne Gewähr“.
