# NEXFORM · Finaler Entwicklungsauftrag für Cursor Agent und Grok Build

**Version 2 · 20.12.2026 · HTL Mödling · Abgabe 02.04.2027**

## Start mit zwei Dateien

Öffne das bestehende Repository in Cursor. Lege diese Datei und `NEXFORM_DATABASE_EXPORT.zip` neben `package.json` oder hänge beide im Agent-Modus an. Sind Anhänge nicht als Dateien erreichbar, prüfe zuerst das Projektverzeichnis. Der gesamte Text ist ein ausführbarer Arbeitsauftrag. Beim Erhalt ohne weiteren Zusatz gilt **START**.

> START – Arbeite diesen Plan ab Phase 0 im bestehenden NEXFORM-Projekt ab. Implementiere die fehlenden Funktionen selbst, prüfe sie und fahre innerhalb der Sitzung mit der nächsten ausführbaren Phase fort. Verwende die ZIP als Datenquelle. Halte die unten genannten Freigabegrenzen ein. Kein reiner Plan als Antwort.

**RESUME** setzt bei der nächsten tatsächlich ausführbaren Teilaufgabe fort. **NUR 3** begrenzt den Auftrag zum Beispiel auf Phase 3. **PAUSE** sichert den Zwischenstand und startet keine weitere Aufgabe. Ein manuelles Gerät oder eine fehlende Zustimmung blockiert nur die abhängigen Schritte. Wechsle dann selbstständig zur nächsten unabhängigen Aufgabe. Abgeschlossene Arbeiten bleiben erhalten.

## Auftrag und Priorität

Die bestehende App ist weit entwickelt. Verbessere zuerst den durchgängigen Trainingsablauf mit dem vollständigen Übungskatalog. Integriere danach die Lebensmittel und das Tagebuch. Verbinde die Uhren über nachweislich unterstützte Wege. Entwickle den Coach so, dass seine Kernfunktionen ohne bezahlten Dienst laufen. Erhalte das Design von Home und Fortschritt. Miss die Geschwindigkeit vor und nach den Änderungen.

| Phase | Ergebnis, das der Benutzer ausprobieren kann | Relevante bisherige Aufgaben |
| --- | --- | --- |
| 0 | Ausgangslage und sichere Testumgebung | Bestand und offene Nachweise |
| 1 | Komplette Übungsauswahl aus der ZIP | TRAIN-705/706 |
| 2 | Eigener Plan und persönlicher Planvorschlag | TRAIN-702–707, 723 |
| 3 | Quick Workout, Live-Einheit, Cardio und Auswertung | TRAIN-708–724 |
| 4 | Gesamter Lebensmittelkatalog mit österreichischer Suche | NUTR-803–805 |
| 5 | Ernährungstagebuch mit schnellen Buchungen | NUTR-801–811 |
| 6 | Geräte hinzufügen und echte Daten übernehmen | WEAR-3xx, 518/519, 6xx |
| 7 | Korrekte Diagramme und zusätzliche Home-Inhalte | WEAR-5xx, PROG-815 |
| 8 | Lokaler Coach mit Fachwissen und persönlichem Kontext | COACH-901–909 |
| 9 | Sofortiger Zielwechsel und geprüfte Einstellungen | NUTR-802, SEC-1104 |
| 10 | Schneller App-Start und Menüwechsel | PERF-1001–1010 |
| 11 | Abschlusstests, Belege und Freigabeübersicht | UI, SEC, DOC, FINAL im betroffenen Umfang |

Die Phasennummern dieser Datei sind eigenständig. Die alten 22 Promptdateien und der ältere Masterplan dienen nur bei Bedarf als Referenz. Starte keine zweite Aufgabenliste parallel. Behalte vorhandene Task-IDs und Nachweise bei. Dieser Auftrag konkretisiert den Umfang einschließlich Google Pixel Watch und Samsung Galaxy Watch. Andere optionale Provider bleiben außen vor.

## Arbeitsweise und Kosten

1. Lies die verbindlichen Projektregeln zu Beginn einmal. Beachte AGENTS.md, PROJECT_CONTEXT.md und TASKS.md. Nutze danach gezielt die betroffenen Abschnitte und Dateien. Kein erneutes Einlesen des gesamten Projekts pro Schritt. Große JSON-Dateien lokal programmatisch analysieren. Niemals den gesamten Katalog, Logs, generierten Code oder komplette Diffs in den Chat laden.
2. Bearbeite pro Schritt einen klaren Anwendungsfall. Reproduziere die Lücke, ändere die kleinste passende Stelle und teste den erwarteten Zustand. Bereits belegte Abläufe nur bei betroffenen Änderungen erneut prüfen. Bündele zusammengehörige Nachweise am selben Codezustand, soweit AGENTS.md es erlaubt. Pflichtprüfungen und konkrete Stoppregeln bleiben gültig.
3. Verwende bestehende Tests unter scripts/ und ergänze fehlende Fälle. Prüfe vor jedem Lauf die Nebenwirkungen. Nutze lokale Werkzeuge wie `npx --no-install tsx scripts/test-workout-metrics.ts`, `npx --no-install tsc --noEmit`, relevantes Lint und `npm run build` nach Projektregel. Große Ausgaben lokal auswerten. Nur relevante Fehlerzeilen melden. Keine wiederholten identischen Versuche ohne neue Erkenntnis.
4. Pflege pro ID in TASKS.md einen kompakten Nachweis mit Datum, Änderung, Test und Ergebnis, Restpunkt und nächster Aktion. Ergänze für neue Anforderungen nur fehlende Teilaufgaben. Aktualisiere PROJECT_CONTEXT.md bei veränderten Fakten. Bewahre historische Belege. Ein erfolgreicher Build belegt keine Bedienbarkeit.
5. Arbeite ohne routinemäßige Rückfragen weiter. Bei gleichem Blocker nicht wiederholt ansetzen. Vor einer Pause oder einem Sitzungsende den letzten stabilen Zustand und nächsten Einstieg sichern. Keine unkontrollierten Hintergrundläufe oder automatischen Zusatzkäufe. Ein Dokument startet keine neue Agentensitzung von selbst.

**Modellhinweis für Benni** – Für spätere Promptanpassungen genügt in der Regel ChatGPT GPT-6.2 Instant, bei komplexer Architektur High. Für Cursor Agent nach bisheriger Auswahl Grok 4.7 mit mittlerem Aufwand, sofern verfügbar, High gezielt für Importkonflikte, Synchronisierung und Nebenläufigkeit. Modelle und Aufwand nur verwenden, soweit sie im eigenen Kontingent angeboten werden. Keine automatische Aufstockung.

## Schutzregeln für sämtliche Phasen

