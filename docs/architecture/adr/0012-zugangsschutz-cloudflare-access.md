# ADR-0012: Zugangsschutz per Cloudflare Access (Login mit E-Mail-Einmalcode)

- **Status:** angenommen (Freigabe 1 PO, 2026-12-15: Variante Z1; Link für die Präsentation ist die Produktion). Noch offen beim PO: Sitzungsdauer, Vision/DSGVO-Formulierung, US-020 und Reihenfolge zu Release 2, Service Token für den Rauchtest, Team-Name
- **Datum:** 2026-12-15
- **Vermerk (2026-12-21):** Vision und F-03 wurden am 2026-12-21 angepasst (Entscheidung PO). Der Schutz gilt dauerhaft, nicht nur für Testphase und Präsentation. Die Entscheidung selbst ist unverändert.
- **Bezug:** ADR-0008 (ersetzt dort im Fall der Annahme die Aussage „öffentlich erreichbar“ samt Konsequenz „Vorschau-Adressen sind öffentlich“), ADR-0009 (Service Worker, Katalog offline), ADR-0010/ADR-0011 (Auslieferung, Rauchtest), Vision (Nicht-Ziel „Nutzerkonten, Anmeldung, persönliche Daten“; „DSGVO nicht relevant“), F-03 („keine Konten“), NFR-08, NFR-10, NFR-12, NFR-13, Qualitätsziele 1 (Funktionale Eignung), 3 (Sicherheit), Zuverlässigkeit

Kennzeichnung wie in ADR-0010: **„zu prüfen“** markiert Aussagen über Cloudflare oder iOS, die in dieser Sitzung nicht aus einer erreichbaren Quelle belegt werden konnten (Herstellerdoku nur über Suchergebnisse lesbar, `developers.cloudflare.com` aus der Sitzung nicht erreichbar). Sie werden in den Handtests H1–H9 (Abschnitt „Handtests“) geklärt; das Ergebnis wird hier nachgetragen.

## Kontext
- Die App liegt auf Cloudflare Pages, Projekt `werkstoffkompass` (Direct Upload, ausgeliefert vom Mac des PO, siehe `docs/plan/STATUS.md`). Produktion `https://<projekt>.pages.dev`, Vorschauen `https://<branch>.<projekt>.pages.dev` (Branch-Alias) und `https://<hash>.<projekt>.pages.dev` (je Auslieferung). Heute ist alles öffentlich (ADR-0008).
- **Anlass (PO, 2026-12-15):** Präsentation am Montag, 2026-12-21. Der PO will den Teilnehmenden den Link vorab schicken. Fremde sollen die App noch nicht nutzen können. Zeit und Einfachheit gehen vor einer perfekten Dauerlösung.
- **Antwort PO (2026-12-15):** Die E-Mail-Adressen der Teilnehmenden sind vorher bekannt. Eine Policy „Allow – Emails“ mit einer festen Liste ist also möglich; ein gemeinsames Passwort ist nicht nötig. Die Adressen trägt der PO selbst im Dashboard ein; sie stehen **nie** im Repository, in Commits, Plänen oder Berichten.
- Gewünscht ist Cloudflare Access (Zero Trust) mit Login per E-Mail-Einmalcode („One-time PIN“). Als Alternative will der PO wissen, ob ein Schutz auf seinem eigenen Mac einfacher wäre.
- Die App ist eine Homescreen-Web-App mit eigenem Service Worker (ADR-0009): Navigationen kommen **aus dem Cache** (cache first), der Katalog wird von der App selbst per `fetch('./data/catalog.json', { cache: 'no-cache' })` geladen, geprüft und in IndexedDB gespeichert. Das bestimmt, wie sich ein Login davor verhält (Abschnitt „Folgen für die App“).

## Optionen

