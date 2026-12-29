# Wie liefere ich die App vom Mac aus?

> **Projektabschluss (2026-12-29):** Es wird nicht mehr ausgeliefert; die Produktion bleibt eingefroren auf Release 0.3.0. Diese Anleitung bleibt als Dokumentation des letzten Stands erhalten.

Für den Product Owner. Diese Anleitung gilt, solange GitHub Actions pausiert sind, und als Notweg, wenn die Auslieferung über Actions nicht geht.

**Voraussetzungen:** Der Release ist nach `main` gemergt (Freigabe 2). Auf dem Mac sind Git, Node.js 22 und ein Klon des Projekts vorhanden, und dein SSH-Schlüssel ist bei GitHub hinterlegt. Du hast den Cloudflare-Schlüssel und die Account-ID zur Hand (siehe Schritt 6).

**So gehst du vor:** Öffne das Programm „Terminal“ (Standard-Shell zsh). Führe alle Schritte nacheinander im selben Fenster aus. In den Befehlen ersetzt du alles in spitzen Klammern, zum Beispiel `<owner>`, samt den Klammern durch deinen Wert. Weicht ein Ergebnis von „Erwartet“ ab, mache nicht weiter.

## 1. Richtigen Klon wählen und Herkunft prüfen
Liegen mehrere Klone auf dem Mac, listest du sie so auf (dauert etwas; liegt ein Klon tiefer, erhöhe die Zahl):

```sh
find ~ -maxdepth 4 -type d -name .git 2>/dev/null
```

Dabei kann macOS fragen, ob „Terminal“ auf Ordner wie Dokumente, Schreibtisch oder Fotos zugreifen darf. Ob du das ablehnst oder erlaubst, ist beides in Ordnung; liegt dein Klon in einem dieser Ordner, erlaube den Zugriff.

Wechsle in den Ordner des Projekts (der Pfad ohne `/.git`) und prüfe Herkunft und Zustand:

```sh
cd <Pfad-zum-Klon>
git remote -v
ls scripts/deploy/deploy.sh
git status --porcelain
```

**Erwartet:** `git remote -v` zeigt die Adresse des Projekts, entweder auf GitHub oder auf deinen lokalen Spiegel. `ls` zeigt `scripts/deploy/deploy.sh`. `git status --porcelain` zeigt nichts. Fehlt die Datei noch, hole zuerst den neuen Stand (Schritt 2) und prüfe erneut.

Der lokale Spiegel kommt verzögert an (etwa 20 bis 40 Minuten über GitHub → Server → Mac). Verlasse dich deshalb nicht darauf, was `origin` liefert: Schritt 2 holt direkt von GitHub.

Zeigt `git status --porcelain` Dateien, lege sie mit `git stash push --include-untracked` beiseite (zurück holst du sie später mit `git stash pop`).

## 2. main per SSH direkt von GitHub holen

### Einmalig einrichten
`deploy.sh` muss wissen, wo `main` auf GitHub liegt. Diese Einstellung heißt `DEPLOY_MAIN_URL`. Trage **nur die SSH-Adresse auf GitHub** ein, keinen Spiegel und keinen lokalen Pfad. Du findest sie auf GitHub auf der Seite des Projekts unter „Code“ › „SSH“.

Führe den Befehl **nur einmal** aus, mit deiner Adresse anstelle des Platzhalters:

```sh
echo "export DEPLOY_MAIN_URL='git@github.com:<owner>/<repo>.git'" >> ~/.zshrc
source ~/.zshrc
```

Vertippt? Öffne die Datei mit `nano ~/.zshrc`, korrigiere die Zeile, speichere (Ctrl+O, Eingabetaste, Ctrl+X) und führe `source ~/.zshrc` erneut aus.

### Jedes Mal

```sh
echo "$DEPLOY_MAIN_URL"
git switch main
git pull --ff-only "$DEPLOY_MAIN_URL" main
```