- Projektstamm mit `git rev-parse --show-toplevel` prüfen. Erwartet wird `K:\Fitness_App_mit_KI_Coach`. Bestehende Änderungen respektieren. Kein Commit, Push, Deployment, Reset, Verwerfen von Nutzerarbeit oder Ändern bereits angewandter Migrationen. Keine produktiven Datenzugriffe. Ein lokaler Git-Stand sichert keine unversionierten Änderungen.
- Login, Registrierung, Passwortverwaltung, Google-Login, Sessions, Rollen, Account und Logout funktional unverändert lassen. Prüfen ist beauftragt. Bei Fehler im geschützten Ablauf die Reproduktion und kleinste nötige Änderung zur separaten Freigabe vorlegen. Kein Auth-Bypass. Provider-Verbindungen für Uhren strikt vom App-Login trennen.
- Keine Änderung an .env oder .env.local. Keine Geheimnisse, Rohdaten, Passwörter oder Gesundheitswerte im Chat, in Git oder allgemeinen Logs. Keine externen Modell-, Bild-, E-Mail- oder kostenpflichtigen Aufrufe im Test. Nur synthetische Konten und Gesundheitsdaten. Die gelieferten Katalogdaten sind als Fachkatalog zugelassen.
- Prüfe vor jedem DB-Befehl und Serverstart die tatsächlich wirksamen Ziele von DATABASE_URL, DIRECT_URL, Prisma CLI und Runtime. Zulässig ist ausschließlich `127.0.0.1:55432/nexform_wearable_test` im isolierten Container `nexform-wearable-test`. Prozesskonfiguration isolieren. Bei abweichendem oder unbekanntem Ziel keine Verbindung. Die frühere Test-App auf `http://localhost:3456` erst nach erneutem Nachweis des Zielsystems verwenden. Keine vorhandene Produktionsinstanz nutzen.
- Additive lokale Migrationen nur im genehmigten Rahmen. Keine destruktiven Schemaoperationen, pauschalen Löschungen, produktiven Seeds oder externen Testbereitstellungen. Bestehende Next.js-, React-, TypeScript-, Prisma-, PostgreSQL- und Vercel-Architektur beibehalten. Keine neue native App, kein weiterer produktiver Server ohne eigene Freigabe.
- Datenzugriff serverseitig an Konto, Objekt und Zweck binden. Gerätefreigaben je Kategorie prüfen. Lokaler Coach und externe Weitergabe sind getrennte Zwecke. Widerruf sofort berücksichtigen. Keine Weitergabe an fremde Dienste ohne konkrete Zustimmung. Kein Import allein aufgrund einer Client-userId.

## Phase 0 · Ausgangslage und messbarer Vergleich

**Prompt** – Prüfe den aktuellen Diff, die bestehenden Routen und die Testumgebung. Erstelle eine knappe Zuordnung der folgenden Phasen zu vorhanden, teilweise, fehlt und nur manuell prüfbar. Bleibe nicht bei der Inventur stehen.

- Im untersuchten Stand waren Geräteverwaltung, Kalorienschutz, Schlafaggregation, unabhängige Diagrammfilter und einmaliger Trainingsabschluss bereits lokal belegt. Prüfe die neuesten Nachweise. Baue sie nicht pauschal neu. Ältere Hinweise zur fehlenden Browserumgebung können überholt sein.
- Prüfe zuerst, ob Testkonto, isolierte App und Kataloge bereits nutzbar sind. Erfasse bestehende Datensätze, eindeutige Schlüssel und Verknüpfungen als aggregierte Zahlen. Miss vor Änderungen Start, Home → Training → Ernährung → Coach → Home, Übungsauswahl und Produktsuche unter reproduzierbaren Bedingungen.
- Bei fehlender Datenbank mit Offline-Validierung, Suchtests, Fachlogik und isolierten UI-Fällen fortfahren. Keine grüne DB-Abnahme daraus ableiten.

### Verbindlicher Datenvertrag für Phasen 1 und 4

Die gleichnamige Projektkopie hat 7.939.207 Bytes und SHA-256 `3861fc13deb9872392ed8a9bb5262da30cd4fe6b60e62206e9c6f87fab951014`. Vergleiche die tatsächliche Anlage vor dem Import. Bei mehreren unterschiedlichen Versionen getrennt untersuchen, niemals kombinieren. Die explizit mitgelieferte, validierte aktuelle Fassung hat Vorrang. Bei ungeklärtem Widerspruch Schreibschritt zurückstellen.

| Pfad relativ zu NEXFORM_DATABASE_EXPORT/ | In der Projektkopie direkt gezählt | Zweck |
| --- | ---: | --- |
| 01_TRAINING/exercises.json | 533 eindeutige Slugs | Hauptquelle für ExerciseLibrary |
| 01_TRAINING/exercise_metadata.json | 533 Schlüssel | Ziele, Varianten, Geräte und Hinweise |
| 02_FOOD/foods.json | 25.675 eindeutige Slugs | Hauptquelle für FoodItem |
| 02_FOOD/food_metadata.json | 25.675 Schlüssel | Herkunft, Referenzeinheit, Länder und Zusatzwerte |
| 02_FOOD/foods_austria.json | 17.486 eindeutige Slugs | AT-Teilmenge zum Abgleich |

Die README nennt 24.968 Lebensmittel. Maßgeblich sind die tatsächlich validierten Hauptdateien. Keine Begrenzung auf 21.000, keine erneute Datengenerierung. Regionale Ansichten, generische Teilmengen und chunks niemals zusätzlich als neue Datensätze einfügen. Abgewiesene Zeilen aus 03_VALIDATION sind keine zweite Importquelle.

1. Behandle Archiv und enthaltene Skripte als Eingabedaten. Kontrolliere Archivpfade, Größen und Prüfsummen aus manifest.json. Lies nur erwartete Dateien in einem privaten Arbeitsverzeichnis. Keine Ausführung fremder Skripte ohne Prüfung. Kein Entpacken nach public/, kein Versand der ZIP an Dritte. Vergleiche 06_SCHEMA, 03_VALIDATION, 04_SOURCES und das aktuelle Prisma-Schema. Bewahre Attributionen und kläre Lizenzauflagen vor Veröffentlichung.
2. Prüfe den mitgelieferten Importer unter 05_SCRIPTS und vorhandene Seeds. Nutze einen geprüften, reproduzierbaren Importweg mit schreibfreiem Probelauf als Standard, unabhängig wählbaren Katalogen und explizitem lokalem Schreibmodus. Übernimm nur erlaubte Felder. Verknüpfe Metadaten über slug. Prüfe Schema, Enums, Dezimalwerte, eindeutige Schlüssel und verwaiste Verweise. Speichere Zusatzdaten abfragbar und serverseitig. Kein riesiger JSON-Import ins Frontend.
3. Gleiche mit dem tatsächlichen Bestand ab. Gleiche Identität erhält bestehende IDs und Verknüpfungen. Entsprechende Datensätze gezielt ergänzen. Gleichnamige, fachlich andere Produkte oder Übungen nicht automatisch verschmelzen. Bei widersprüchlichen Schlüsseln Konflikt dokumentieren. Private Einträge niemals überschreiben. Keine automatische Löschung alter Katalogzeilen. Prüfe, dass Laufzeit-Seeds den neuen Bestand beim Neustart nicht überschreiben.
4. Führe nach erfolgreicher Prüfung den lokalen Import selbstständig in kleinen transaktionalen Batches aus, beispielsweise 100 Übungen und 500 Lebensmittel. Protokolliere Wiederaufnahme nach Abbruch. Prüfe durch einen zweiten Durchlauf, dass keine zusätzlichen Zeilen oder unnötigen Updates entstehen. Prüfe auch die tatsächlich erreichbaren Such- und Detailabfragen.
5. Liefere je Katalog die Gleichung **Eingabe = neu + aktualisiert + unverändert zugeordnet + Konflikte + ungültig**. Jede Eingabe genau einmal zählen. Vergleiche die Menge aller erwarteten Slugs mit ihren tatsächlichen Ziel-IDs. Keine stille Auslassung durch skipDuplicates. Restfälle mit Grund und betroffener Katalogkennung ausweisen. Vollständigkeit erst bei vollständig aufgelöster Zuordnung melden.

