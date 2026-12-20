# Handtest auf dem iPhone (Checkliste für den Product Owner)

Dauer: ca. 10 Minuten für Abschnitte 1 bis 8, zusätzlich ca. 30 Minuten für Abschnitte 9 bis 17 (Release 2, Pflicht für US-005 bis US-008) und ca. 20 Minuten für Abschnitt 18 (Anmeldung nötig, US-020; erst nach der Sperre bis 2026-12-21, 13:00). Zweck: Prüfung auf einem echten iPhone mit Safari (ADR-0006). Die automatischen Tests laufen lokal nur mit Chromium; WebKit/VoiceOver sind damit nicht nachgewiesen (NFR-08).

**Vorbereitung**
- iPhone mit aktueller iOS-Version (zusätzlich, falls vorhanden: ein Gerät mit der vorherigen Hauptversion).
- Adresse der Test-Installation (Vorschau/Release-Kandidat): `__________________`
- Stand/Commit: `__________________` · Datum: `__________` · Gerät/iOS: `__________________`
- Zu Beginn in Safari: Website-Daten der Adresse löschen (Einstellungen › Safari › Erweitert › Website-Daten), damit frisch geladen wird.

Ergebnis je Punkt: ✅ in Ordnung · ❌ Fehler (kurz notieren, möglichst mit Bildschirmfoto) · ➖ nicht umgesetzt/nicht prüfbar.

Hinweis: Punkte zu US-002, US-003, US-004 und (Abschnitte 8 bis 18) Release 2 sind aufgenommen, auch wenn die Story zum Prüfzeitpunkt noch nicht umgesetzt ist. Dann ➖ eintragen.

## 1. Start im Browser und Katalog (US-001)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 1.1 | Adresse in Safari öffnen (WLAN) | Kurz „Katalog wird geladen …“, danach die Liste; keine leere Seite | |
| 1.2 | Liste ansehen | Eintrag zeigt Werkstoffnummer, Kurzname, Werkstoffgruppe; sonst nichts | |
| 1.3 | Reihenfolge | Erst Stähle, dann nichtrostende Stähle, dann Aluminium; innerhalb der Gruppe aufsteigend nach Nummer (z. B. 1.0038 vor 1.0402) | |
| 1.4 | Ganze Liste durchscrollen | Alle Einträge erreichbar (41 im Demokatalog), jeder nur einmal; kein seitliches Wischen/Verschieben der Seite | |
| 1.5 | Hochformat und Querformat | Kein horizontales Scrollen, kein abgeschnittener Text, Notch/Home-Balken verdecken nichts | |
| 1.6 | Einträge mit Daumen antippen (auch mit Handschuh, falls vorhanden) | Treffsicher, kein Vertippen auf Nachbareintrag | |
| 1.7 | Eintrag antippen | Detailansicht dieses Werkstoffs öffnet sich (US-003) | |
| 1.8 | Website-Daten löschen, Flugmodus an, Seite neu laden | Verständliche Fehlermeldung und Schaltfläche „Erneut versuchen“, keine leere Liste | |
| 1.9 | Flugmodus aus, „Erneut versuchen“ antippen | Fehlermeldung verschwindet, Liste erscheint | |
| 1.10 | Mobilfunk statt WLAN, Seite frisch laden | Liste in ca. 3 Sekunden sichtbar | |

## 2. Homescreen-App
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 2.1 | Teilen › „Zum Home-Bildschirm“ | Name „Werkstoffe“ vorgeschlagen, App-Symbol ist erkennbar (kein graues Standardsymbol) | |
| 2.2 | App vom Homescreen starten | Öffnet ohne Safari-Leiste (Vollbild), Statusleiste lesbar, Liste erscheint | |
| 2.3 | App beenden (App-Umschalter) und neu starten | Startet wieder korrekt, Liste erscheint | |
| 2.4 | Einen Werkstoff antippen (US-003) | Detailansicht mit sichtbarer Zurück-Schaltfläche der App (mind. Daumengröße) | |
| 2.5 | Zurück-Schaltfläche und Zurück-Wischgeste vom linken Rand | Zurück zur Übersicht; Suche, Filter und Scrollposition bleiben erhalten (US-003 AK-4) | |
| 2.6 | Flugmodus an, App neu starten **ohne** vorherigen Besuch (nach Löschen der Website-Daten) | Fehlermeldung mit „Erneut versuchen“; mit vorherigem Besuch siehe Abschnitt 9 (Offline) | |