| Option | Vorteile | Nachteile | Bezug Qualitätsziele |
|---|---|---|---|
| **Z1: Access für alles** (Produktion und alle Vorschauen), Policy „Allow – Emails“, Login „One-time PIN“ | keine Code-Änderung, keine Auslieferung nötig; in etwa 30 Minuten im Dashboard eingerichtet; in einer Minute wieder abschaltbar; Cloudflare prüft vor jeder Datei, nichts von der App ist ohne Login abrufbar; Liste der Personen jederzeit änderbar | E-Mail-Adressen müssen vorher bekannt sein (oder eine gemeinsame Domain); Login-Schritt mit Mail-Wechsel auf dem iPhone; abgelaufene Sitzung wird von der App heute als „Offline“ gezeigt (Story-Vorschlag US-020); E-Mail-Adressen werden bei Cloudflare verarbeitet (Vision/DSGVO, PO-Entscheidung) | 3 Sicherheit: gut (kein eigener Code, Hersteller-Login); 1 Funktionale Eignung: Rauchtest braucht Anpassung; Zuverlässigkeit: falscher „Offline“-Hinweis bis US-020 |
| Z2: Access nur für die Vorschauen (Schalter im Pages-Projekt) | ein Klick; Handtests auf Vorschauen geschützt | **erfüllt das Ziel nicht:** die Produktion bleibt öffentlich, und genau deren Link geht an die Teilnehmenden | 3: Lücke genau beim geteilten Link |
| Z3: Access mit Bypass für statische Dateien (`/assets/*`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) | Installation und Update-Prüfung ohne Login denkbar | **Schutzwirkung gering:** Die gesamte App (JavaScript, Oberfläche) ist ohne Login abrufbar; nur der Katalog (`/data/*`) wäre geschützt, und der besteht aus öffentlichen Demodaten. Bypass für `sw.js` nützt zudem nichts, weil der neue Worker beim Installieren `./` und die Assets laden muss. Mehr Regeln = mehr Fehlerquellen | 3: schwach; nur als Notbehelf für Symbol und Manifest, falls H7 scheitert |
| Z4: Basic-Auth per Pages Function (`functions/_middleware.ts`, ein gemeinsames Passwort als Cloudflare-Umgebungsvariable) | gemeinsames Passwort, keine E-Mail-Liste; kein Zero-Trust-Konto | **Produktivcode und Story nötig** (Funktion, Tests, Prüfkette, Auslieferung) – knapp bis Montag; Basic-Auth-Dialog in der Homescreen-App und bei Anfragen des Service Workers auf iOS unzuverlässig (**zu prüfen**); keine Sperre gegen Durchprobieren; geteiltes Passwort wird weitergegeben und lässt sich nur für alle zugleich ändern; ab dann gibt es Server-Code (Vision: „kein Server“) | 3: mittel (eigener Sicherheitscode); Wartbarkeit: neuer Baustein |
| Z5: Auslieferung vom Mac des PO mit eigenem Webserver und Passwort | volle Kontrolle | siehe Bewertung unten: **nicht einfacher**, deutlich mehr Betriebsrisiko | 3 und Zuverlässigkeit: schlechter als Z1 |
| Z6: Nichts tun, Adresse nur weitergeben | kein Aufwand | Adresse kann weitergegeben werden; erfüllt den Wunsch nicht | – |