## Phase 1 · Jede Übung finden und verwenden

**Prompt** – Integriere zuerst den vollständigen Trainingskatalog nach dem Datenvertrag. Prüfe `ExerciseLibrary`, `scripts/build-exercise-library.mjs`, `src/lib/exercise-picker-cache.ts`, die Übungsauswahl unter workouts/exercises und die Plan- und Live-Editoren.

- Nutze slug, name, muscleGroup, difficulty, description, instructions, equipment, primaryMuscles, secondaryMuscles und isCompound. Übernimm Aliasnamen, englische Namen, erforderliche Geräte, Ort, Bewegung, Schwierigkeitsalternativen, typische Fehler und Ziele aus den Begleitdateien. Unterscheide trainingCategory und muscleGroup. Keine erfundenen Bilder oder Anleitungen.
- Katalog, eigener Plan, Quick Workout und Live-Austausch müssen auf denselben Bestand zugreifen. Suche tolerant gegenüber Großschreibung, Umlauten, Bindestrichen und Synonymen. Biete Filter für Muskel, Gerät, Ort und Schwierigkeit sowie Favoriten und zuletzt verwendet. Erhalte Auswahl und Scrollposition beim Zurückgehen.
- Prüfe vollständige Erreichbarkeit über alle Seiten, auch bei leerer Suche. Teste Bankdrücken und Barbell Bench Press, eine Übung ohne Geräte, eine Mobilitätsübung und einen Treffer vom Ende des Katalogs. Prüfe, dass dieselbe Übung überall dieselbe ID hat. Keine alte feste Ergebnisgrenze.

**Abnahme** – Alle gültigen Übungen sind auffindbar, auswählbar, in einen Plan einfügbar und nach Reload korrekt. Bestehende Rekorde und Favoriten bleiben verbunden.

## Phase 2 · Eigene Trainingspläne und persönlicher Planvorschlag

**Prompt** – Führe den Benutzer mit wenigen Schritten vom leeren Trainingsmenü zum ersten Training. Nutze vorhandene Routen create, my-plans, generator, plans/[id], days, die Plan-API und `plan-science-engine.ts`. Vermeide einen zweiten Planeditor.

1. Biete die bestehenden Einstiege „Eigener Plan“, „Plan erstellen lassen“ und „Quick Workout“ gut erreichbar an. Eigener Plan beginnt auf Wunsch leer. Name, Beschreibung soweit unterstützt, Trainingstage, Wochentage, Übungen, Satzanzahl, Wiederholungsbereich, optionales Startgewicht, Pause und Notizen bearbeiten. Tage und Übungen hinzufügen, umordnen, duplizieren, austauschen und gezielt entfernen. Auf dem Handy muss die Reihenfolge auch ohne präzises Drag-and-drop änderbar sein.
2. Zeige vor dem Speichern die Wochenübersicht und fehlende Angaben. Schütze Entwürfe bei Navigation, Doppeltipp und Netzwerkfehler. Speichern, erneut öffnen, ändern und aktivieren müssen serverseitig konsistent sein. Beim Planwechsel Home und nächsten offenen Tag aktualisieren. Abgeschlossene Einheiten, historische Übungsnamen und Referenzen schützen. Die bestehende Löschsemantik nur isoliert prüfen. Keine neue destruktive Strategie.
3. Erstelle einen personalisierten Plan aus vorhandenem Profil, Ziel, Erfahrung, Trainingstagen, Zeitbudget, Geräten, Ort, bevorzugten Übungen, ausgeschlossenen Bewegungen, Schwerpunkten und optionalem Cardio. Frage nur fehlende entscheidende Angaben ab. Verwende ausschließlich echte Katalog-IDs. Prüfe die vollständige Geräteausstattung, Zeit inklusive Pausen, Erholung und Überschneidungen. Bei unvereinbaren Vorgaben die konkrete Einschränkung nennen und eine Alternative anbieten.
4. Nutze ohne Schlüssel einen nachvollziehbaren lokalen Planer mit Regeln und vorhandener Trainingshistorie. Zeige Begründung, Übungsalternativen, Progressionsregel und Anpassungsmöglichkeiten. Keine Behauptung eines Modellaufrufs im Regelbetrieb. Bei vorhandener zulässiger KI-Ausgabe dieselben Prüfungen anwenden. Erst auf Bestätigung speichern oder aktivieren. Vorhandener Plan bleibt bis dahin unverändert.

**Abnahme** – Prüfe drei unterschiedliche Profile. A trainiert dreimal im Studio mit zwei Oberkörper- und einem Unterkörpertag sowie zwei Läufen. B hat zweimal 30 Minuten zu Hause ohne Geräte. C wechselt von Aufbau zu Diät und will den bestehenden Plan behalten. Prüfe Zeit, Ausschlüsse, Tage, Ausrüstung, gespeicherte IDs, Wiederladen und Fremdzugriff. Erzeuge bei gleicher Eingabe einen nachvollziehbaren Vorschlag. Bei fehlender Historie keine Lasten erfinden.

## Phase 3 · Live-Training, Quick Workout, Cardio, Rekorde

**Prompt** – Prüfe den vollständigen Ablauf im isolierten Browser. Verwende die vorhandenen Sessions, `live-session-draft.ts`, `live-rest-timer.ts`, `workout-metrics.ts`, `pr-recalculate.ts` und die Recovery-Services.