## 3. VoiceOver (Einstellungen › Bedienungshilfen › VoiceOver)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 3.1 | Ladevorgang bei eingeschaltetem VoiceOver (Seite neu laden) | „Katalog wird geladen“ wird angesagt | |
| 3.2 | Mit Wischen nach rechts durch die Liste | Jeder Eintrag ist **ein** Element und wird als Ganzes vorgelesen: Nummer, Kurzname, Gruppe; als Link/Taste erkennbar | |
| 3.3 | Eintrag per Doppeltippen öffnen | Detailansicht öffnet; VoiceOver-Fokus liegt sinnvoll am Anfang der Ansicht | |
| 3.4 | Fehlerfall (Flugmodus) | Fehlermeldung wird automatisch angesagt; „Erneut versuchen“ ist erreichbar | |
| 3.5 | Nach „Erneut versuchen“ (Befund aus Test: Fokus geht ins Leere) | Notieren, wo der VoiceOver-Fokus nach dem Erfolg steht (erwartet: in der Liste/am Seitenanfang, nicht „verloren“) | |
| 3.6 | Rotor › Überschriften / Links | Überschrift „Werkstoffe“ und alle Einträge als Links auffindbar | |
| 3.7 | Suche und Filter (US-002) | Suchfeld und Filter sind beschriftet; nach Eingabe wird die Trefferzahl angesagt, auch bei 0 Treffern | |
| 3.8 | Detailtabelle (US-003) | Elementtabelle wird als Tabelle mit Spaltenköpfen vorgelesen (Symbol, Name, Gehalt) | |
| 3.9 | Sprachumschalter (US-004) | Hat eine verständliche Bezeichnung und ist bedienbar | |
| 3.10 | Aussprache nach Sprachwechsel (US-004) | Französische Texte werden mit französischer Stimme gelesen, deutsche mit deutscher | |

## 4. Dunkelmodus (Einstellungen › Anzeige & Helligkeit › Dunkel)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 4.1 | App im Browser und als Homescreen-App öffnen | Dunkler Hintergrund, heller Text, keine weißen Flächen oder Aufblitzen beim Start | |
| 4.2 | Liste, Gruppenbeschriftung, Fehlermeldung (Flugmodus) | Alles gut lesbar, Fehlermeldung und Schaltfläche klar erkennbar | |
| 4.3 | Detailansicht und Tabelle (US-003), Suche/Filter (US-002) | Lesbar, Rahmen und Auswahlzustände erkennbar | |
| 4.4 | Während die App offen ist auf Hell umschalten (Kontrollzentrum) | App folgt sofort, ohne Neuladen | |
| 4.5 | Bei hellem Modus bei Sonnenlicht/hoher Helligkeit | Text bleibt lesbar | |

## 5. Französisch (US-004)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 5.1 | Gerätesprache auf Französisch (Schweiz) stellen, Website-Daten löschen, App neu öffnen | App erscheint auf Französisch (erste Öffnung) | |
| 5.2 | Sprachumschalter auf Deutsch | Alle Texte wechseln sofort, ohne Neuladen; auch Gruppen, Elementnamen, Hinweise | |
| 5.3 | Wieder auf Französisch, App schließen, neu öffnen | Bleibt Französisch, unabhängig von der Gerätesprache | |
| 5.4 | Zahlen in Detailansicht und Trefferzahl | Französisches Format (Dezimalkomma, geschützte Leerzeichen, wo üblich) | |
| 5.5 | Kein deutscher Restext | Nirgends (auch Fehlermeldung, „Katalog ist leer“, „Werkstoff nicht gefunden“, Demodaten-Hinweis) | |
| 5.6 | Texte länger als Deutsch | Nichts abgeschnitten, kein seitliches Scrollen bei 320–430 px | |
| 5.7 | Private Browsing (Speicher gesperrt) | Sprachwechsel funktioniert für die Sitzung, keine Fehlermeldung | |
| 5.8 | Sprachumschalter in jeder Ansicht | Erreichbar, beschriftet, daumengroß | |

