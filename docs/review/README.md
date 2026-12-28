# Prüfung der französischen Texte

Hier liegen die Prüflisten für die französischen Texte und der Freigabe-Vermerk (US-012, US-013, ADR-0003).

## Ablauf
1. Texte von Release 2 einfrieren, dann die Liste erzeugen: `node scripts/i18n-review.mjs list`. Es entsteht `fr-pruefliste-<stand>.md` mit einer Zeile je französischem Schlüssel (Pluralformen einzeln). Die Datei ist **generiert**: bei Textänderungen neu erzeugen, nie von Hand ändern.
2. Ein Mensch (Muttersprachler mit Fachkenntnis) füllt je Zeile „Ergebnis“ (`in Ordnung` oder `Änderung`) und bei Bedarf „Anmerkung“ aus. Das Skript prüft keine Sprachqualität.
3. Änderungswünsche werden in `src/i18n/locales/fr/` eingearbeitet (Deutsch bleibt Quelle), danach `node scripts/check.d/lib/i18n-check.mjs --update-lock fr` und eine neue Liste erzeugen.
4. Freigabe-Vermerk `fr-freigabe.md`: Front Matter zwischen den ersten beiden `---`-Zeilen, danach ein kurzer Text (nur der Front-Matter-Block wird gelesen):
   ```markdown
   ---
   datum: JJJJ-MM-TT
   stand: <12 hex>
   ergebnis: freigegeben
   rolle: <Rolle der prüfenden Person, kein Name>
   liste: fr-pruefliste-<stand>.md
   ---
   Kurzer Text: Umfang, Änderungen eingearbeitet.
   ```
5. Spätere Änderungen: `node scripts/i18n-review.mjs list --since-approval` erzeugt `fr-pruefliste-<stand>-seit-<freigegebener-stand>.md` nur mit neuen oder geänderten Schlüsseln (ohne Änderung: Liste ohne Zeilen mit Hinweis). Voraussetzung: `ergebnis: freigegeben`, `stand` vorhanden und passend zur freigegebenen Liste (Stand aus deren Zeilen neu berechnet), `liste` im Format `fr-pruefliste-<12 hex>.md`; sonst Abbruch mit Hinweis.

## Freigabeprüfung in der Prüfkette (US-013, Stufe 25)
- Solange `src/i18n/locales/fr/meta.json` den Status `beta` hat, braucht es keinen Vermerk; Stufe 25 gibt nur die Beta-Warnung aus.
- Mit Status `released` verlangt Stufe 25 einen Vermerk `fr-freigabe.md` mit `ergebnis: freigegeben`, `datum`, `rolle`, `stand` gleich dem aktuellen Stand und einer vorhandenen Liste `fr-pruefliste-<stand>.md`. Sonst schlägt die Prüfkette fehl und nennt die seit der Freigabe neuen oder geänderten Schlüssel (Namensraum → Schlüssel; Vergleich mit der freigegebenen Liste, auch bei geändertem deutschem Quelltext).
- Dasselbe gilt für später ergänzte, ungeprüfte Texte: Liste „seit letzter Freigabe“ erzeugen (Schritt 5), prüfen lassen, neuen Vermerk anlegen.
- Nach einer Teilprüfung (Liste „seit letzter Freigabe“, Schritt 5) braucht der neue Vermerk eine **vollständige** Liste `fr-pruefliste-<neuer stand>.md` zum neuen Stand (`node scripts/i18n-review.mjs list`); die Teilliste allein genügt als `liste:` nicht. Der Vermerk verlangt genau diesen Dateinamen, auch wenn sein `stand` dem aktuellen entspricht.
- Änderungswünsche aus der Prüfung (AK-3): Texte anpassen, Lock neu erzeugen (Schritt 3), neue Liste erzeugen; die Freigabe gilt erst mit einem Vermerk zum neuen Stand. Der alte Vermerk wird dafür **ersetzt**; die alte Liste bleibt als Nachweis liegen.
- Zusätzlich prüft `scripts/check.d/lib/doc-check.mjs` bei `released`, dass README, `docs/manual/`, `docs/architecture/` und die Release Notes der neuesten Version nicht mehr sagen, Französisch sei Beta oder nicht fachlich geprüft. Ältere Release Notes bleiben historisch unverändert.
- Der Status `released` wird erst nach der menschlichen Prüfung gesetzt (US-013/T2), nie vorher.

`node scripts/i18n-review.mjs stand` gibt den aktuellen Stand aus. Bestehende Dateien werden nie überschrieben; das Skript bricht mit Hinweis ab (Code 1). Bei fehlenden oder leeren Texten bricht es mit Namensraum und Schlüssel ab, es entsteht keine Liste.

## Pluralformen
Schlüssel werden wie in `i18n-check.mjs` über den Basisschlüssel (ohne Pluralsuffix) zugeordnet. Hat Französisch eine Pluralform, die Deutsch nicht kennt (z. B. `hits_many`), erscheint sie als eigene Zeile; als deutsche Quelle gilt dann die Form `_other`. Hat die Quelle keinen Plural (`x`) und Französisch `x_one`/`x_other`, gilt der deutsche Text `x` als Quelle.