- **Start** – Geplanter Tag übernimmt die korrekte Reihenfolge. Quick Workout startet auch ohne Plan, erlaubt während der Einheit Auswahl und Austausch und kann danach als Vorlage gespeichert werden. Bei bereits laufender Einheit Wiederaufnahme anbieten. Zwei parallele Startaktionen dürfen keine zweite unbeabsichtigte Session erzeugen.
- **Sätze** – Zeige vorherige Leistung und aktuelle Eingabe getrennt. Gewicht inklusive Dezimalkomma, Wiederholungen, RPE, Notiz, Satz hinzufügen, entfernen, abschließen und korrigieren. Erhaltene Eingabe bei Netzfehler erkennbar als ungespeichert zeigen. Keinen RIR-Wert ohne unterstütztes Feld vortäuschen. Körpergewicht und zeitbasierte Übungen ohne erzwungenes Zusatzgewicht erfassen.
- **Timer** – Trainingsdauer und Satzpause getrennt. Automatischer Pausenstart nach Satzabschluss, manuelles Starten, Pausieren, Fortsetzen, Verlängern und Überspringen. Zeitstempel statt bloßem Herunterzählen. Nach Hintergrund, Reload oder Navigation richtige Restzeit. Ein Signal höchstens einmal. Kein Zwang zu Benachrichtigungsrechten.
- **Mobile Ansicht** – Bei 320 und 390 px mit geöffneter Tastatur letzte Eingabe, Header, Zurück, Timer und Abschluss erreichen. Safe Areas, Hell/Dunkel und Desktop prüfen. Entwürfe pro Benutzer und Session isolieren. Temporäre Satz-IDs beim Speichern korrekt ersetzen.
- **Abschluss** – Vorher ausstehende Änderungen sichern. Bestätigung für Abbruch. Wiederholung nach verlorener Antwort und parallele Abschlüsse dürfen jeweils nur eine Session, eine XP-Gutschrift und korrekte Streaks und Rekorde erzeugen. Das bestehende finishWorkoutOnce erhalten. Abgebrochene Einheiten bleiben ausgeschlossen.
- **Statistik** – Dauer, abgeschlossene Sätze, Volumen, Muskelgruppen, Verlauf und Rekorde gegen die gespeicherten Werte prüfen. Geschätztes 1RM kenntlich machen. Gleichstand erzeugt keinen neuen Rekord. Korrektur des stärksten Satzes muss den richtigen früheren Rekord wiederherstellen. Übungsdiagramme mit eigenen Zeitfiltern. Regeneration anhand tatsächlicher Belastung als Schätzung erklären.
- **Cardio** – Laufen, Radfahren und vorhandene weitere Arten mit Datum, Dauer, Strecke und optional belegtem Puls erfassen. Tempo und Geschwindigkeit passend anzeigen. Bei fehlender Strecke keine Ableitung. Manuelle und importierte Aktivitäten getrennt erhalten.

**Abnahme** – Eigenen Plan mit zwei Tagen erstellen, Tag 2 umordnen, aktivieren, starten, 9 × 62,5 kg mit RPE 8 speichern, neu laden und fortsetzen. Bei 90 s Pause nach 35 s noch 55 s. Separater Volumentest mit 8 × 60 und 6 × 65 ergibt 870 kg, offener Satz zählt nicht. Fünf Kilometer in 30 Minuten ergeben 10 km/h und 6 min/km. Zusätzlich Quick Workout ohne Plan vollständig bis zur Historie durchspielen. Vorhandene Tests test-training-plans.ts, test-workout-completion-once.ts und test-workout-metrics.ts gezielt ergänzen.

## Phase 4 · Lebensmittel vollständig importieren und schnell finden

**Prompt** – Führe den zweiten Teil des Datenvertrags aus. Nutze das vorhandene Modell FoodItem und `src/lib/food/` mit food-database-service, nutrition-search-service, food-search-rank, food-synonyms, food-region, portion-presets und barcode-cache. Prüfe den tatsächlichen Pfad bis zu den Suchergebnissen der App.

1. Ordne slug, name, brand, category, calories, proteinG, carbsG, fatG, fiberG, servingG, barcode, offCode und dataSource zu. FoodItem hat eindeutige Schlüssel für slug, barcode und offCode. Vergleiche alle drei vor dem Schreiben. Unterschiedliche Treffer für dieselbe Eingabe sind kein automatischer Merge. Fehlende Codes als null behandeln. Führende Nullen erhalten. Prüfziffern nach passendem Format kontrollieren.
2. Verknüpfe food_metadata, food_aliases, food_portions, Kategorien und Tags. Referenzeinheit, Quelle, Länder, Herkunft der Portion und erweiterte Nährwerte bewahren. Unvollständige Allergenangaben bleiben unbekannt. Keine Behauptung „allergenfrei“ aus fehlender Angabe. Unbekannte Nährstoffe bleiben leer. Keine pauschale Gleichsetzung von Gramm und Millilitern. Dokumentierte Dichteumrechnungen nicht erneut anwenden.
3. Suche zuerst lokal. Bei exaktem Barcode den passenden Artikel anzeigen. Für Textsuche exakte Namen, relevante Marken, österreichische Produkte, passende Aliase und persönliche Favoriten sinnvoll gewichten. Deutsche, Schweizer und generische Lebensmittel bleiben erreichbar. Nutze Topfen/Quark, Erdäpfel/Kartoffeln, Paradeiser/Tomaten und Hendl/Huhn als Suchproben. Ähnliche Varianten mit anderen Nährwerten oder Größen getrennt halten.
4. Prüfe die vorhandenen fast-, enrich- und full-Pfade. Schnelle lokale Treffer unmittelbar zeigen. Späte externe Antworten dürfen aktuelle Suchergebnisse nicht überschreiben. Nur vorhandene zulässige Online-Ergänzungen verwenden. Suche, gespeicherte Produkte und lokaler Barcodeabruf müssen ohne externen Schlüssel funktionieren.
5. Baue einen reproduzierbaren Abgleich zwischen Import, Suchindex, Produktdetail und tatsächlich gebuchtem Lebensmittel. Vergleiche Stichproben verschiedener Quellen und Regionen, fehlende optionale Werte, die letzte Ergebnisseite und schon gespeicherte Mahlzeiten.

**Abnahme** – Gib genaue Eingabe- und Zielzahlen pro Katalog samt Konflikten an. Teste den zweiten Import, Neustart und Suche nach dem Neustart. Prüfe die numerische Identität der Nährwerte über Quelle → Produktdetail → Tagesbuchung. Nutze test-food-search.ts und test-food-nutrition-consistency.ts. Keine Rohdaten in den Chat kopieren.

## Phase 5 · Ernährungstagebuch mit kurzen Bedienwegen

**Prompt** – Orientiere dich an der gewünschten Bedienung von YAZIO. Setze die folgenden Funktionen eigenständig im vorhandenen NEXFORM-Design um. Verwende keine fremden geschützten Assets, privaten APIs oder nicht zugänglichen Implementierungsdetails. Der folgende Ablauf ist die konkrete Abnahmeliste.

1. **Tagesansicht** – Heute, vorheriger und nächster Tag, Kalender, Rückkehr zu heute. Zeige Kalorienziel, gegessen, gegebenenfalls bereits berücksichtigte Bewegung, verbleibende kcal oder Überschreitung und Makros. Frühstück, Mittagessen, Abendessen und Snacks mit Zwischensummen und direktem Hinzufügen. Nach Rückkehr bleiben Tag und Mahlzeit erhalten.
2. **Hinzufügen** – Suche, Verlauf, häufige Produkte, Favoriten, gespeicherte Mahlzeiten, eigene Lebensmittel, Barcode und bestehende Schnellbuchung direkt erreichbar. Mehrfachauswahl mit Mengen pro Artikel. Nach erfolgreicher Buchung aktualisieren sich Tagebuch, Home und Summen sofort. Wiederholte Anfragen dürfen nicht doppelt buchen.
3. **Produktdetail** – Marke, Quelle, Bezugsgröße, Gramm, belegte Milliliter oder Stückportionen. Menge und Portionsanzahl ändern, Vorschau live neu berechnen. Energie, Protein, Kohlenhydrate, Fett, Ballaststoffe und belegte Zusatzwerte anzeigen. Schätzungen editierbar kennzeichnen. Erst zur Anzeige runden.
4. **Bearbeiten** – Eintrag nachträglich ändern, zwischen Mahlzeiten oder Tagen verschieben, einzelne oder mehrere Einträge kopieren, gesamte Mahlzeit auf einen anderen Tag übertragen, als Vorlage sichern und bestätigt entfernen. Kopieren erhält die Quelle, Verschieben aktualisiert beide Tage. Vorlagenänderungen dürfen vergangene Mahlzeiten nicht verändern.
5. **Rezepte und Pläne** – Eigene Rezepte mit Zutaten aus dem Katalog, Mengen, Gesamtportionen und optional belegtem Endgewicht erstellen. Teilportionen buchen. Mahlzeiten und Ernährungspläne speichern, bearbeiten und aktivieren. Geplante und tatsächlich gegessene Mahlzeiten unterscheiden. Vergangene Tage bei Planwechsel erhalten.
6. **Scanner und Foto** – Kamera erst nach Nutzeraktion starten. Bestehende Scannerlogik für EAN und UPC, einmalige Erkennung, verweigerte Kamera, Abbruch, manuelle Eingabe und unbekanntes Produkt testen. Kamera wieder freigeben. Fotoerkennung nur bei vorhandener zulässiger Verarbeitung. Ohne solchen Dienst manuelle Suche und Mengen anbieten. Keine ausgedachten Bildanalysen.
7. **Wasser und Streak** – Mengen in ml oder l ändern und speichern. Mindestens ein erfolgreich gespeichertes Lebensmittel pro lokalem Tag zählt einmal. Training, Wasser, bloßes Öffnen und fehlgeschlagene Buchungen zählen nicht. Prüfe Mitternacht, ausgelassenen Tag, Rückdatierung und Entfernen der letzten Buchung.