## 6. Suche und Details (US-002, US-003)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 6.1 | Suche `14301` und `1.4301` | Gleiche Treffer; `x5crni1810` findet X5CrNi18-10 | |
| 6.2 | Suchfeld mit Tastatur | Tastatur verdeckt Liste/Treffer nicht dauerhaft; Seite zoomt beim Antippen nicht von selbst | |
| 6.3 | Filter Werkstoffgruppe, dann Legierungselement | Liste passt sich sofort an; nur vorkommende Werte wählbar; beide zusammen = UND | |
| 6.4 | Suche ohne Treffer (z. B. `zzzz`) | „Keine Treffer“ mit Schaltfläche zum Zurücksetzen; danach volle Liste | |
| 6.5 | Suche leeren / Filter einzeln entfernen | Liste wird wieder größer | |
| 6.6 | Detailansicht öffnen | Nummer, Kurzname, Gruppe, Norm, Vergleichsbezeichnungen (falls vorhanden), Elementtabelle in Katalogreihenfolge | |
| 6.7 | Gehalt „max.“, „min.–max.“ und „Rest“ (Fe, Al) | Verständlich und richtig dargestellt | |
| 6.8 | Quelle und Hinweis „Demodaten ohne Gewähr“ | Sichtbar | |
| 6.9 | Detailansicht in Safari neu laden / Adresse direkt öffnen | Derselbe Werkstoff erscheint | |
| 6.10 | Unbekannte Werkstoff-Adresse (Ende der Adresse ändern) | „Werkstoff nicht gefunden“ mit Schaltfläche zur Übersicht | |

## 7. Allgemeiner Eindruck
| # | Prüfpunkt | Ergebnis |
|---|---|---|
| 7.1 | Text mit größter dynamischer Schriftgröße (Einstellungen › Anzeige › Textgröße) bleibt benutzbar | |
| 7.2 | Reaktion fühlt sich flott an (Scrollen, Antippen, Suchen) | |
| 7.3 | Etwas Unverständliches, Fehlendes oder Störendes? (Freitext) | |

## 8. Release 2, Schritt 1 (US-014, US-017)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 8.1 | Safari: Werkstoff öffnen, dann Tab-Übersicht (Tabs-Symbol) ansehen | Tab trägt den Titel „<Nummer> <Kurzname> – Werkstoffkompass“, z. B. „1.4301 X5CrNi18-10 – Werkstoffkompass“ | |
| 8.2 | Safari: Verlauf (Lesezeichen-Symbol › Verlauf) nach Besuch von Übersicht und zwei Werkstoffen | Einträge sind unterscheidbar: „Werkstoffübersicht – Werkstoffkompass“ und je Werkstoff Nummer und Kurzname | |
| 8.3 | Unbekannte Werkstoff-Adresse öffnen (Ende der Adresse ändern) | Titel „Werkstoff nicht gefunden – Werkstoffkompass“ | |
| 8.4 | Sprache auf Französisch umschalten, Tab-Übersicht ansehen | Titel französisch („Liste des matériaux – Werkstoffkompass“, „Matériau introuvable – Werkstoffkompass“); Nummer und Kurzname unverändert | |
| 8.5 | VoiceOver an, von Übersicht zu einem Werkstoff wechseln | Beim Seitenwechsel wird der neue Titel bzw. die Überschrift angesagt; Notieren, was genau gesprochen wird | |
| 8.6 | Homescreen-App: App-Umschalter ansehen | Zeigt den App-Namen; der Seitentitel ist dort kaum sichtbar (nur Sichtprüfung, kein Befund erwartet) | |
| 8.7 | Altes Homescreen-Symbol löschen, App neu hinzufügen (Teilen › „Zum Home-Bildschirm“) | Symbol ist das bekannte Werkstoffkompass-Symbol, unverändert und nicht grau | |
| 8.8 | Kopfzeile bei schmalem Bildschirm (iPhone SE bzw. kleinste Breite, Hochformat) und größter Textgröße / Safari-Seitenzoom 200 % | Kopfzeile bricht um, nichts abgeschnitten, kein seitliches Scrollen (auch in Französisch) | |