### Bewertung Z5: Schutz auf dem Mac des PO
Ehrlich bewertet ist das **mehr Arbeit und mehr Risiko** als Z1:
- **Erreichbarkeit von außen:** Der Mac muss zur Präsentation (und während der ganzen Zeit, in der Teilnehmende den Link öffnen) eingeschaltet, wach (Ruhezustand abschalten), online und ohne automatischen Neustart durch Updates sein. Erreichbar wird er nur über eine Portfreigabe im Router (bei vielen Anschlüssen ohne eigene öffentliche IPv4 gar nicht möglich, dann zusätzlich dynamisches DNS) oder über einen Tunnel-Dienst.
- **HTTPS ist Pflicht:** Service Worker und Homescreen-App brauchen HTTPS. Ein Zertifikat (z. B. Let's Encrypt) braucht einen eigenen Domainnamen, der auf den Anschluss zeigt. Ein Tunnel-Dienst bringt HTTPS mit, aber: Der Schnelltunnel von Cloudflare hat eine zufällige, wechselnde Adresse und keinen Schutz; ein fester Cloudflare-Tunnel braucht eine eigene Domain bei Cloudflare – und dann ist Access ohnehin der einfachste Schutz. Andere Tunnel-Anbieter bedeuten ein weiteres Konto und eine weitere Software auf dem Mac.
- **Gleichwertigkeit:** Die Sicherheits-Header aus `public/_headers` (CSP, `no-cache` für `sw.js`, ADR-0008/0009) wertet ein lokaler Webserver nicht aus; sie müssten in dessen Konfiguration nachgebaut werden. Die Adresse wäre ein neuer Ursprung (eigene Homescreen-App, eigener Speicher).
- **Aufwand bis Montag:** realistisch ein halber bis ganzer Tag Einrichtung plus Test von außen (Mobilfunk), ohne Puffer für Router- oder Anbieterprobleme.
- **Betriebsrisiko während der Präsentation:** hoch. Fällt Strom, Internet zu Hause, der Tunnel oder der Ruhezustand dazwischen, ist die App für alle weg; Upload-Bandbreite des Heimanschlusses begrenzt viele gleichzeitige Erstaufrufe. Auf Cloudflare Pages liefert dagegen ein weltweites Netz aus, und der Mac spielt keine Rolle.
- **Ergebnis:** verworfen. Der Mac bleibt das Werkzeug zum **Ausliefern** (wie heute), nicht zum **Ausliefern an Nutzer**.

### Wer darf hinein: Liste, Domain oder gemeinsames Passwort?
- **Access kennt kein gemeinsames Passwort.** Zugang bekommt, wer eine erlaubte E-Mail-Adresse hat und den Code aus dieser Mailbox eingibt.
- **Regel „Emails“:** einzelne Adressen; der PO braucht die Adressen vorher. Bei einer eingeladenen Runde ist das meist einfach: in der Einladung nach der Adresse fragen, mit der man sich anmelden will. Nachtragen geht jederzeit in einer Minute.
- **Regel „Emails ending in“ (Domain):** Kommen alle Teilnehmenden von derselben Organisation, reicht deren Domain (z. B. `@firma.example`). Dann muss niemand einzeln bekannt sein; jede Person dieser Domain kommt hinein. Beide Regeln lassen sich in einer Policy kombinieren (eine Bedingung muss zutreffen).
- **Nicht** „Everyone“ mit Einmalcode wählen: Dann kommt jeder hinein, der eine E-Mail-Adresse hat – das ist kein Schutz.
- **Gemeinsames Passwort oder geheimer Link** gibt es nur mit eigenem Code (Z4) oder als „unratbare Adresse“ (Sicherheit nur durch Geheimhaltung, Weitergabe nicht kontrollierbar). Für Montag nicht empfohlen.
- **Ergebnis für Montag:** Da der PO die Adressen kennt, gilt die feste Liste („Emails“). Die Domain-Regel bleibt eine spätere Möglichkeit und wird für Montag nicht gebraucht.

## Entscheidung (vorgeschlagen)
**Z1: Cloudflare Access für Produktion und alle Vorschauen**, eine Access-Anwendung, Policy „Allow“ mit Regel „Emails“ und der festen Liste der Teilnehmenden (Adressen nur im Dashboard, nie im Repository), Login-Methode ausschließlich „One-time PIN“. Das ist zugleich die **Lösung für Montag** und der **Grundstein der Dauerlösung**; die Dauerlösung ergänzt nur Anpassungen in App und Rauchtest (Abschnitt „Weg zur Dauerlösung“). Z2 erfüllt das Ziel nicht, Z3 schützt kaum, Z4 und Z5 kosten bis Montag mehr Zeit und tragen mehr Risiko.

### 1. Was geschützt wird und wie
| Adresse | Schutz | Einrichtung |
|---|---|---|
| `<projekt>.pages.dev` (Produktion) | Access | **nicht** durch den Pages-Schalter abgedeckt (Herstellerdoku „Preview deployments“: der Schalter schützt nur Vorschauen, nicht die `*.pages.dev`-Domain). Die vom Schalter angelegte Access-Anwendung wird um die Domain `<projekt>.pages.dev` (ohne Platzhalter) erweitert. Genaues Vorgehen **zu prüfen**: ältere Herstellerdoku („Known issues“) beschreibt, in der Anwendung den Platzhalter `*` aus dem Feld „Subdomain“ zu löschen (dann ist nur die Produktion geschützt) und danach im Pages-Projekt den Schalter erneut zu setzen; Beschriftung „Manage“ oder „Edit“ je nach Stand. Ziel in beiden Fällen: **eine** Anwendung mit zwei Zielen `<projekt>.pages.dev` und `*.<projekt>.pages.dev`, oder zwei Anwendungen mit derselben Policy |
| `*.<projekt>.pages.dev` (Branch-Alias und Hash-Adressen) | Access | Pages-Projekt › Einstellungen › „Access policy“ / „Enable access policy“ (Beschriftung **zu prüfen**, die Doku nennt „Settings › General“ und „Settings“). Dabei legt Cloudflare eine Access-Anwendung für `*.<projekt>.pages.dev` an; deren Standard-Policy erlaubt „Mitglieder des Cloudflare-Kontos“ und muss auf die E-Mail-Liste umgestellt werden |

**Lücken:**
- Hash-Adressen (`<hash>.<projekt>.pages.dev`) fallen unter den Platzhalter `*.` – die Herstellerdoku nennt ausdrücklich „every other randomly generated preview link“. Eine Lücke entsteht nur, wenn nur die Produktion geschützt wird (Platzhalter gelöscht, Schalter nicht erneut gesetzt). Handtest H2 prüft Produktion, Alias **und** eine alte Hash-Adresse.
- Mehrstufige Branch-Aliase gibt es nicht (Branchnamen werden zu einer Ebene `claude-modest-allen-r07zk8`); `*.` deckt also alle ab (**zu prüfen** über H2).
- Der Upload per Wrangler (Cloudflare-API) ist nicht betroffen und ändert den Schutz nicht; eine neue Vorschau ist sofort geschützt (H2).
- Eine spätere eigene Domain braucht eine eigene Access-Anwendung; laut Herstellerdoku kann eine eigene Domain nicht hinzugefügt werden, solange auf ihr schon eine Access-Policy aktiv ist (Reihenfolge beachten).

### 2. Wer hinein darf und wie lange
- Policy „Allow“, Regel „Emails“ mit den Adressen, die der PO festlegt und selbst im Dashboard einträgt (nicht im Repository). Für Montag keine Domain-Regel. Login-Methode nur „One-time PIN“, in der Anwendung „Instant Auth“ bzw. „Identitätsanbieter-Auswahl überspringen“ einschalten (eine Auswahlseite weniger, Beschriftung **zu prüfen**).
- **Sitzungsdauer der Anwendung: 1 Monat** (größter angebotener Wert, Auswahl 15 min bis 1 Monat **zu prüfen**), globale Sitzungsdauer der Organisation ebenfalls 1 Monat. Begründung: Der Schutz soll Fremde fernhalten, nicht Geheimes schützen (öffentliche Demodaten); jeder Login kostet auf dem iPhone einen Wechsel in die Mail-App; jede abgelaufene Sitzung erzeugt bis zur Story US-020 einen falschen „Offline“-Hinweis (Abschnitt 3). Kürzere Dauer bringt hier kaum Sicherheit, aber spürbar mehr Reibung.
- **Entzug:** Adresse aus der Policy streichen verhindert neue Logins; eine bestehende Sitzung läuft bis zu ihrem Ende weiter, außer der PO widerruft sie (Zero Trust › Benutzer › Sitzungen widerrufen, **zu prüfen**).

### 3. Folgen für die App auf dem iPhone (Kern)
**Wie oft kommt der Login?** Im Browser (Safari) beim ersten Öffnen und danach höchstens einmal im Monat. In der **Homescreen-App** zusätzlich einmal nach dem Anlegen, weil sie einen eigenen Cookie-Speicher hat (ob iOS beim Anlegen Cookies aus Safari übernimmt: **zu prüfen**, H4). Danach sieht man den Login in der Homescreen-App **praktisch nie** – und das ist das eigentliche Problem (siehe „Ablauf der Sitzung“).

**Login im Homescreen-Modus:** Access leitet beim Aufruf ohne gültige Sitzung per 302 auf `https://<team>.cloudflareaccess.com/…` um und nach dem Code zurück auf die App (Cookie `CF_Authorization` je Hostname). In einer Standalone-Web-App zeigt iOS eine fremde Seite, auf die per Weiterleitung navigiert wird, in der App mit eingeblendeter Browserleiste an und kehrt nach der Rückleitung in den App-Modus zurück (**zu prüfen**, H5). Risiko: Beim Wechsel in die Mail-App, um den Code abzulesen, kann iOS die Homescreen-App neu laden und den Login-Schritt verlieren (**zu prüfen**, H5). Ausweg: Code per Kopieren/Einfügen oder per automatischem Vorschlag der Tastatur (**zu prüfen**). Für Montag deshalb empfehlen: **in Safari öffnen**, Homescreen optional.

**Installation, Manifest, Symbole, `sw.js`:** Erst nach dem Login ist die Seite sichtbar; „Zum Home-Bildschirm“ lädt `manifest.webmanifest` und `apple-touch-icon` vom selben Ursprung mit den Cookies dieser Safari-Sitzung (`<link rel="manifest">` ohne `crossorigin`, gleicher Ursprung → Cookies werden mitgeschickt, **zu prüfen**, H7). Scheitert es (graues Ersatzsymbol, falscher Name), ist der begrenzte Notbehelf ein Bypass nur für `/manifest.webmanifest` und `/icons/*` (enthält keine Inhalte). Der Service Worker wird nach dem Login aus derselben Sitzung registriert; `cache.addAll` im `install` lädt mit Cookies (gleicher Ursprung).

**Ablauf der Sitzung bei Start ohne Netz oder mit Netz** (Code gelesen: `src/sw/strategy.ts`, `src/sw/sw.ts`, `src/platform/serviceWorker.ts`, `src/catalog/httpCatalogRepository.ts`, `src/catalog/offlineCatalogRepository.ts`, `src/app/catalog/CatalogProvider.tsx`):

| Vorgang | Verhalten heute mit abgelaufener Sitzung | Folge |
|---|---|---|
| Start der App (Navigation) | Service Worker antwortet **aus dem Cache** (`classify` → `shell`), Access wird nicht gefragt | App startet normal, offline wie online. **Kein Login-Hinweis** |
| Katalog aus IndexedDB | lokal, ohne Netz | gespeicherter Katalog wird angezeigt (NFR-12 bleibt erfüllt) |
| Update-Prüfung `sw.js` (Browser bei Navigation, `checkForUpdate()` beim Vordergrund) | Access antwortet mit 302 auf einen fremden Ursprung; Service-Worker-Skripte dürfen nicht umgeleitet werden → Aktualisierung scheitert (nach Spezifikation; iOS **zu prüfen**, H6). `checkForUpdate` fängt den Fehler still ab | **neue App-Versionen kommen nicht an**, kein Hinweis |
| Katalog-Hintergrundprüfung `check()` | `fetch` folgt der 302 auf `<team>.cloudflareaccess.com`; das scheitert an CSP `connect-src 'self'` bzw. fehlendem CORS → `TypeError` → `CatalogLoadError('network')` → `CheckOutcome 'offline'` | **falscher Hinweis „Offline“**, obwohl Netz da ist |
| Variante: Access antwortet bei `fetch` mit 401/403 statt 302 (**zu prüfen**, H6) | `CatalogLoadError('http')` → `'failed'` | Hinweis „Fehler beim Aktualisieren“, ebenfalls irreführend |
| Variante: Login-Seite kommt mit 200 als HTML | `JSON.parse` scheitert → `'format'` → `'failed'` | wie oben |
| Erster Start ohne gespeicherten Katalog (Speicher von iOS gelöscht, Shell aber im Cache) | `open()` wirft `network` | Fehlermeldung „keine Verbindung“ (US-001 AK-5), obwohl Netz da ist; „Erneut versuchen“ hilft nicht |

- **Offline-Daten sind sicher:** Gespeichert wird nur ein vollständig gelesener Text, der `parseCatalog` besteht (`OfflineFirstCatalogRepository.check()` schreibt erst danach, NFR-13). Eine Login-Seite, eine Weiterleitung oder ein 401 kann den gespeicherten Katalog nie überschreiben oder beschädigen. Belegt durch den Code; ein Test mit HTML-Antwort ist im Story-Vorschlag enthalten.
- **Risiko:** Mit Service Worker läuft die Sitzung **unbemerkt** ab. Die App bleibt dann auf dem alten App- und Katalogstand stehen und meldet „Offline“. Erst wenn der Cache fehlt (iOS räumt auf, App neu angelegt) kommt der Login. Bei 1 Monat Sitzungsdauer betrifft das höchstens Geräte, die einen Monat lang nicht neu angemeldet wurden – für Montag unkritisch, auf Dauer zu beheben.
- **Release 0.1.0** (heute Produktion, ohne Service Worker) hat das Problem nicht: Jede Navigation geht ans Netz, Access zeigt den Login. Das Problem entsteht mit Release 2 in Produktion.

**Story-Vorschlag US-020 „Anmeldung nötig erkennen“** (nach Annahme dieses ADR als Story mit AK anlegen, Größe S–M, `fullstack-dev`):
- `src/catalog/httpCatalogRepository.ts`: Katalog mit `redirect: 'manual'` laden; Antwort `type === 'opaqueredirect'`, Status 401/403 oder `Content-Type` `text/html` → neue Fehlerart `CatalogLoadError('auth')`. Nie gespeichert (wie heute).
- `src/catalog/offlineCatalogRepository.ts`: `CheckOutcome` um `{ kind: 'auth' }` erweitern; `open()` ohne Speicher wirft `auth`.
- `src/app/catalog/`: `SyncStatus` um `'auth'`; Hinweis „Anmeldung nötig“ mit Schaltfläche „Anmelden“ statt „Offline“ (Texte über die Kataloge DE/FR, ADR-0003); Erststart-Fehlermeldung mit „Anmelden“ statt „Erneut versuchen“.
- Die Schaltfläche navigiert auf eine Adresse, die der Service Worker **nicht** aus dem Cache beantwortet (z. B. `./login.html`, in `classify` als `passthrough` und aus der Precache-Liste ausgenommen), damit die Navigation bei Access ankommt; die Seite leitet nach erfolgreichem Laden per `location.replace('./')` zurück. Alternative **zu prüfen**: ein Login-Endpunkt von Access auf der eigenen Domain (`/cdn-cgi/access/login`).
- `src/platform/serviceWorker.ts`: unverändert; die App-Aktualisierung kommt nach dem erneuten Login von selbst.
- Tests: Unit (alle drei Antwortarten → `auth`, gespeicherter Stand unverändert), E2E mit dem steuerbaren Testserver (302 auf fremden Ursprung, 401, HTML 200) in Chromium und WebKit; Handtest H8.

### 4. ADR-0008, Vision, NFR, Qualitätsziele
- **Widerspruch, den der PO entscheiden muss:**
  - ADR-0008: „Öffentlich erreichbar“. Wird dieser ADR angenommen, ersetzt er **diesen Teil** von ADR-0008 (Konsequenz „öffentlich erreichbar … Vorschau-Adressen öffentlich“ und `docs/manual/hosting-cloudflare.md` Abschnitt 6). Hosting, Header und Cache-Regeln von ADR-0008 bleiben. Ein weiterer ADR ist nicht nötig; ADR-0008 bekommt den Hinweis „Zugang: ergänzt durch ADR-0012“.
  - Vision, Nicht-Ziele: „Nutzerkonten, Anmeldung, persönliche Daten“. Access ist eine **Anmeldung vor der App**, kein Konto **in** der App; die App selbst bleibt ohne Konten und speichert nichts Persönliches. Trotzdem ist es eine Anmeldung. Vorschlag: Nicht-Ziel präzisieren zu „Nutzerkonten und Anmeldung **in der App**, persönliche Daten in der App“ und Randbedingung ergänzen „Zugang zur Testphase per Cloudflare Access (ADR-0012)“.
  - Vision, Rechtliches: „DSGVO nicht relevant, weil keine personenbezogenen Daten verarbeitet werden“ und F-03 „keine Konten“: Mit Access verarbeitet Cloudflare im Auftrag des PO E-Mail-Adressen und Anmeldeprotokolle (personenbezogene Daten). Die Aussage stimmt dann nicht mehr. Ob dafür ein Hinweis an die Teilnehmenden und der Auftragsverarbeitungsvertrag von Cloudflare genügen, ist eine Frage für den PO (keine Rechtsberatung durch das Team). NFR-04 (Datenschutz) war gestrichen; ggf. wieder aufnehmen.
- Qualitätsziel 3 (Sicherheit): verbessert (kein ungewollter Zugriff), keine neue Abhängigkeit, kein eigener Sicherheitscode. Zuverlässigkeit: bis US-020 ein falscher „Offline“-Hinweis nach Sitzungsablauf; NFR-13 bleibt erfüllt.

### 5. Kosten und Folgen für Auslieferung und Tests
- **Kosten:** Zero-Trust-Free-Plan, bis 50 Nutzer kostenlos (**zu prüfen**, auch ob beim Einrichten eine Zahlungsart hinterlegt werden muss). Jede Person, die sich anmeldet, belegt einen Platz; bei mehr als 50 Teilnehmenden reicht der Free-Plan nicht (Plätze lassen sich nach der Präsentation wieder freigeben, **zu prüfen**).
- **Team-Name:** Die Login-Seite läuft unter `<team>.cloudflareaccess.com` und ist für alle sichtbar; neutralen Namen wählen, der zur App passt.
- **Auslieferung (Wrangler Direct Upload vom Mac, später Actions):** unverändert. Wrangler spricht die Cloudflare-API, nicht die geschützte Adresse.
- **Rauchtest `scripts/deploy/smoke.sh`:** scheitert gegen eine geschützte Adresse (Status 302 statt 200). Bewertung:
  - **Service Token (empfohlen):** In Zero Trust ein Service Token anlegen, in der Access-Anwendung eine zweite Policy „Service Auth“ nur für dieses Token. `smoke.sh` schickt, wenn gesetzt, die Header `CF-Access-Client-Id` und `CF-Access-Client-Secret` aus Umgebungsvariablen (z. B. `SMOKE_ACCESS_CLIENT_ID`, `SMOKE_ACCESS_CLIENT_SECRET`; auf dem Mac aus dem Schlüsselbund, in Actions als Secret, nie im Repository; `.env.example` nur mit Platzhaltern). Gültigkeit des Tokens begrenzen (Auswahl **zu prüfen**), Ablaufdatum in `docs/manual/hosting-cloudflare.md`. Änderung an `smoke.sh` ist eine Aufgabe in US-020 oder einer eigenen kleinen Story.
  - Bypass nur für die geprüften Pfade (`/`, `/sw.js`, `/data/catalog.json`): verworfen, das wäre die ganze App ohne Schutz.
  - Bis dahin: Nach einer Auslieferung prüft der PO die Adresse im angemeldeten Browser; der Rauchtest wird übersprungen und das im Auslieferungsbericht vermerkt.
- **E2E-Tests:** laufen lokal gegen den eigenen Testserver (`playwright.config.ts`, `baseURL` localhost) und sind **unverändert**. Neue E2E-Fälle für „Anmeldung nötig“ kommen mit US-020.
- **Handtests auf der Vorschau:** Vor jedem Handtest einmal in Safari und in der Homescreen-App der Vorschau anmelden. Jede Hash-Adresse ist ein eigener Hostname mit eigenem Cookie; dank globaler Sitzung sollte der zweite Login ohne neuen Code gehen (**zu prüfen**, H3). Offline-Handtests (Flugmodus) sind nicht betroffen, solange die Sitzung gültig ist.

### 6. Weg bis Montag und Weg zur Dauerlösung
**Bis Montag (nur Dashboard, kein Code, keine Auslieferung):**
1. PO entscheidet diesen ADR (mindestens Z1, Sitzungsdauer, Vision/DSGVO-Frage). Die E-Mail-Adressen der Teilnehmenden hat er bereits; er trägt sie selbst im Dashboard ein.
2. PO richtet nach der Anleitung unten ein, zuerst nur die Vorschauen, prüft H1–H3 mit seiner eigenen Adresse; dann die Produktion.
3. Einladung mit Link und kurzem Hinweis verschicken: „Beim ersten Öffnen fragt die Seite nach deiner E-Mail-Adresse und schickt einen Code. Bitte vor dem Termin einmal öffnen.“ So landen Code-Mails nicht erst während der Präsentation (Spam-Ordner, Verzögerung).
4. Am Termin: das Gerät des PO ist vorher angemeldet. **Notfall:** Klappt der Login bei Teilnehmenden nicht, kann der PO die Anwendung für die Produktion in etwa einer Minute deaktivieren bzw. die Produktionsdomain aus der Anwendung entfernen; dann ist die App wieder öffentlich wie heute (Wirkungsdauer **zu prüfen**).

**Danach (Dauerlösung):** US-020 „Anmeldung nötig erkennen“ samt Service Token für den Rauchtest; Vision und F-03 nach Entscheidung des PO anpassen; ADR-0008 mit Verweis versehen; `docs/manual/hosting-cloudflare.md` Abschnitt 6 und `docs/manual/bedienung.md` (Login-Schritt) aktualisieren; arc42 Verteilungssicht ergänzen (Access vor Pages). Release 2 mit Service Worker erst nach US-020 in Produktion, oder bewusst mit dem bekannten Einschränkungshinweis in den Release Notes (Entscheidung PO).

## Konsequenzen
- Fremde erreichen weder Produktion noch Vorschauen; Teilnehmende melden sich einmal mit E-Mail-Code an. Kein Code und keine Abhängigkeit kommen hinzu; der Schutz ist ohne Auslieferung ein- und ausschaltbar.
- Der PO verwaltet eine Liste von E-Mail-Adressen bei Cloudflare; damit werden personenbezogene Daten verarbeitet (Vision/DSGVO, Entscheidung PO).
- Mit Service Worker (Release 2) läuft eine abgelaufene Sitzung unbemerkt ab: keine App-Updates, falscher „Offline“-Hinweis, gespeicherter Katalog bleibt aber unversehrt. Behebung durch US-020.
- Der Rauchtest braucht ein Service Token (neues Secret außerhalb des Repositorys) oder entfällt bis dahin.
- Eine spätere öffentliche Freigabe ist ein Klick (Anwendung löschen); die App bleibt hosting-neutral.

## Handtests (vor und nach der Einrichtung)
| Nr. | Prüfung | klärt |
|---|---|---|
| H1 | Privates Safari-Fenster (Mac oder iPhone), Produktion öffnen → Login-Seite; Adresse **nicht** auf der Liste → kein Zugang; Adresse auf der Liste → Code kommt, App erscheint | Policy, One-time PIN |
| H2 | Gleiches mit Branch-Alias `<branch>.<projekt>.pages.dev` und einer **alten Hash-Adresse** aus der Deployment-Liste; danach `curl -I` auf alle drei Adressen und auf `/data/catalog.json` → 302 auf `*.cloudflareaccess.com`, nie 200 | Lücken, Antwortart |
| H3 | Nach Login auf Produktion die Vorschau öffnen: neuer Code nötig oder nicht? | globale Sitzung |
| H4 | iPhone: in Safari anmelden, dann „Zum Home-Bildschirm“, Homescreen-App starten: erneuter Login nötig? | Cookie-Speicher der Homescreen-App |
| H5 | Login in der Homescreen-App: Weiterleitung, Wechsel in Mail-App zum Code, zurück, Code eingeben → App im Vollbildmodus? | Standalone-Login |
| H6 | Sitzung abgelaufen simulieren (Access › Sitzungen widerrufen oder Anwendung kurz auf 15 min), Homescreen-App mit Netz starten: startet sie aus dem Cache? Hinweis „Offline“? Kommt eine neue Version an? | Abschnitt 3, Antwortart bei `fetch` |
| H7 | Symbol und Name der Homescreen-App nach Installation hinter Access korrekt? | Manifest und Icons |
| H8 | (nach US-020) wie H6: Hinweis „Anmeldung nötig“, „Anmelden“ führt zum Login und zurück, danach aktueller Stand | US-020 |
| H9 | Notfall-Abschaltung: Produktionsdomain entfernen → nach wie vielen Sekunden öffentlich? Wieder hinzufügen | Rückfall am Montag |

## Ergebnisse der Einrichtung (2026-12-15)
- Eingerichtet vom PO: Zero Trust mit One-time PIN war bereits vorhanden. Der Pages-Schalter „Access policy“ legte die Anwendung „werkstoffkompass - Cloudflare Pages“ an. Die Policy wurde auf die E-Mail-Liste umgestellt. Die Produktion wurde als **zweiter Public hostname in derselben Anwendung** ergänzt (Subdomain leer, Domain `<projekt>.pages.dev`). Die Oberfläche erlaubt bis zu 50 Ziele je Anwendung, damit ist der Weg aus Schritt E bestätigt.
- **H1 (teilweise):** Anmeldung mit E-Mail-Code auf der Vorschau am iPhone erfolgreich. Gegenprobe mit einer Adresse, die nicht auf der Liste steht: offen.
- **H2:** Ohne Anmeldung antworten Produktion, Branch-Alias und eine alte Hash-Adresse sowie `/data/catalog.json` und `/manifest.webmanifest` der Produktion mit 302 auf `<team>.cloudflareaccess.com/cdn-cgi/access/login/<host>`. Geprüft per `curl` aus der Arbeitsumgebung.
- **H3:** Nach der Anmeldung auf der Vorschau öffnete das iPhone die Produktion ohne neuen Code (globale Sitzung). Beobachtung des PO, der Ablauf über die Weiterleitung ist plausibel, aber nicht einzeln belegt.
- **H9:** Nach dem Entfernen des Produktionsziels war die Produktion beim ersten Abruf wieder öffentlich (200), wenige Sekunden nach dem Speichern. Die Vorschau blieb geschützt. Nach dem erneuten Hinzufügen war die Produktion beim ersten Abruf wieder geschützt (302).
- **H7 (2026-12-16):** Beim Hinzufügen zum Home-Bildschirm zeigte iOS ein Ersatzsymbol (Buchstabe „W“ aus dem Kurznamen), weil `/icons/apple-touch-icon-180.png` und `/manifest.webmanifest` ohne Anmeldung mit 302 auf die Anmeldeseite antworteten. Abhilfe wie oben vorgesehen: Bypass nur für `/icons/*` und `/manifest.webmanifest` (Access „Public path overrides“), freigegeben vom PO am 2026-12-16 als Ausnahme von der Sperre. Eingerichtet und geprüft am 2026-12-16 (Produktion und Vorschauen): `/icons/*` und `/manifest.webmanifest` antworten ohne Anmeldung mit 200; `/`, `/index.html`, `/data/catalog.json`, `/sw.js` und Pfadtricks wie `/icons/../index.html` weiter mit 302.
- Offen: H1-Gegenprobe, H4–H6 (Homescreen-App), Sitzungsdauer der Anwendung bestätigen.

## Schritte für den PO im Cloudflare-Dashboard (freigegeben am 2026-12-15)

> **Freigegeben am 2026-12-15.** Stand der Einrichtung siehe `docs/plan/STATUS.md`. Menünamen können abweichen (Cloudflare ändert sie oft); suche dann den sinngemäß gleichen Punkt. Dauer: etwa 30 Minuten.

**A. Zero Trust einmal aktivieren**
1. Auf https://dash.cloudflare.com anmelden.
2. Links „Zero Trust“ öffnen. Beim ersten Mal fragt Cloudflare nach einem **Team-Namen**: einen neutralen Namen wählen, er erscheint in der Login-Adresse `<team>.cloudflareaccess.com`.
3. Den kostenlosen Plan („Free“) wählen. Falls nach einer Zahlungsart gefragt wird: Das ist beim Free-Plan teils so (zu prüfen); es fallen bis 50 Personen keine Kosten an.
4. Unter Einstellungen › Authentifizierung prüfen, dass „One-time PIN“ als Login-Methode vorhanden ist (sonst „Hinzufügen“ › „One-time PIN“). Keine weitere Methode hinzufügen.
5. Unter Einstellungen › Authentifizierung die globale Sitzungsdauer auf **1 Monat** stellen.

**B. Vorschauen schützen**
1. Zurück ins normale Dashboard: Workers & Pages › Projekt `werkstoffkompass` › Einstellungen.
2. „Access policy“ bzw. „Enable access policy“ einschalten. Cloudflare legt dabei eine Access-Anwendung an.
3. Auf „Manage“ bzw. „Edit“ an dieser Einstellung klicken; du landest in Zero Trust bei der neuen Anwendung.

**C. Wer hinein darf**
1. In der Anwendung den Reiter „Policies“ öffnen und die vorhandene Policy bearbeiten (oder neue anlegen): Aktion **Allow**, Name z. B. „Eingeladene“.
2. Regel „Include“ › „Emails“ und die E-Mail-Adressen eintragen: deine eigene zuerst, dann die der Teilnehmenden. Die Adressen nur hier eintragen, nicht an das Team schicken. **Nicht** „Everyone“ wählen.
3. Andere Regeln (z. B. „Mitglieder des Kontos“) aus der Policy entfernen.
4. Unter „Login methods“ nur „One-time PIN“ anhaken und „Instant Auth“ (Auswahlseite überspringen) einschalten.
5. Sitzungsdauer der Anwendung („Session Duration“) auf **1 Monat**.
6. Speichern.

**D. Test mit der Vorschau** (H1–H3 mit deiner Adresse)
1. Auf dem iPhone ein privates Safari-Fenster öffnen, die Vorschau-Adresse eingeben.
2. Es erscheint eine Cloudflare-Seite: deine E-Mail-Adresse eingeben, Code aus der Mail eintippen → die App erscheint.
3. Mit einer Adresse, die nicht auf der Liste steht: kein Zugang.

**E. Produktion schützen**
1. In Zero Trust › Access › Applications die Anwendung öffnen und „Edit“ wählen.
2. Bei den Zielen bzw. „Application domain“ ein zweites Ziel hinzufügen: Subdomain `werkstoffkompass`, Domain `pages.dev`, **ohne** `*`. Gibt es kein „Hinzufügen“, nach der Herstelleranleitung im Feld „Subdomain“ den `*` löschen, speichern (ggf. Namen der Anwendung ändern, falls eine Fehlermeldung kommt), danach in Schritt B den Schalter erneut setzen und Schritt C für die neue Anwendung wiederholen.
3. Speichern. Im privaten Fenster `https://<projekt>.pages.dev` öffnen: Login-Seite muss kommen.
4. Gib dem Supervisor Bescheid; er trägt die Ergebnisse von H1–H9 hier und in `docs/plan/STATUS.md` ein.

**F. Notfall am Präsentationstag**
1. Zero Trust › Access › Applications › die Anwendung › Edit › das Ziel `<projekt>.pages.dev` entfernen und speichern. Die Produktion ist dann wieder öffentlich wie heute.
2. Nach der Präsentation wieder hinzufügen.

**G. Personen später hinzufügen oder entfernen**
- Policy bearbeiten (Schritt C), Adresse ergänzen oder streichen, speichern. Wer gestrichen wird und noch angemeldet ist: in Zero Trust unter Benutzer die Sitzung widerrufen (zu prüfen).