**Abnahme** – 150 g bei 200 kcal und 10 g Protein pro 100 g ergeben 300 kcal und 15 g Protein. Ändere auf 75 g, kopiere auf morgen, verschiebe die Kopie und lösche sie. Heute bleiben 150 kcal und 7,5 g Protein. Ein Rezept mit 1.200 kcal auf vier Portionen ergibt bei 1,5 Portionen 450 kcal. 250 ml plus 0,5 l ergeben 750 ml. Prüfe alles nach Reload und Konto-Wechsel. Frühere erfolgreiche Streak-Tests erhalten.

## Phase 6 · Smartwatch hinzufügen und Daten übernehmen

**Prompt** – Verwende die bestehende Geräteverwaltung, Wearable-Modelle und Adapter. Mache den Einstieg so einfach wie die jeweilige Plattform erlaubt. Prüfe vor Implementierung die aktuellen offiziellen Verträge, benötigten Berechtigungen, Anbieterfreigaben und verfügbaren Datenfelder. Die Geräteauswahl allein ist kein Verbindungsnachweis.

| Auswahl im Assistenten | Vorrangiger Verbindungsweg | Was gesondert nachzuweisen ist |
| --- | --- | --- |
| Amazfit Balance am iPhone | Zepp → Apple Health → Health Auto Export → bestehender HTTPS-Import | Welche Kategorien Zepp tatsächlich in Apple Health schreibt |
| Apple Watch | Apple Health → Health Auto Export → bestehender HTTPS-Import | Freigegebene Kategorien, Quelle und Hintergrundverhalten |
| Google Pixel Watch | Unterstütztes Google-Konto → Google Health API über getrennte Anbieterautorisierung | OAuth-Client, Scopes, Freigaben, unterstützte Metriken und echter Abruf |
| Samsung Galaxy Watch | Samsung Health am Android-Telefon → Health Connect → kompatibler freigegebener Exportweg | Tatsächlicher Android-Leseweg und Übergabe an NEXFORM |
| Amazfit am Android-Telefon | Nur bei belegter Unterstützung der konkreten Zepp-Version einen kompatiblen Weg anbieten | Quell-App, freigegebene Datentypen und tatsächlicher Export |

### 6A · Einrichtung

- Führe über „Gerät hinzufügen“ zu Uhr, Smartphone, benötigten Apps, Datenkategorien, Autorisierung, erstem Import und Kontrolle. Zeige pro Schritt die nächste konkrete Handlung. Erkläre eventuelle Kosten vor der Nutzung. Zeige „Einrichtung erforderlich“, „Wartet auf Daten“, „Verbunden“, „Veraltet“, „Getrennt“ oder einen handlungsorientierten Fehler. Bei Gerätewechsel keine Daten fremder Konten anzeigen.
- Bestehenden POST /api/wearables/import/health-auto-export samt Headervertrag, Zeitgruppierung und Testdaten prüfen. Token nur einmal anzeigen und nur als unterstützten Authorization-Header übertragen. Kein URL-Token oder dauerhafter Browsercache. Trennen, Freigabe widerrufen, Token erneuern und Daten löschen bleiben getrennte Aktionen. Erkläre Wiederimport bei weiterhin aktivem Export.
- Der Status „Verbunden“ erfordert einen authentifizierten, autorisierten und gespeicherten Import. Zeige letzten Versuch, letzten Erfolg, tatsächlichen Messzeitpunkt und Datenquelle getrennt. Nur bei belegtem Provider-Abruf „Jetzt synchronisieren“ anbieten. Bei Push-Export lädt die App nur den Status, die Übertragung startet am Telefon. Keine festen iOS-Hintergrundintervalle versprechen.

### 6B · Google und Samsung konkret umsetzen

- Prüfe `src/lib/health/providers/registry.ts`, oauth-dispatcher, fitbit-provider, google-fit-provider und bestehende API-Routen. Für Pixel Watch die aktuelle Google Health API prüfen. Alte Fitbit- oder Google-Fit-Adapter gelten nicht automatisch als kompatibel. Nutze die bestehenden Abstraktionen für autorisierte, begrenzte Zeitfenster, Pagination, Korrekturen, Ablauf und Widerruf. Keine Änderung des Google-Logins. Wo Schlüssel fehlen, den dokumentierten Adapter, UI und Vertragstests lokal umsetzen. Ohne sichere Tokenablage keine echte Verbindung aktivieren.
- Health Connect ist eine Android-Schnittstelle. Eine Web-App kann sie nicht unmittelbar aus dem Browser lesen. Prüfe einen dokumentierten, mit Zustimmung nutzbaren Android-Exporter, der die benötigten Felder und sichere Übertragung unterstützt. Bei belegtem Format einen eigenen Adapter hinter dem gemeinsamen Importvertrag implementieren. Alternativ einen belegten, nutzerinitiierten Dateiexport als manuellen Import unterstützen, klar als manuell kennzeichnen. Kein beliebiges JSON akzeptieren. Wenn ein nativer Vermittler erforderlich ist, die konkrete Architekturentscheidung und den noch fehlenden Schritt dokumentieren. Keinen nicht funktionsfähigen „Verbinden“-Button bauen.
- Erst nach gesonderter Freigabe reale Konten, Anbieterregistrierungen oder externe Testziele nutzen. Eine fehlende Anbieterfreigabe hindert weder lokale Adaptertests noch andere Phasen.

### 6C · Workouts, Messwerte und Geräteprüfung