Zu US-015 (Katalogprüfung beim Laden) und US-016 (Rückfall bei fehlenden Katalogtexten) gibt es im Normalfall keine Änderung an der Oberfläche und deshalb keinen eigenen Handtest. Die im Plan vorgesehenen Wegwerf-Vorschau-Branches entfallen, weil aus der Cloud nur der Arbeitsbranch gepusht werden kann; beide Stories sind durch E2E-Tests in Chromium und WebKit abgedeckt. Fehlt beim Handtest in Französisch ein Name, ist ein deutscher Text oder ein Kürzel (Symbol) zulässig, nie ein Text wie „group.steel“.

## 9. Release 2: Offline (US-005, US-006)
Voraussetzung für 9 bis 16: Safari **und** Homescreen-App, jeweils zuerst mit Netz geöffnet. Die Homescreen-App hat eigenen Speicher; dort den Erstbesuch getrennt durchführen.

| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 9.1 | Website-Daten löschen, Adresse in Safari mit Netz öffnen (Erstbesuch), Liste abwarten, einen Werkstoff öffnen (US-005 AK-5, US-006 AK-5) | Liste in ca. 3 Sekunden, Details öffnen sich; keine Fehlermeldung | |
| 9.2 | Flugmodus an, Safari-Tab schließen, Adresse neu öffnen (US-005 AK-1, US-006 AK-1) | Kopfzeile, Sprachumschalter **und** die vollständige Liste erscheinen, keine Browser-Fehlerseite, kein „Der Katalog konnte nicht geladen werden.“ | |
| 9.3 | Im Flugmodus mehrere Detailseiten öffnen und per „Zurück“ zurückkehren (US-006 AK-2) | Alle Details öffnen sich; Suche, Filter und Scrollposition bleiben erhalten | |
| 9.4 | Im Flugmodus eine Detailadresse direkt öffnen (Adresse mit `#/material/…` aus Verlauf oder Lesezeichen) (US-005 AK-2) | Derselbe Werkstoff erscheint | |
| 9.5 | Homescreen-App: mit Netz öffnen, beenden (App-Umschalter), Flugmodus an, App neu öffnen (US-005 AK-1, US-006 AK-1) | App und Katalog erscheinen wie in 9.2 | |
| 9.6 | Im Flugmodus Sprache wechseln, App beenden und neu öffnen (US-005 AK-1) | Sprachwahl bleibt, Liste erscheint | |
| 9.7 | Private Browsing (Speicher gesperrt), mit Netz öffnen (US-005 AK-3, US-006 AK-10) | App arbeitet wie in Release 1, keine Fehlermeldung | |
| 9.8 | Website-Daten löschen, Flugmodus an, App öffnen (kein gespeicherter Stand, vgl. 2.6) (US-006 AK-5) | Fehlermeldung mit „Erneut versuchen“; nach Netz und „Erneut versuchen“ erscheint die Liste | |

## 10. Release 2: Neuer Katalogstand im Hintergrund (US-008 AK-1 bis AK-4)
Vorbereitung: Test-Installation mit einem **älteren** Katalogstand öffnen. Danach die Installation mit einem geänderten Katalog (anderes Datum, mindestens ein Werkstoff mehr oder weniger) neu bereitstellen lassen.

| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 10.1 | Alte Version geöffnet lassen, Suchbegriff eingeben, Filter setzen, Liste ein Stück scrollen; App kurz verlassen und nach über einer Minute zurückkehren (US-008 AK-2) | Hinweis „Neuer Katalogstand verfügbar“ mit „Jetzt anzeigen“ erscheint; Liste, Suche, Filter und Scrollposition ändern sich **nicht**, die Liste springt nicht | |
| 10.2 | „Jetzt anzeigen“ antippen (US-008 AK-3) | Neuer Stand erscheint ohne Neuladen, Hinweis verschwindet, Suche bleibt; „Katalogstand“ zeigt das neue Datum | |
| 10.3 | Filterwert gesetzt, den der neue Katalog nicht mehr enthält, dann „Jetzt anzeigen“ (US-008 AK-3) | Dieser Filter wird zurückgesetzt, die Liste ist nicht unerklärt leer | |
| 10.4 | Detailansicht eines Werkstoffs offen, der im neuen Stand fehlt, dann „Jetzt anzeigen“ (US-008 AK-4) | „Werkstoff nicht gefunden“ mit Schaltfläche „Zur Übersicht“ | |
| 10.5 | Neuen Stand **nicht** übernehmen, App beenden und neu öffnen (US-008 AK-1) | Neuer Stand wird sofort angezeigt, ohne Hinweis | |
| 10.6 | Hinweis während Laden, Fehler oder leerem Katalog (US-008 AK-11) | Erscheint dort nicht | |

## 11. Release 2: Neue App-Version (US-008 AK-7 bis AK-9)
Vorbereitung: Alte Version öffnen, danach eine neue App-Version bereitstellen lassen (jede Auslieferung erzeugt eine).

| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 11.1 | Alte Version geöffnet lassen, App verlassen und nach über einer Minute zurückkehren (US-008 AK-7) | Hinweis „Neue Version verfügbar“ mit „Jetzt neu laden“; die App lädt nicht von selbst neu | |
| 11.2 | Sprache auf Französisch stellen, „Jetzt neu laden“ antippen (US-008 AK-8) | Neue Version startet, Sprache bleibt, Hinweis ist weg | |
| 11.3 | Erneut alte Version einrichten (Website-Daten löschen, alte Adresse öffnen), neue Version bereitstellen lassen, Hinweis erscheinen lassen, aber **ignorieren**; App im App-Umschalter wegwischen und neu öffnen (US-008 AK-9) | Neue Version ist aktiv, **ohne** dass „Jetzt neu laden“ angetippt wurde, und ohne Hinweis | |
| 11.4 | Erstbesuch nach Löschen der Website-Daten (US-008 AK-7) | **Kein** Hinweis „Neue Version verfügbar“ beim allerersten Öffnen | |
| 11.5 | Nach der Aktualisierung: Flugmodus an, App öffnen (US-005 AK-4) | Katalog erscheint weiterhin; eine App-Aktualisierung löscht den Katalog nicht | |

## 12. Release 2: „Auf Aktualisierung prüfen“ (US-008 AK-5, AK-6)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 12.1 | Übersicht mit Netz, „Auf Aktualisierung prüfen“ antippen | Kurz „Prüfe …“, danach „Katalog ist aktuell“; Schaltfläche daumengroß | |
| 12.2 | Flugmodus an, „Auf Aktualisierung prüfen“ antippen | Innerhalb von 10 Sekunden „Keine Verbindung“ | |
| 12.3 | Mit neuem Katalogstand auf dem Server, „Auf Aktualisierung prüfen“ antippen | „Neuer Katalogstand verfügbar“ mit „Jetzt anzeigen“ | |
| 12.4 | Nur wenn ein fehlerhafter Test-Katalog bereitgestellt wird | „Fehler beim Aktualisieren“ mit „Erneut versuchen“; die Liste bleibt unverändert | |

## 13. Release 2: Statuszeile „Katalogstand“ (US-007)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 13.1 | Übersicht mit Netz ansehen (US-007 AK-1) | Zeile „Katalogstand: <Datum>“, z. B. „Katalogstand: 9. Dezember 2026“; kein „undefined“ | |
| 13.2 | Sprache umschalten (US-007 AK-2) | Beschriftung und Datumsformat wechseln sofort ohne Neuladen | |
| 13.3 | Mit Netz (US-007 AK-5) | Kein Offline-Hinweis | |
| 13.4 | Flugmodus an, App verlassen und nach über einer Minute zurückkehren (oder „Auf Aktualisierung prüfen“ antippen) (US-007 AK-3) | „Offline – gespeicherter Stand“ erscheint; Bedienung bleibt möglich | |
| 13.5 | Flugmodus aus, App verlassen und zurückkehren (US-007 AK-4) | Hinweis verschwindet ohne Neuladen | |
| 13.6 | Katalog lädt, Fehlerfall, leerer Katalog (US-007 AK-6) | Keine Statuszeile | |