**Erwartet:** Die erste Zeile zeigt deine SSH-Adresse auf GitHub. `git pull` endet ohne Fehler, mit den neuen Änderungen oder mit „Already up to date.“. Beim allerersten Zugriff fragt SSH, ob du GitHub vertraust, und eventuell nach der Passphrase deines Schlüssels.

Typische Fehler:
- „Permission denied (publickey)“: Dein SSH-Schlüssel ist nicht bei GitHub hinterlegt oder nicht geladen.
- „Not possible to fast-forward“: Dein lokales `main` enthält eigene Änderungen. Hole einen frischen Klon und beginne dort neu: `cd ~`, dann `git clone "$DEPLOY_MAIN_URL" auslieferung-neu` und `cd auslieferung-neu`.

## 3. Commit mit dem Release-Tag vergleichen
Ersetze `<version>` durch die Nummer des Releases, zum Beispiel `0.3.0`:

```sh
git fetch "$DEPLOY_MAIN_URL" tag v<version>
git rev-parse HEAD
git rev-parse "v<version>^{commit}"
```

**Erwartet:** Beide `git rev-parse`-Zeilen zeigen dieselben 40 Zeichen. Merke dir die ersten 7.

Gibt es den Tag noch nicht („couldn't find remote ref“), ist das kein Hindernis: Ein Tag ist nicht Pflicht. `deploy.sh` prüft in Schritt 7 selbst, ob dein Stand genau `main` auf GitHub ist. Zeigen die Zeilen verschiedene Werte, ist `main` seit dem Release weitergegangen; frage vor dem Ausliefern beim Supervisor nach.

## 4. Abhängigkeiten installieren (npm ci)

```sh
node --version
npm ci
npm ci --prefix scripts/deploy
```

**Erwartet:** `node --version` beginnt mit `v22`. Beide `npm ci` enden mit „added … packages“ ohne „ERR!“. Hinweise („warn“) sind unkritisch.

## 5. Bauen (npm run build)

```sh
npm run build
cat dist/build-id.json
```

**Erwartet:** Der Build endet ohne Fehler. `cat` zeigt eine Zeile der Form `{"commit":"<40 Zeichen>","version":"<version>","dirty":false}`. `commit` ist derselbe wie `git rev-parse HEAD` aus Schritt 3, `dirty` ist `false`.

Baue immer neu, auch wenn schon ein Ordner `dist/` vorhanden ist. `deploy.sh` baut nicht selbst.

## 6. Cloudflare-Variablen setzen
Du brauchst zwei Werte:
- **Schlüssel (API-Token):** aus deinem Passwort-Speicher. Hast du ihn nicht mehr, erzeuge bei Cloudflare unter „My Profile“ › „API Tokens“ einen neuen mit dem Recht „Account › Cloudflare Pages › Edit“ (Menünamen nicht an deinem Konto geprüft).
- **Account-ID:** im Cloudflare-Dashboard, in der Übersicht „Workers & Pages“ (ebenfalls nicht geprüft).

Gib die Werte nie direkt in eine Befehlszeile ein, sonst stehen sie im Verlauf. Die folgenden Befehle fragen verdeckt danach. **Kopiere und starte jeden Block einzeln**, sonst wird die nächste Zeile als Wert gelesen.

```sh
read -rs "CLOUDFLARE_API_TOKEN?Schlüssel: "
```

Füge den Schlüssel ein (es erscheint nichts) und drücke die Eingabetaste.

```sh
read -rs "CLOUDFLARE_ACCOUNT_ID?Account-ID: "
```

Füge die Account-ID ein und drücke die Eingabetaste. Danach:

```sh
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
[ -n "$CLOUDFLARE_API_TOKEN" ] && [ -n "$CLOUDFLARE_ACCOUNT_ID" ] && echo "beide gesetzt"
fc -l -8
```

**Erwartet:** „beide gesetzt“. Die letzten Befehle im Verlauf enthalten weder Schlüssel noch Account-ID.

## 7. Ausliefern (deploy.sh)
Dieser Befehl liefert in die **Produktion** aus:

```sh
DEPLOY_BRANCH=main scripts/deploy/deploy.sh
```

**Erwartet:** Vor dem Hochladen nennt das Skript:

```text
Stand: Commit <40 Zeichen>, Version <version>
Ziel: PRODUKTION (Branch main)
Abgleich: main von GitHub (<deine Adresse>) = ausgecheckter Stand
```

Am Ende steht `Ausgeliefert: https://<kennung>.<projekt>.pages.dev`. Prüfe, dass Commit und Adresse stimmen.

Bricht das Skript ab, steht dort meist eine Meldung mit `✖`. Endet sie auf „nichts hochgeladen“, wurde nichts hochgeladen. Die Abhilfe steht unter „Wenn deploy.sh abbricht“.

**Nur eine Vorschau?** Ersetze `main` durch den Namen deines Branches: `DEPLOY_BRANCH=<branch> scripts/deploy/deploy.sh`. Statt der Schritte 2 und 3 holst du dann vorher den Stand des Branches mit `git fetch "$DEPLOY_MAIN_URL" <branch>` und `git switch --detach FETCH_HEAD`, danach folgen die Schritte 4 bis 6 (neu bauen ist Pflicht). Das Skript nennt „Ziel: Vorschau (Branch …)“ und „Abgleich mit main: entfällt (Vorschau)“.

## 8. Ergebnis prüfen
1. **Hochgeladene Dateien:** In der Ausgabe von Schritt 7 steht eine Zeile „Uploaded …“ bzw. „Success! Uploaded … files“. Die Zahl ist größer als 0. Nur wenn genau dieser Build schon einmal hochgeladen wurde, ist 0 richtig.
2. **Adresse:** Öffne `https://<projekt>.pages.dev` im Browser und melde dich bei der Zugangsprüfung an. Die Adresse deines Projekts steht in [Hosting auf Cloudflare Pages](hosting-cloudflare.md) unter „Live-Stand“.
3. **Stand:** Öffne danach im selben Browser:

```text
https://<projekt>.pages.dev/build-id.json
```

4. **Update-Hinweis auf dem iPhone:** Öffne die App vom Home-Bildschirm. Haben sich Dateien der App geändert, erscheint „Neue Version verfügbar“; tippe „Jetzt neu laden“. Erscheint der Hinweis nicht sofort, wechsle nach etwa einer Minute kurz in eine andere App und zurück.

**Erwartet:** Die App lädt. Unter `build-id.json` erscheint eine Zeile JSON, in der `commit` der Hash aus Schritt 3 ist (bei einer Vorschau der aus Schritt 5) und `dirty` den Wert `false` hat. Erscheint statt des JSON die App, öffne die Adresse in einem privaten Fenster (dort meldest du dich erneut an). Oder tippe zuerst in der App auf „Jetzt neu laden“ und öffne danach die Adresse noch einmal. Den Update-Hinweis gibt es nur, wenn sich App-Dateien geändert haben. Haben sich nur zum Beispiel Dokumente geändert, ist es richtig, dass kein Hinweis erscheint.

Entferne danach die Variablen (siehe unten).

## Wenn deploy.sh abbricht
Endet die Meldung auf „nichts hochgeladen“, wurde nichts hochgeladen. Für alle anderen Fälle steht in den Tabellen, was zu tun ist. Es gibt keine Möglichkeit, eine Prüfung zu übergehen.

| Nr. | Meldung | Abhilfe |
|---|---|---|
| M1 | „Build passt nicht zum ausgecheckten Stand“ | `npm run build` (Schritt 5), dann erneut ausliefern. |
| M2 | „Build-Kennung `dist/build-id.json` fehlt oder ist ungültig“ | `npm run build`, dann erneut ausliefern. |
| M3 | „Kein Git-Repository“ oder „git ist nicht installiert“ | Aus einem Klon ausliefern (Schritt 1), nicht aus einem entpackten ZIP. |
| M3b | „Ausgecheckter Commit nicht lesbar“ | Klon prüfen (`git status`); hilft das nicht, frischen Klon holen (Schritt 2, typische Fehler). |
| M3c | „Build wurde ohne Git gebaut“ | Im Klon `npm run build`, dann erneut ausliefern. |
| M3d | „Arbeitskopie nicht prüfbar (git status Exit n) – nichts hochgeladen“ | `git status` von Hand ausführen und die Fehlermeldung lesen; hilft das nicht, frischen Klon holen wie bei M3b (Schritt 2, typische Fehler). |
| M4 | „Arbeitskopie verändert“ und/oder „Build aus veränderter Arbeitskopie gebaut“ | `git status` ansehen, Änderungen beiseitelegen (Schritt 1), neu bauen. Bei einer Vorschau ist es nur eine Warnung. |
| M5 | „`DEPLOY_MAIN_URL` ist nicht gesetzt“ | Einmalige Einrichtung in Schritt 2, danach `source ~/.zshrc`. |
| M6 | „`main` von GitHub konnte nicht geholt werden“ | Netz und SSH-Zugang prüfen, Adresse mit `echo "$DEPLOY_MAIN_URL"` kontrollieren, erneut ausliefern. |
| M7 | „Ausgecheckter Stand … ist nicht `main` von GitHub“ | Schritt 2 wiederholen, dann Schritte 4, 5 und 7. |
| M8 | „`GITHUB_SHA` … ist nicht der ausgecheckte Stand“ | Gehört zu GitHub Actions und sollte auf dem Mac nicht erscheinen; melde es dem Supervisor. |

Weitere Meldungen:

| Meldung | Abhilfe |
|---|---|
| „Umgebungsvariable … fehlt oder ist leer“ | Schritt 6 im selben Fenster wiederholen; `DEPLOY_BRANCH=main` steht vor dem Befehl in Schritt 7. |
| „Wrangler fehlt“ | `npm ci --prefix scripts/deploy` (Schritt 4). |
| „dist/index.html fehlt“ | `npm run build` (Schritt 5). |
| „Subdomain des Projekts … erwartet …“ | Schlüssel und Account-ID prüfen (Schritt 6); bleibt die Meldung, an den Supervisor geben. |
| „Ziel nicht ermittelbar (Exit n) – nichts hochgeladen“ | Mit Node.js oder dem Skript stimmt etwas nicht. Mache nicht weiter und melde es dem Supervisor. |
| „Ziel widersprüchlich (Branch main, aber nicht Produktion) – nichts hochgeladen“ | Mit Node.js oder dem Skript stimmt etwas nicht. Mache nicht weiter und melde es dem Supervisor. |
| „Projektliste nicht lesbar (Wrangler Exit n)“ | Schlüssel und Account-ID prüfen (Schritt 6). |
| „Keine pages.dev-Adresse in der Wrangler-Ausgabe gefunden“ (steht vor der Meldung in der nächsten Zeile) | Wie in der nächsten Zeile: Das Hochladen kann stattgefunden haben. „Deployments“ im Dashboard prüfen und dem Supervisor berichten. |
| „Adresse der Auslieferung nicht aus der Wrangler-Ausgabe lesbar“ | Das Hochladen kann trotzdem stattgefunden haben. Im Cloudflare-Dashboard unter „Workers & Pages“ › dein Projekt › „Deployments“ nachsehen und dem Supervisor berichten. |
| Fehlermeldung von Wrangler nach einer Zeile mit „Uploading“ (auch ohne `✖`) | Wie in den beiden Zeilen darüber: Das Hochladen kann stattgefunden haben. „Deployments“ im Dashboard prüfen und dem Supervisor berichten. |

## Variablen wieder entfernen

```sh
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
```

**Erwartet:** Keine Ausgabe. Alternativ schließt du das Terminalfenster. `DEPLOY_MAIN_URL` bleibt in `~/.zshrc` stehen; sie ist kein Geheimnis.