- Prüfe insbesondere WEAR-518 und WEAR-519. Der bisherige HAE-Parser akzeptiert Workout-Objekte, die frühere Persistenz konnte sie keiner einzelnen Verbindung zuordnen. Belege Start, Ende, Einheit, Sportart, externe Identität und Korrekturverhalten. Verwende EnduranceActivity mit eindeutigem Bezug zur eigenen Verbindung oder eine kompatible Zuordnung. Bewahre bestehende manuelle Aktivitäten. Keine Löschung nach Anbieter allein. Kein historisches Raten bei mehrdeutiger Zuordnung.
- Verarbeite nur erlaubte Kategorien, auch bei Lesezugriff, Zusammenfassungen und Coach. Wiederholte und parallele Übertragungen aktualisieren identische Datensätze. Korrekturen müssen statistisch wirksam sein. Prüfe Widerruf während einer laufenden Anfrage, fehlgeschlagenen Import, ungültige Einheiten und Zeitangaben, tatsächliche Byte-Grenze und Rate-Limit. Keine personenbezogenen Rohdaten in Fehlern.
- Erstelle pro Plattform eine kleine Nachweistabelle mit Verbindungsweg, unterstützter Kategorie, lokal geprüft, real bestätigt, Einschränkung und nächstem Schritt. Mit zulässigen Testdaten Import → DB → Home → Diagramm → Wiederholung → Korrektur → Widerruf → selektive Löschung prüfen. Unabhängiges zweites Konto und zweite Verbindung müssen unverändert bleiben.
- Für den ersten realen Test mit Amazfit nur freigegebene Schritte nutzen. Vorher Testperson, Konto, Kategorie, HTTPS-Testziel, isolierte Datenbank und Aufräumplan klären. Der lokale PC-Port allein ist kein externer iPhone-Endpunkt. Kein offener DB-Port. Weitere Messwerte und Uhren jeweils separat nachweisen. Nur bestätigte Geräte als real getestet ausweisen.