## 14. Release 2: Normsystem-Filter und Entsprechungen (US-010, US-009)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 14.1 | Filter „Normsystem“ in der Übersicht ansehen (US-010 AK-2, AK-9) | Beschriftet, daumengroß; Systeme alphabetisch, Namen unübersetzt, auch auf Französisch | |
| 14.2 | Ein System wählen, z. B. AISI (US-010 AK-1, AK-7) | Nur Werkstoffe mit Bezeichnung in diesem System; Trefferzahl wird angezeigt | |
| 14.3 | Suche, Werkstoffgruppe, Element und Normsystem kombinieren (US-010 AK-3) | Nur Werkstoffe, die alle Bedingungen erfüllen | |
| 14.4 | Normsystem wählen, Werkstoff öffnen, zurück; danach Adresse neu öffnen, auch aus der Homescreen-App (US-010 AK-4) | Filter, Suche und Scrollposition bleiben erhalten | |
| 14.5 | Zu enger Filter (US-010 AK-6) | „Keine Treffer“; „Suche und Filter zurücksetzen“ setzt auch das Normsystem zurück | |
| 14.6 | Detailseite eines Werkstoffs mit Vergleichsbezeichnungen, z. B. AISI 1045 (US-009 AK-1, AK-2) | Abschnitt „Entsprechungen in anderen Normen“ mit System und Bezeichnung getrennt und dem Hinweis „Näherung ohne Gewähr, keine Gleichwertigkeitsaussage.“ | |
| 14.7 | AISI 1045: „Weitere Werkstoffe mit der Bezeichnung AISI 1045“ (US-009 AK-4, AK-7) | Der andere Werkstoff als Link mit Nummer und Kurzname, daumengroß; der angezeigte Werkstoff fehlt in der Liste; Link öffnet dessen Details | |
| 14.8 | Werkstoff ohne Vergleichsbezeichnungen (US-009 AK-3) | Kein Abschnitt, keine Überschrift, kein Hinweis | |
| 14.9 | Werkstoff ohne weitere Werkstoffe mit gleicher Bezeichnung (US-009 AK-5) | Keine leere Liste, keine Überschrift „Weitere Werkstoffe …“ | |
| 14.10 | Auf Französisch umschalten (US-009 AK-9) | Überschrift, Hinweis und Beschriftungen übersetzt; Systemnamen, Bezeichnungen, Nummern und Kurznamen unverändert | |
| 14.11 | Flugmodus an, Detailseite öffnen (US-009 AK-11) | Abschnitt und Links unverändert | |

## 15. Release 2: VoiceOver (US-007, US-008, US-009, US-010)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 15.1 | Flugmodus an und aus, Hinweis „Offline – gespeicherter Stand“ (US-007 AK-7) | Änderung wird je Auslöser **einmal** höflich angesagt, der Fokus bewegt sich nicht; doppelte Ansage notieren | |
| 15.2 | „Auf Aktualisierung prüfen“ (US-008 AK-5) | Ergebnis („Katalog ist aktuell“, „Keine Verbindung“, „Neuer Katalogstand verfügbar“) wird **einmal** angesagt | |
| 15.3 | Hinweise „Neuer Katalogstand verfügbar“ und „Neue Version verfügbar“ erscheinen (US-008 AK-10) | Jeder Hinweis wird einmal angesagt; Schaltflächen sind erreichbar und bedienbar | |
| 15.4 | „Jetzt anzeigen“ per Doppeltippen (US-008 AK-3) | VoiceOver-Fokus liegt danach auf der Überschrift „Werkstoffe“, nicht „verloren“; Position notieren | |
| 15.5 | Detailseite, Rotor › Überschriften (US-009 AK-8) | Überschrift „Entsprechungen in anderen Normen“ auffindbar | |
| 15.6 | Listen in den Entsprechungen (US-009 AK-8) | Werden als Liste mit Anzahl der Einträge angesagt. Bekannte Eigenheit: Safari liest `ul` mit `list-style: none` unter Umständen nicht als Liste; notieren, falls die Anzahl fehlt | |
| 15.7 | `dt`/`dd`-Paare „System – Bezeichnung“ (US-009 AK-8) | Werden zusammenhängend vorgelesen, nicht als zwei lose Texte | |
| 15.8 | Links bei „Weitere Werkstoffe …“ (US-009 AK-8) | Jeder Link mit Nummer und Kurzname beschriftet; kein doppeltes Vorlesen desselben Links (doppelte Links notieren) | |
| 15.9 | Filter „Normsystem“ (US-010 AK-7, AK-9) | Beschriftet; Trefferzahl wird nach der Wahl angesagt, auch bei 0 | |