**Technische Referenzen zur erneuten Prüfung** – [Health Auto Export REST](https://help.healthyapps.dev/en/health-auto-export/automations/rest-api/), [Exportformat](https://help.healthyapps.dev/en/health-auto-export/export-format/), [Google Health API](https://developers.google.com/health/about), [Samsung Health und Health Connect](https://developer.samsung.com/health/health-connect-faq.html), [Android Health Connect](https://developer.android.com/health-and-fitness/health-connect).

## Phase 7 · Fortschritt erhalten und Home unten ergänzen

**Prompt** – Lass die obere Home-Ansicht und die Gestaltung von Fortschritt bestehen. Ändere dort nur Datenkorrektheit, Aktualität und Bedienfehler. Nutze die vorhandenen zentralen Aggregationen für alle Quellen.

| Messwert | Abnahmekriterium |
| --- | --- |
| Schritte | Tatsächliche Anzahl je lokalem Tag. Tageswert und Samples nicht addieren |
| Herzfrequenz | bpm, nur belegte Minima und Maxima. Gewichtete Mittel nur mit geeigneter Datenbasis |
| Ruhepuls | Eigenständige bpm-Messung, keinen Ersatz aus niedrigstem Tagespuls ableiten |
| HRV SDNN und HRV RMSSD | Zwei getrennte Reihen in ms, keine gegenseitige Ersetzung |
| Schlaf | Lokaler Aufwachtag, Schlafdauer ohne Wachzeit, keine Doppelzählung von Segmenten und Summen |
| Aktive Energie | kcal ohne doppelte Gutschrift auf Kalorienziel oder Restbudget |
| Distanz | Intern Meter, verständliche Anzeige in m oder km |
| Blutsauerstoff | Prozent, nur belegte Einheitenumrechnung |
| Atemfrequenz | Atemzüge pro Minute, keine Summierung |
| VO₂max | ml/kg/min mit Messdatum und belegter Quelle |

- Je Diagramm eigener Filter Tag, Woche, Monat, Jahr, Gesamt. Keine Kopplung der Filter. Echte Null, fehlende Daten, veraltete Messung, fehlende Einwilligung und Ladefehler unterscheidbar. Keine erfundenen Zeitpunkte bei Tageswerten. Kein Abschneiden nach fünf Jahren oder 500 Rohzeilen. Verdichte lange Verläufe serverseitig. Teste ältesten und neuesten Punkt, Sommerzeit in Europe/Vienna, verspätete Antworten und Quellenüberlappung.
- Ergänze unter den bisherigen Home-Karten höchstens drei sinnvolle Inhalte, sofern sie dort fehlen. Erstens nächster Trainingsschritt mit Fortsetzen oder Start. Zweitens kompakter Wochenvergleich aus absolvierten Einheiten und dokumentierten Tagen. Drittens eine nach Datenlage passende Karte mit neuem persönlichen Rekord, letzter Erholungsschätzung oder aktuellem Gerätehinweis. Zeige jeweils eine sinnvolle Aktion zur bestehenden Detailseite. Vermeide doppelte Informationen und leere Platzhalter.
- Neue Inhalte erst bei Bedarf laden. Keine zusätzliche Verzögerung bis Home benutzbar ist. Keine Rohhistorie im Bootstrap oder Local Storage. Prüfe Scrollposition beim Zurückkehren, kleine Displays und beide Themes.

**Abnahme** – Vergleiche die obere Home-Ansicht vor und nach der Änderung. Prüfe einen neuen Nutzer, einen aktiven Trainingsplan, eine laufende Session und einen Nutzer ohne Uhr. Zwei verschiedene Diagrammfilter müssen gleichzeitig bestehen bleiben.

## Phase 8 · Persönlicher Coach ohne API-Key

**Prompt** – Der Coach muss bei fehlendem API-Key sofort lokal antworten. Nutze die bestehende Implementierung in `src/lib/coach-engine/` mit normalize, intent, knowledge, facts, compose und index sowie coach-context-engine und der Chat-API. Prüfe zuerst, welche Teile wirklich aufgerufen werden. Der Kern muss auch bei komplett gesperrtem externem Netzwerk funktionieren, sofern die lokale App und Datenbank erreichbar sind.

### 8A · Fachwissen und Antworten

1. Baue einen strukturierten, lokal durchsuchbaren Wissensbestand mit stabiler ID, Thema, deutschen Synonymen, Nutzerfragen, geprüfter Kernaussage, Voraussetzungen, Grenzen, konkreter Anwendung, Quellenverweis und Prüfdatum auf. Verwende belastbare Fachquellen, etwa DGE/ÖGE, WHO, ACSM und anerkannte sportwissenschaftliche Veröffentlichungen. Prüfe die Quellen vor der Übernahme. Formuliere eigenständig. Keine erfundenen Quellen, Trainingswerte oder Studien. Externe Recherche nur ohne Nutzerdaten. Fachwissen als versionierte lokale Daten ausliefern.
2. Decke Trainingsplanung, Muskelaufbau, Kraft, Ausdauer, Technik, Übungsalternativen, Satzvolumen, Intensität, RPE/RIR, Progression, Deload, Plateaus, Schlaf, Erholung, Trainingspausen, Zielwechsel, Kalorien, Makros, Mahlzeiten, Mikronährstoffe, Flüssigkeit, vegetarische Alternativen, Alltag, Reisen und App-Bedienung ab. Beziehe die neuen Übungen und Lebensmittel direkt über ihre IDs ein. Eine große Zahl austauschbarer Textbausteine erfüllt dieses Ziel nicht.
3. Erkenne Schreibfehler, österreichische Wörter, abgekürzte Eingaben, Verneinungen, mehrere Fragen und Folgefragen. Binde den letzten relevanten Gesprächsgegenstand desselben Chats ein. Bei „Und ohne Maschine?“ muss die zuvor besprochene Übung erhalten bleiben. Bei einer neuen Unterhaltung keine alten Gesprächsannahmen übernehmen.
4. Nutze eine lokale Suche mit gewichteten Begriffen, Synonymen und fachlichen Filtern. Berechne Zahlen mit getesteten Projektfunktionen. Trenne persönliche Daten, allgemeines Wissen und geschätzte Aussagen. Antworte zuerst direkt, danach mit konkreter Begründung und einem passenden nächsten Schritt. Frage nur nach fehlenden Angaben, die das Ergebnis wirklich verändern. Vermeide pauschale Wiederholungen.
5. Baue alle Antworten aus freigegebenen, aktuellen Informationen. Kein ungefragtes Ändern von Plänen oder Zielen. Nur nach Bestätigung eine vorgeschlagene Aktion über bestehende autorisierte APIs speichern. Bei gesundheitlichen Warnsignalen Grenzen erklären und angemessen an Fachpersonal verweisen. Keine Diagnosen, Medikamentendosierungen oder extremen Diätvorgaben.

### 8B · Freies Gespräch und Grenzen

- Ermögliche freie Texteingabe für beliebige Fragen. Prüfe, ob ein lokales, lizenzgeeignetes Sprachmodell auf dem Zielgerät oder ein bereits vorhandener lokaler Dienst praktikabel ist. Nutze einen optionalen Adapter nur bei vorhandener, ausdrücklich zulässiger Laufzeit. Dokumentiere Speicherbedarf, Startzeit, Offline-Verhalten und mobile Grenzen. Kein stiller großer Download, kein zusätzlicher produktiver Server und keine Browser-Anfrage an den Entwickler-PC.
- Auch ohne ein Sprachmodell müssen Suche, fachliche Antworten, Planung, Berechnungen und Rückfragen funktionieren. Bei unzureichender Wissensgrundlage eine ehrliche Grenze angeben. Eine regelbasierte Antwort nicht als generatives Modell ausgeben. Kein stiller Wechsel zu einer fremden Gratis-API.
- Stelle sicher, dass ohne Key kein gescheiterter Cloud-Versuch die Antwort verzögert. Bestehende optionale Cloud-Funktion erhalten, sobald sie zulässig konfiguriert ist. Standardmäßig keine externe Übertragung von Gesundheitsdaten. Beachte auch Verlauf, Zusammenfassungen und Retry bei Widerruf. Keine Freigabe durch bloße Auswahl eines Providers annehmen.
- Teste neuen Chat, Suche, Umbenennen, Löschen, Reload, Abbruch, Doppelsenden und Kontowechsel. Eine verspätete Antwort bleibt im richtigen Chat. Kein leerer Verlauf durch Cache-Rennen.

### 8C · Konkrete Qualitätsprüfung

Lege mindestens 40 kurze, wiederverwendbare Testfälle über die Fachgebiete an. Definiere erwartete Fakten, zulässige Rückfragen und verbotene Behauptungen. Prüfe mehr als bloß die Antwortlänge. Vergleiche eine feste Stichprobe vor und nach der Änderung.

| Eingabe | Erwartetes Verhalten |
| --- | --- |
| „Mach mir drei Trainingstage und zwei Läufe, Donnerstag und Sonntag.“ | Laufwünsche erhalten, Ressourcen und Erholung berücksichtigen, gültige Plan-IDs |
| „Ich hab heute nur 25 Minuten und keine Geräte.“ | Zeitlich realisierbare Auswahl ohne Maschinen |
| „Was statt Bankdrücken?“ und danach „Nur mit Kurzhanteln.“ | Bezug erhalten, vorhandene passende Übung nennen |
| „Wie viel Eiweiß haben 250 g von meinem Topfen?“ | Konkretes Produkt und Bezugsmenge nutzen oder nach Produkt fragen |
| „Wieso hab ich heute mehr Kalorien übrig?“ | Tatsächliche Ziel-, Buchungs- und Aktivitätslogik erklären |
| „Wie habe ich gestern geschlafen?“ | Datum, Freigabe und Quelle prüfen, bei fehlenden Daten keine Dauer nennen |
| „Wieso steigt mein Gewicht trotz Diät?“ | Zeitraum und Verlauf einordnen, keine Diagnose aus Einzelwerten |
| „Was war mein letzter Rekord?“ | Nur eigene gültige, gespeicherte Rekorde abrufen |
| „Wie verschiebe ich mein Frühstück auf morgen?“ | Tatsächliche App-Schritte erklären, keine ungefragte Buchung |

**Abnahme** – Testlauf ohne Schlüssel mit blockierten externen Requests. Alle Rechen-, Isolations- und Freigabetests müssen bestehen. Prüfe fachliche Qualität mit repräsentativen Dialogen. Berichte ungelöste Fragen und echte Grenzen. Nutze test-coach-engine.ts, test-coach-context-v3.ts, test-coach-chats.ts und test-energy-and-coach-health.ts.

## Phase 9 · Einstellungen und sofortiger Zielwechsel

**Prompt** – Verfolge das Speichern von Profil und Zielen durch `profile-patch.ts`, `profile-targets-sync.ts`, `profile-calculations.ts`, `calorie-target.ts`, nutrition-service und alle abhängigen Provider. Verwende dieselbe fachliche Logik wie bei der gültigen Ersteinrichtung.

1. Wechsel von Aufbau zu Diät, Erhaltung und zurück. Vorschau für Ziel, kcal, Protein, Kohlenhydrate und Fett. Nach Bestätigung Profil, Ziel und Sollwerte konsistent speichern. Bei manuell gesetzten Makros oder Kalorien die vorhandenen Regeln beachten. Vor einem notwendigen Überschreiben die Wahl zwischen manuell behalten und neu berechnen erklären.
2. Aktualisiere Home, verbleibende kcal, Makros, Ernährung, aktive Pläne soweit zielabhängig, Profil, Einstellungen, Coach-Kontext und künftige Planvorschläge sofort. Keine erzwungene Neuanmeldung und kein Vollreload. Bestehende Trainingspläne nicht ungefragt ersetzen. Historische Buchungen, Trainings und vergangene Zielstände erhalten. Keine doppelte Gutschrift der Uhr.
3. Prüfe Speichern bei langsamer Verbindung, Doppeltipp, zwei schnellen Zielwechseln, Serverfehler, zweitem Tab und Reload. Fehlgeschlagene Speicherung darf keinen neuen Zielwert als dauerhaft gespeichert anzeigen. Eine alte Antwort darf einen neueren Stand nicht überschreiben.
4. Kontrolliere Profilangaben, Theme, Akzent, Geräte, Datenschutz und Navigation zu den bestehenden Account-Funktionen. Prüfe reguläres Abmelden, Zurück nach Logout, erneute Anmeldung, Passwort vergessen, ungültigen oder abgelaufenen Link, gültigen einmaligen Reset und anschließend die Anmeldung ausschließlich isoliert mit synthetischem Konto und sicherem lokalem Mail-Testweg. Keine echten E-Mails, keine Tokens in Belegen. Falls der Mail-Testweg fehlt, markiere die betroffene Strecke offen. Keine funktionale Auth-Änderung.

**Abnahme** – Nutze ein synthetisches Profil mit bereits erfasster Mahlzeit. Prüfe vorher und nachher die Übereinstimmung von zentral berechnetem Ziel, angezeigten Makros, Restbudget und Coach. Derselbe Benutzer sieht nach erneutem Laden dasselbe Ergebnis. Ein zweites Konto bleibt unberührt.

## Phase 10 · Start und Navigation beschleunigen

**Prompt** – Optimiere gemessene Wartezeiten. Der obere Teil von Home und häufige Wechsel zwischen Training, Ernährung, Fortschritt, Coach und Einstellungen haben Vorrang. Nutze app-init, app-init-perf, persistent-cache, client-cache, bootstrap, nav-cache-warmer, post-login-cache, app-client-shell und die existierenden Provider.

1. Verwende die Ausgangsmessung aus Phase 0. Vergleiche gleichartige lokale Produktionsbuilds mit identischem Datenbestand und Gerätesimulation. Miss kalten Start, warmen Start, ersten nutzbaren Inhalt, Menüreaktion, Zeit bis zu aktuellen Daten, API-Anzahl, Übertragungsgröße und Datenbankabfragen. Mindestens fünf vergleichbare warme Läufe je Kernpfad, Median und langsamsten Lauf ausweisen. Trenne lokale Messung von ungeprüfter Vercel-Performance.
2. Als Arbeitsziel soll ein warmer Menüwechsel mit gültigem Cache binnen 100 ms sichtbar reagieren und binnen 300 ms nutzbaren Inhalt zeigen. Miss die Dauer bis Home verwendbar ist separat. Ein Skeleton zählt nicht als nutzbarer Inhalt. Bei Verfehlung Ursache und Restzeit nennen. Keine künstliche Mindestladezeit.
3. Rendere gültige benutzerbezogene Daten sofort und aktualisiere gezielt im Hintergrund. Vereinige identische Requests. Parallelisiere unabhängige Abfragen. Entferne unnötige Warteketten und vollständige Reloads. Begrenze Vorladen auf wahrscheinliche Ziele. Teure Diagramme, Kamera und optionale KI erst bei Bedarf laden.
4. Keine 25.000 Lebensmittel, Übungsvolltexte, vollständigen Chats oder Wearable-Historien im initialen Bundle. Nutze serverseitige Filterung, schlanke Ergebnislisten, Pagination, selektive Abfragen und kontrollierte Nachladevorgänge. Miss Suchlatenz mit dem importierten Bestand. Keine Optimierung durch heimliche Verkürzung des Gesamtzeitraums.
5. Prüfe Kontowechsel, Logout, Mitternacht, Zeitzone, Zielwechsel, aktiven Plan, neuen Eintrag, gelöschte Messungen und Widerruf. Keine fremden oder veralteten Daten kurzzeitig anzeigen. Erhalte Scrollposition, Eingabefokus und laufende Trainings. Entferne neue Optimierungen ohne belegbaren Nutzen, falls sie Komplexität oder Fehler erhöhen.

**Abnahme** – Vorher-Nachher-Tabelle mit Bedingungen, Messwerten, Ursache und Änderung. Teste zusätzlich langsame Verbindung, Rückkehr aus dem Hintergrund und ungültigen Cache. Nutze die vorhandenen Tests für Bootstrap-Deduplizierung, Cache-Isolation, aktiven Ernährungsplan und Scroll-Wiederherstellung.

## Phase 11 · Abnahme und Abschluss

**Prompt** – Prüfe die geänderten Bereiche gemeinsam. Behebe reproduzierbare Fehler im freigegebenen Umfang. Wiederhole die betroffenen Tests. Veröffentliche nichts.

| Durchlauf | Beleg |
| --- | --- |
| Kataloge | Alle Eingaben bilanziert, IDs erhalten, Such- und Detailzugriff, zweiter Import ohne Duplikate |
| Training | Eigener Plan und persönlicher Vorschlag → aktiver Tag → Satz → Pause → Reload → Abschluss → Historie → Rekordkorrektur |
| Schnelltraining und Cardio | Ohne Plan starten, Übung ergänzen, Daten speichern, Summary und Verlauf abgleichen |
| Ernährung | Barcode oder Suche → Menge → Tagebuch → Kopie → Korrektur → Home → Zielwechsel |
| Geräte | Je Uhr eigene Nachweise für lokale Prüfung, reale Übertragung, Wiederholung, Korrektur, Widerruf und Löschung |
| Coach | Kein Key, kein externer Request, korrekte Antworten und Rückfragen, keine fremden oder widerrufenen Daten |
| Einstellungen | Zielwechsel, Abmeldung und zulässiger Passwort-Test mit bestätigtem Ergebnis |
| Oberfläche | Geänderte Kernansichten bei 320, 390, 768 und 1440 px, beide Themes, Tastatur, lange Texte und leere Zustände |
| Geschwindigkeit | Vergleich unter denselben Bedingungen, Datenkorrektheit und keine neue Regression |
| Technik | Relevante Tests, Typecheck, Lint, Build und dokumentierte Restwarnungen |

Dokumentiere die tatsächlichen Änderungen, Katalogherkunft, Hardwarewege, Testbedingungen und KI-Unterstützung für die Diplomarbeit. Kennzeichne gezielt die tatsächlich KI-generierten React-Abschnitte entsprechend den Schulvorgaben. Keine erfundene Urheberschaft. Keine pauschale Kennzeichnung einer ganzen Datei bei nur einzelnen betroffenen Abschnitten.

Halte bei offenen Freigaben einen vorbereiteten, getrennten Plan für die spätere produktive Migration und Veröffentlichung bereit. Prüfe erforderliche Reihenfolge, Backup, Verträglichkeit und Wiederherstellung nur anhand lokaler Informationen. Keine unaufgeforderte Produktionstätigkeit.

## Antwortformat und Wiederaufnahme

Arbeite innerhalb der Sitzung nach jeder Phase weiter, solange ein unabhängiger Schritt ausführbar ist. Keine langen Zwischenberichte und keine erneute Wiedergabe dieser Datei. Bei tatsächlicher Pause oder am Schluss höchstens acht kurze Zeilen im Chat. Ausführliche Nachweise bleiben im Projekt.

- **Erledigt** – konkrete Funktionen und wichtigste geänderte Module
- **Kataloge** – echte Zahlen für Lebensmittel, Übungen und ungelöste Konflikte
- **Geprüft** – Tests und tatsächlich beobachtete Ergebnisse
- **Geräte** – je Anbieter lokal vorbereitet oder real bestätigt
- **Tempo** – gemessene Vorher-Nachher-Werte, falls vorhanden
- **Offen** – konkrete Blocker und dafür benötigte Entscheidung
- **Nächster Schritt** – Phase, Teilaufgabe und Einstiegspunkt

Bei Wiederaufnahme genügt diese Anweisung.

> RESUME – Lies NEXFORM_FINAL.md, beachte die Projektregeln und den zuletzt belegten Stand. Fahre mit der nächsten ausführbaren Teilaufgabe fort. Wiederhole keine bereits belegte Inventur und keine unveränderten Importläufe.