## 16. Release 2: Darstellung (US-007, US-008, US-009, US-010)
| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 16.1 | Kleinste Breite (iPhone SE bzw. 320 px) und größte Textgröße bzw. Seitenzoom 200 %: Übersicht mit Statuszeile, Hinweisen, „Auf Aktualisierung prüfen“, Normsystem-Filter (US-007 AK-8, US-008 AK-10, US-010 AK-9) | Nichts abgeschnitten, kein seitliches Scrollen, Bedienelemente daumengroß, Hinweise verdecken nichts | |
| 16.2 | Dasselbe auf der Detailseite mit „Entsprechungen“ (US-009 AK-10) | Kein seitliches Scrollen, lange Bezeichnungen brechen um | |
| 16.3 | Hell und Dunkel: Statuszeile, Hinweise, Meldungen, Entsprechungen (US-007 AK-7, US-008 AK-10) | Gut lesbar, Schaltflächen klar erkennbar | |
| 16.4 | Auf Französisch: Statuszeile, Hinweise, Meldungen, Entsprechungen (US-007 AK-9, US-008 AK-10) | Keine deutschen Resttexte (außer Katalogdaten) | |

## 17. Bekannte Grenze (zur Kenntnis, kein Prüfpunkt)
iOS kann gespeicherte Website-Daten nach längerer Nichtnutzung oder bei Speichermangel löschen. Dann lädt die App den Katalog beim nächsten Start mit Netz neu; ohne Netz erscheint die Fehlermeldung mit „Erneut versuchen“ (US-006 AK-5). Eine Garantie gegen das Löschen gibt es nicht.

## 18. Release 2: Anmeldung nötig (US-020, ADR-0012 H8)
Nicht vor Montag, 2026-12-21, 13:00: Das Widerrufen einer Sitzung ist eine Änderung bei Cloudflare. Vorher H4 bis H7 aus ADR-0012 beachten (Homescreen-App, Mail-Wechsel).

**Vorbereitung**
- Zielgerät: Homescreen-App **und** Safari, beide zuvor angemeldet und mindestens einmal mit Netz geöffnet (Katalog gespeichert).
- Die Vorschau muss die neue Version (mit US-020) enthalten. **Geräte mit der bisherigen Vorschau-Version** (älterer Service Worker) kommen mit abgelaufener Sitzung nicht von selbst heraus: Sie sehen weiter nur „Offline“ und der Weg zur Anmeldung fehlt. Deshalb **vor dem Widerruf** die Vorschau einmal mit gültiger Sitzung öffnen, bis „Neue Version verfügbar“ erscheint und mit „Jetzt neu laden“ übernommen ist (danach App beenden und neu öffnen). Ist es schon zu spät, die Homescreen-App löschen und neu hinzufügen (neue Anmeldung nötig). Die Produktion (0.1.0, ohne Service Worker) ist nicht betroffen.
- Sitzung beenden: Zero Trust › Benutzer › Sitzungen widerrufen (Bezeichnung zu prüfen) für deine Adresse.

| # | Prüfpunkt | Erwartet | Ergebnis |
|---|---|---|---|
| 18.1 | Homescreen-App mit Netz öffnen (US-020 AK-1) | Liste erscheint aus dem gespeicherten Stand; höchstens nach wenigen Sekunden (spätestens 10) über der Liste „Anmeldung nötig – gespeicherter Stand“ mit „Anmelden“, **nicht** „Offline“ | |
| 18.2 | Suche, Filter und einen Werkstoff öffnen (US-020 AK-3) | Alles nutzbar, Stand unverändert | |
| 18.3 | „Auf Aktualisierung prüfen“ antippen (US-020 AK-1) | „Anmeldung nötig“ neben der Schaltfläche, kein „Keine Verbindung“, kein „Erneut versuchen“ | |
| 18.4 | VoiceOver an, Schritt 18.1 wiederholen (US-020 AK-1, AK-8) | VoiceOver sagt „Anmeldung nötig – gespeicherter Stand“ höflich an (unterbricht nicht), Fokus bleibt, „Anmelden“ ist als Link erreichbar und benannt | |
| 18.5 | „Anmelden“ antippen, mit Mail-Code anmelden (US-020 AK-5; Mail-Wechsel wie H5) | Anmeldeseite erscheint (nicht die App); nach dem Code Rückkehr in die App auf die Übersicht | |
| 18.6 | **Rückleitung mit oder ohne `?login`?** Nach 18.5 die Adresse prüfen (in Safari statt Homescreen-App ablesbar) und notieren | Mit `?login`: App startet, die Markierung wird entfernt. Ohne `?login`: App startet trotzdem auf der Übersicht. Beides ist in Ordnung; bitte als Beobachtung notieren: `__________` | |
| 18.7 | Nach 18.5: kurz warten (US-020 AK-6) | Hinweis „Anmeldung nötig“ ist weg; gibt es Neues, erscheinen „Neuer Katalogstand verfügbar“ bzw. „Neue Version verfügbar“ (die Meldung zur neuen Version kann auch erscheinen, obwohl der neue Code schon läuft; das ist unkritisch) | |
| 18.8 | Bleibt die App nach der Anmeldung im Vollbildmodus (ohne Browserleiste)? | Ja; sonst notieren | |
| 18.9 | **Zurück-Geste** (von links wischen) direkt nach der Anmeldung | Kann zur Anmeldeseite führen; bekannt, kein Fehler. Von dort wieder vorwärts oder App neu öffnen; danach ist die App angemeldet | |
| 18.10 | Sitzung erneut widerrufen, Homescreen-App mit Netz öffnen, Hinweis abwarten, dann Flugmodus an und „Anmelden“ antippen (US-020 AK-9) | App bleibt offen, „Offline – gespeicherter Stand“, keine Browser-Fehlerseite | |
| 18.11 | Sitzung gültig, Flugmodus an, App öffnen (US-020 AK-7) | „Offline – gespeicherter Stand“, nie „Anmeldung nötig“ | |
| 18.12 | Website-Daten löschen, Sitzung widerrufen, App mit Netz öffnen (US-020 AK-4) | Statt Liste: „Anmeldung nötig“, „Bitte anmelden, um den Katalog zu laden.“, „Anmelden“ innerhalb von 10 Sekunden; nach der Anmeldung lädt die Liste | |
| 18.13 | Dasselbe auf Französisch (US-020 AK-8) | „Connexion requise“, „Se connecter“, keine deutschen Resttexte; hell und dunkel gut lesbar | |
| 18.14 | Sitzung widerrufen, Homescreen-App mit Netz öffnen, Hinweis abwarten, „Anmelden“ antippen, auf der Anmeldeseite **ohne Anmeldung zurück** (Zurück-Geste oder „Fertig“) (US-020 AK-3, Befund F-2) | Liste mit gespeichertem Stand und „Anmeldung nötig – gespeicherter Stand“; **nicht** nur die Meldung „Bitte anmelden, um den Katalog zu laden.“ ohne Liste. Im automatischen Test trat das nur in der Testumgebung (WebKit unter Linux) auf; hier wird geprüft, ob das iPhone betroffen ist | |

## Auswertung
- Alle Punkte ✅ oder ➖ (nur bei noch nicht umgesetzten Stories): Handtest bestanden, Freigabe 2 (Release) kann erfolgen.
- Jedes ❌: als Fehler an den Supervisor melden (Punkt-Nummer, Gerät/iOS, Bildschirmfoto). Betrifft es eine Story, geht sie zurück an die Entwicklung.
- Ergebnis und Datum hier eintragen und mit dem Release-PR verknüpfen: `__________________`
