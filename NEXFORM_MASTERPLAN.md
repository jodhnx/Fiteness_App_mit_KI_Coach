# NEXFORM – MASTER DEVELOPMENT PLAN

**Version 1.0 · Stand 17.12.2026 · Zielversion NEXFORM 1.0 Production Release**

| Projekt | NEXFORM – Fitness-App mit KI-Coach und Vitaldatenintegration |
|---|---|
| Diplomarbeit | HTL Mödling – Elektronik und Technische Informatik |
| Entwickler | Benjamin Streitriegl und Dominik Butka |
| Abgabetermin | 02.04.2027 |

> **Schnellstart für Benni**  
> Speichere diese Datei als `NEXFORM_MASTERPLAN.md` und das unveränderte Archiv `NEXFORM_DATABASE_EXPORT.zip` im Projektordner neben `package.json`. Öffne diesen Ordner in Cursor. Die Datei `NEXFORM_PROGRESS.md` entsteht erst in Phase 0. Die kopierfertigen [Cursor-Befehle](#cursor-befehle) stehen am Ende. Die Beispiele in diesem Dokument sind keine automatisch auszuführenden Aufträge.

## Phasenübersicht

| Phase | Aufgabe | Zuständig |
|---|---|---|
| [0](#phase-0) | Entwicklungsstand überprüfen | Gemeinsam |
| [1](#phase-1) | Trainingssystem perfektionieren | Benjamin |
| [2](#phase-2) | Ernährung und Lebensmitteldatenbank | Benjamin |
| [3](#phase-3) | Smartwatch und Gesundheitsdaten | Dominik |
| [4](#phase-4) | KI-Coach perfektionieren | Dominik |
| [5](#phase-5) | Vollständige Systemintegration | Gemeinsam |
| [6](#phase-6) | Premium UI/UX und Performance | Benjamin |
| [7](#phase-7) | Qualitätssicherung und Sicherheit | Gemeinsam |
| [8](#phase-8) | Produktionsrelease und Diplomarbeit | Gemeinsam |

## 1. Auftrag an Cursor AI

Du arbeitest als erfahrener Senior Full-Stack Developer, Softwarearchitekt, Datenbankentwickler, UI/UX-Designer und Quality Assurance Engineer an der bestehenden Fitness-App NEXFORM.

Diese Datei ist die zentrale Entwicklungsgrundlage für alle weiteren Arbeitsschritte. Die Anwendung ist bereits umfangreich entwickelt.

Deine Aufgabe ist es, die bestehende Anwendung schrittweise zu vervollständigen, technische Probleme zu beheben, vorhandene Funktionen zu verbessern und das gesamte System für einen zuverlässigen produktiven Einsatz vorzubereiten.

Vermeide unnötige Neuentwicklungen. Prüfe vor jeder Implementierung, welche Funktionen bereits vorhanden sind und welche Teile tatsächlich fehlen. Der aktuell vorhandene lokale Quellcode hat Vorrang vor den historischen Angaben in diesem Dokument.

## 2. Steuerung der Entwicklung

Der Benutzer wird kurze Arbeitsaufträge geben.

- Mache Phase 0.
- Starte Phase 1.
- Mache Phase 1.2 vollständig.
- Fahre mit der nächsten Phase fort.
- Kontrolliere Phase 2.
- Behebe die offenen Fehler aus Phase 3.
- Zeige mir den aktuellen Entwicklungsstand.
- Mache dort weiter, wo du aufgehört hast.

### Verhalten bei einem Phasenauftrag

1. Lies die allgemeinen Entwicklungsregeln.
2. Lies den gespeicherten Fortschritt, sofern vorhanden.
3. Lies die angeforderte Phase.
4. Untersuche nur die relevanten Projektdateien.
5. Ermittle bereits vorhandene Implementierungen.
6. Bearbeite die fehlenden oder fehlerhaften Bestandteile im Rahmen des Auftrags. Phase 0 bleibt eine reine Analyse.
7. Teste die vorgenommenen Änderungen.
8. Behebe selbstständig auftretende Fehler innerhalb des Auftrags.
9. Aktualisiere den Entwicklungsfortschritt.
10. Gib einen kurzen Abschlussbericht aus.

Wenn eine komplette Phase angefordert wird, bearbeite alle zugehörigen Unterphasen selbstständig, soweit technisch möglich. Beginne keine weitere Hauptphase ohne entsprechenden Auftrag.

Wenn eine Unterphase bereits vollständig implementiert ist, prüfe ihre Funktion und überspringe unnötige Änderungen.

Wenn ein echter Gerätetest, ein externer API-Zugang oder eine andere externe Voraussetzung fehlt, dokumentiere den offenen Punkt und arbeite an allen unabhängigen Bestandteilen weiter.

Eine Phase darf nicht als vollständig abgeschlossen markiert werden, wenn notwendige Abnahmetests noch fehlen.

## 3. Verbindliche Entwicklungsregeln

### 3.1 Bestehende Anwendung schützen

- Kein vollständiger Neuaufbau der Anwendung.
- Keine unnötigen Refactorings.
- Keine parallelen Implementierungen bestehender Funktionen.
- Keine Entfernung funktionierender Features.
- Keine Änderung fremder, unabhängiger Arbeitsbereiche.
- Keine Überschreibung ungesicherter Änderungen.
- Bestehende Komponenten und Services wiederverwenden.
- Bestehende Architektur und Namenskonventionen beachten.
- Keine neuen Dependencies ohne technischen Nutzen.
- Keine pauschalen Framework-Updates.
- Keine Änderungen außerhalb der angeforderten Phase.

### 3.2 Authentifizierung – gesperrter Bereich

Der bestehende Login- und Authentifizierungsablauf ist fix.

Ohne ausdrücklichen Benutzerauftrag dürfen folgende Bereiche nicht funktional verändert werden:

- Login
- Registrierung
- Google Login
- NextAuth-Konfiguration
- Auth-Callbacks
- Session-Handling
- Passwortverwaltung
- Auth-Middleware
- Login-Redirects
- Bestehende Gastanmeldung

Bestehende Authentifizierungsfunktionen dürfen für die Autorisierung neuer API-Routen verwendet werden. Keine Umgestaltung des bestehenden Auth-Systems. Sollte ein Problem innerhalb des gesperrten Bereichs entdeckt werden, dokumentiere es separat.

### 3.3 Datenbanksicherheit

- Keine produktiven Daten löschen.
- Kein `prisma migrate reset`.
- Kein `db push --accept-data-loss`.
- Keine automatischen produktiven Migrationen.
- Keine automatische Ausführung bestehender Seed-Skripte.
- Keine Veränderung produktiver Umgebungsvariablen.
- Keine Offenlegung von API-Keys, Tokens oder Passwörtern.
- Keine echten Gesundheitsdaten in Testausgaben.
- Bestehende IDs und Datenbankrelationen erhalten.
- Datenbankänderungen möglichst additiv durchführen.
- Migrationen und Imports zuerst isoliert testen.
- Produktive Schreibvorgänge nur nach ausdrücklicher Freigabe.

Bestehende Datenschutz- und Sicherheitsmaßnahmen müssen erhalten bleiben.

- Private Fortschrittsbilder bleiben privat.
- Der Bucket `progress-photos` bleibt privat.
- Jeder Benutzer darf nur die eigenen persönlichen Daten sehen.
- Benutzerbezogene Caches dürfen keine fremden Daten enthalten.
- Wearable-Verbindungen müssen eindeutig einem Benutzer gehören.
- Bereits implementierte Sicherheitskorrekturen C1 bis C5 erhalten.

### 3.4 Git und Deployment

Ohne ausdrücklichen Auftrag:

- Kein `git commit`.
- Kein `git push`.
- Kein Merge.
- Kein Branch-Wechsel.
- Kein Zurücksetzen lokaler Änderungen.
- Kein automatisches Deployment.
- Keine Änderung der Produktionsumgebung.

## 4. Tokensparende Arbeitsweise

Der Benutzer verwendet Cursor mit begrenzten AI-Credits. Arbeite deshalb effizient und zielgerichtet.

- Keine vollständige Repository-Analyse bei jeder Phase.
- Keine wiederholte Analyse bereits dokumentierter Bereiche.
- Verwende gezielte Dateisuche und Symbolsuche.
- Lies nur die notwendigen Codeabschnitte.
- Gib keine vollständigen Dateien im Chat aus.
- Vermeide lange Erklärungen und Wiederholungen.
- Keine unnötigen Planungsdokumente.
- Keine ständig wiederholten Builds.
- Verwende während der Entwicklung gezielte Tests.
- Führe vollständige Builds an sinnvollen Meilensteinen aus.
- Große JSON-Dateien niemals vollständig in den AI-Kontext laden.
- Große Datensätze durch lokale Skripte analysieren.
- Nur aggregierte Ergebnisse und wenige Beispiele ausgeben.

Bei einem neuen Chat müssen grundsätzlich nur folgende Dateien gelesen werden:

1. `NEXFORM_MASTERPLAN.md` – Regeln und relevante Phase, für die Kataloge zusätzlich Kapitel 7.
2. `NEXFORM_PROGRESS.md` – sofern schon vorhanden.
3. Für die aktuelle Aufgabe relevante Quelldateien.

### Fortschrittsdatei

Erstelle in Phase 0 einmalig `NEXFORM_PROGRESS.md`. Verwende diese Datei anschließend als zentrale Fortschrittsübersicht. Halte sie kompakt.

Sie enthält:

- Aktueller Git-Stand
- Aktuelle Phase
- Status jeder Haupt- und Unterphase
- Bereits abgeschlossene Arbeitspakete
- Wichtige technische Entscheidungen
- Offene Fehler
- Ausgeführte Tests
- Ausstehende Gerätetests
- Nächster sinnvoller Arbeitsschritt

Verwende folgende Statuswerte:

`[OFFEN]` · `[IN ARBEIT]` · `[IMPLEMENTIERT]` · `[GETESTET]` · `[GERÄTETEST OFFEN]` · `[BLOCKIERT]` · `[ABGESCHLOSSEN]`

Pro Arbeitspaket genügt eine Zeile mit Nummer, Status, Beleg oder Testergebnis und offenem Schritt. Aktualisiere vorhandene Zeilen, statt den bisherigen Verlauf immer wieder anzuhängen.

Ändere diesen Masterplan nicht selbstständig. Aktualisiere stattdessen die Fortschrittsdatei.

## 5. Projektkontext

### Bestehender Technologie-Stack

Bekannter Projektstand:

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Bestehende UI-Komponenten
- PostgreSQL
- Prisma ORM
- Supabase
- NextAuth
- OpenAI API
- Recharts
- Vercel
- PWA-Funktionalität
- Health Auto Export

Überprüfe die tatsächlich installierten Versionen und die lokale Architektur anhand des Projekts. Keine unnötige Änderung des Technologie-Stacks.

### Qualitätsvorbilder

Orientiere dich funktional an:

- Hevy – Trainingsaufzeichnung
- Strong – Trainingsbedienung
- YAZIO – Ernährungstracking
- MacroFactor – Ernährungsanalyse
- WHOOP – Gesundheitsauswertung
- Apple Health – Vitaldatenübersicht
- Strava – Trainingsstatistiken

NEXFORM behält seine eigenständige Designsprache, Markenidentität und Navigation.

### Aufgabenverteilung

| Benjamin Streitriegl | Dominik Butka | Gemeinsam |
|---|---|---|
| Home-Dashboard | KI-Coach | Systemintegration |
| Benutzeroberfläche | Gesundheitsdaten | Qualitätssicherung |
| Trainingssystem | Wearable-Integration | Dokumentation |
| Übungsdatenbank | Fortschrittsanalyse | Produktionsrelease |
| Ernährung | Intelligente Auswertungen | |
| Lebensmitteldatenbank | | |

## 6. Bisheriger Entwicklungsstand

Historisch untersuchtes GitHub-Repository: [jodhnx/Fiteness_App_mit_KI_Coach](https://github.com/jodhnx/Fiteness_App_mit_KI_Coach)

Untersuchter Commit vom 13.12.2026: [99e62c231bac296cb384e34c6234e2e10d2ddc9c](https://github.com/jodhnx/Fiteness_App_mit_KI_Coach/commit/99e62c231bac296cb384e34c6234e2e10d2ddc9c)

Der lokale Entwicklungsstand kann neuer sein. Insbesondere die Health-Auto-Export-Integration wurde möglicherweise bereits lokal weiterentwickelt.

### Bereits untersuchte Tests

| Testskript | Erfolgreiche Einzelprüfungen |
|---|---:|
| `scripts/test-workout-metrics.ts` | 46 |
| `scripts/test-wearable-foundation.ts` | 36 |
| `scripts/test-food-nutrition-consistency.ts` | 37 |
| `scripts/test-coach-engine.ts` | 17 |
| **Historisches Ergebnis** | **136 erfolgreich, 0 fehlgeschlagen** |

Diese Ergebnisse stammen aus einer isolierten Ausführung der betreffenden Skripte. Sie ersetzen keinen aktuellen Build, keine Datenbanktests und keine End-to-End- oder Gerätetests.

### Bekannte wichtige Projektdateien

**Training**

- `src/components/workout/live-workout.tsx`
- `src/app/api/workouts/plans/route.ts`
- `src/app/api/workouts/sessions/route.ts`
- `src/app/api/workouts/sessions/[id]/route.ts`
- `src/app/api/workouts/analytics/route.ts`
- `src/app/api/exercises/route.ts`
- `src/lib/workout-metrics.ts`
- `src/lib/workout-input.ts`
- `src/lib/live-session-draft.ts`
- `src/lib/live-rest-timer.ts`

**Ernährung**

- `src/app/api/food/search/route.ts`
- `src/app/api/food/barcode/[ean]/route.ts`
- `src/app/api/food/import/route.ts`
- `src/lib/food/food-database-service.ts`
- `src/lib/food/nutrition-search-service.ts`
- `src/lib/food/food-search-rank.ts`
- `src/lib/food/food-access.ts`
- `src/lib/food/food-region.ts`
- `src/lib/food/food-synonyms.ts`
- `src/lib/food/open-food-facts-client.ts`
- `src/lib/food-macros.ts`

**Wearables**

- `src/app/(app)/geraete/page.tsx`
- `src/app/api/wearables/route.ts`
- `src/app/api/wearables/sync/route.ts`
- `src/lib/wearables/`
- `docs/wearables/PHASE_1_ARCHITECTURE.md`

**KI-Coach**

- `src/app/api/coach/chat/route.ts`
- `src/lib/openai.ts`
- `src/lib/coach-engine/`
- `src/lib/coach-context/`
- `src/lib/coach-context-engine.ts`
- `src/lib/coach-actions.ts`
- `src/lib/intelligence/`

**Datenbank**

- `prisma/schema.prisma`
- `prisma/migrations/`
- `prisma/seed-foods.ts`
- `prisma/seed-exercises.ts`

Dateipfade können sich im lokalen Stand geändert haben. Suche bei Abweichungen gezielt nach der bestehenden Funktion.

## 7. Bereitgestellter Datenbankexport

**Verbindlich für Phase 0.4, Phase 1.1 und Phase 2.** Der Benutzer hat bereits eine umfangreiche externe Lebensmittel- und Übungsdatenbank erstellen lassen.

Dateiname: `NEXFORM_DATABASE_EXPORT.zip`

Diese Datei befindet sich im Projektordner oder wird vom Benutzer dort bereitgestellt.

**Keine neue große Lebensmittel- oder Übungsdatenbank durch KI erstellen.** Die Aufgabe besteht in der sicheren Integration des vorhandenen Exports in das bestehende NEXFORM-System.

### 7.1 Überprüfter Inhalt

Exportversion 1.0.0 · Verarbeitungsdatum 14.12.2026

| Datenbestand | Anzahl |
|---|---:|
| Übungen | 533 |
| Lebensmittel | 25.675 |
| Österreichische Einzelhandelsprodukte laut Export | 17.486 |
| Generische Lebensmittel | 8.189 |
| Gültige GTIN-Barcodes | 17.298 |
| Open-Food-Facts-Codes | 17.486 |
| OFF-Codes ohne gültige GTIN | 188 |
| Unterschiedliche Marken laut Export | 4.193 |
| Lebensmittel mit Ballaststoffangaben | 16.242 |
| Dokumentierte Dichteumrechnungen | 707 |
| Übungen mit Bild-URL | 90 |

Die README enthält teilweise veraltete Mengenangaben. Die tatsächlichen Hauptdateien und deren validierte Inhalte haben Vorrang.

SHA-256 des bereitgestellten ZIP-Archivs:

```text
3861fc13deb9872392ed8a9bb5262da30cd4fe6b60e62206e9c6f87fab951014
```

### 7.2 Exportstruktur

Stammverzeichnis im ZIP: `NEXFORM_DATABASE_EXPORT/`

| Verzeichnis | Dateien und Unterordner |
|---|---|
| `01_TRAINING/` | `exercises.json`, `exercise_metadata.json`, `exercise_categories.json`, `exercise_aliases.json`, `exercise_alternatives.json`, `chunks/` |
| `02_FOOD/` | `foods.json`, `foods_generic.json`, `foods_austria.json`, `foods_germany.json`, `foods_switzerland.json`, `food_metadata.json`, `food_aliases.json`, `food_categories.json`, `food_portions.json`, `food_tags.json`, `chunks/` |
| `03_VALIDATION/` | `validation_report.json`, `barcode_validation.json`, `duplicate_report.json`, `conflicting_records.json`, `rejected_records.json`, `existing_catalog_comparison.json`, `missing_values.json`, `enrichment_report.json` |
| `04_SOURCES/` | `sources.json`, `licenses.json`, `attribution.json`, `source_statistics.json` |
| `05_SCRIPTS/` | `import-nexform-catalog.ts`, weitere Python-Hilfsskripte und Quelldateien |
| `06_SCHEMA/` | `exercise.schema.json`, `exercise_metadata.schema.json`, `food.schema.json`, `food_metadata.schema.json` |
| Stammverzeichnis | `manifest.json`, `statistics.json`, `checkpoint.json`, `README.md` |

### 7.3 Verbindliche Importregeln

Die beiden Hauptdatenquellen sind ausschließlich:

- `01_TRAINING/exercises.json`
- `02_FOOD/foods.json`

Die regionalen JSON-Dateien sind Teilmengen. Die Chunk-Dateien enthalten gemeinsam dieselben Datensätze wie die jeweiligen Hauptdateien. Niemals Hauptdatei, regionale Dateien und Chunks zusätzlich zueinander importieren.

Metadaten werden über den jeweiligen `slug` verknüpft. Keine unbekannten Metadatenfelder ungeprüft an Prisma `createMany` übergeben.

Keine `rejected_records` oder ungeklärten Konfliktdatensätze als eigenständige Produkte importieren. Keine Lebensmittel, Hersteller, Barcodes, Nährwerte oder Übungen erfinden.

Fehlende Nährwerte bleiben unbekannt. Ein fehlender Wert darf nicht automatisch als 0 gelten.

### 7.4 Bekannte Besonderheiten des Exports

Die Hauptdateien wurden unabhängig auf Datensatzanzahl, eindeutige Slugs und Metadatenzuordnung untersucht.

- Alle 533 Übungs-Slugs sind eindeutig.
- Alle 25.675 Lebensmittel-Slugs sind eindeutig.
- Die 17.298 enthaltenen GTIN-Barcodes wurden auf ihre Prüfziffer überprüft.
- Die vorhandenen im Manifest erfassten Dateien stimmen mit den angegebenen SHA-256-Prüfsummen überein.
- Das Manifest enthält drei zusätzliche Python-Cache-Dateien, die im ZIP fehlen. Diese `__pycache__`-Dateien sind für den Import irrelevant und müssen nicht wiederhergestellt werden.
- Der interne Validierungsbericht enthält eine Warnung zum Datensatz `legumes-sojamehl-vollfett`. Diesen Datensatz fachlich prüfen und gegebenenfalls bis zur Klärung vom Import ausschließen.

### 7.5 Mitgeliefertes Importskript

Vorhanden: `05_SCRIPTS/import-nexform-catalog.ts`

Dieses Skript ist eine Ausgangsbasis. Es darf nicht ungeprüft gegen die produktive Datenbank ausgeführt werden.

1. Der angegebene Parameter wird im Code als `--dir=...` verarbeitet.
2. Das Skript verarbeitet Lebensmittel und Übungen gemeinsam. Für die phasenweise Entwicklung müssen beide Bereiche unabhängig importierbar sein.
3. Die aktuelle Wiederaufnahmefunktion kann Datensätze überspringen, weil bereits importierte Einträge aus der Kandidatenliste entfernt und zusätzlich gespeicherte Positionszähler verwendet werden.
4. Mehrfachausführung und Wiederaufnahme müssen deshalb vor dem produktiven Einsatz zuverlässig getestet werden. Bei jedem Neustart die verbleibenden Kandidaten neu bestimmen und ab deren Anfang arbeiten oder eine stabile Position in der unveränderten Quelle verwenden.
5. `skipDuplicates` allein genügt nicht als vollständiger Nachweis eines erfolgreichen Imports.
6. Das Skript importiert nur Hauptdaten und berücksichtigt die zusätzliche Metadatenintegration noch nicht vollständig.

Entwickle bei Bedarf einen kleinen projektkompatiblen Importer auf Basis des vorhandenen Skripts. Keine neue Datenbank generieren.

### 7.6 Technische Importanforderungen

- Sicheres Entpacken ohne Pfadüberschreitungen.
- Export nicht in öffentlich erreichbare Verzeichnisse legen.
- Importdateien nicht in das Frontend-Bundle aufnehmen.
- Exportarchiv und temporäre Daten von Git ausschließen.
- Keine fremden Skripte ungeprüft ausführen.
- Prisma-Schema vor dem Import vergleichen.
- Dry-Run als Standardmodus.
- Getrennte Modi für `exercises` und `foods`.
- Übungen in Batches von ungefähr 100 verarbeiten.
- Lebensmittel in Batches von ungefähr 500 verarbeiten.
- Bestehende Datensätze schützen.
- Keine bestehenden IDs ersetzen.
- Keine privaten Lebensmittel überschreiben.
- Duplikate über `slug`, `barcode` und `offCode` prüfen.
- Barcodes immer als String behandeln.
- Führende Nullen erhalten.
- Wiederholte Imports müssen idempotent sein.
- Abbruch und Wiederanlauf zuverlässig unterstützen.
- Fehlerhafte Datensätze separat protokollieren.
- Keine Datenbank-URLs oder privaten Daten protokollieren.

Nach einem Import müssen folgende Zahlen vorliegen:

- Eingelesene Datensätze
- Valide Datensätze
- Bereits vorhandene Datensätze
- Neu eingefügte Datensätze
- Konflikte
- Zurückgestellte Datensätze
- Fehler
- Tatsächlich vorhandene Datensätze nach dem Import

Alle Datensätze müssen nachvollziehbar einer Kategorie zugeordnet werden können. Beim zweiten Lauf mit unveränderter Quelle und gleichem Bestand werden null neue Datensätze erwartet.

### 7.7 Quellen und Lizenzen

Die Exportdateien enthalten unter anderem Daten aus:

- Open Food Facts
- Bundeslebensmittelschlüssel 4.0
- Schweizer Nährwertdatenbank
- Eigenständig formulierten Übungstexten

Prüfe die tatsächlichen Quellen- und Lizenzangaben aus `04_SOURCES` vor der öffentlichen Veröffentlichung. Erstelle eine passende Quellenübersicht innerhalb der App, beispielsweise unter Einstellungen → Datenquellen.

Berücksichtige insbesondere die mitgelieferten Hinweise zu ODbL, CC BY und den erforderlichen Quellenvermerken. Bilder und externe URLs gesondert auf Nutzbarkeit und Verfügbarkeit prüfen.

---

<a id="phase-0"></a>

## Phase 0 – Entwicklungsstand überprüfen

**Priorität KRITISCH · Gemeinsam · Ziel: Verlässliche Grundlage für alle weiteren Phasen**

Phase 0 ist eine Analysephase. Keine funktionalen Änderungen am Anwendungscode, keine automatischen Fehlerbehebungen, keine Datenbankmigration und kein Import. Einzige reguläre neue Projektdatei dieser Phase ist `NEXFORM_PROGRESS.md`.

### 0.1 Lokalen Projektstand ermitteln

Überprüfe:

- Projektstruktur, `package.json` und Lockfile
- Aktuelle Framework-Versionen und installierte Abhängigkeiten
- Git-Branch, Git-HEAD, Git-Status und nicht eingecheckte Änderungen
- Bestehende Projektdokumentation
- Vorhandene Cursor-Regeln und Entwicklungsberichte

Verwende unter anderem:

```shell
git status --short
git branch --show-current
git rev-parse HEAD
git log -5 --oneline
```

Keine Änderungen am Git-Stand vornehmen.

### 0.2 Technische Funktionsanalyse

Untersuche gezielt folgende Bereiche:

- Home-Dashboard
- Training und Trainingspläne
- Übungsdatenbank
- Ernährung und Lebensmitteldatenbank
- Barcode-Scanner
- KI-Coach
- Smartwatch-Anbindung und Health Auto Export
- Fortschritt und Gesundheitsdashboard
- Einstellungen
- Datenbankstruktur
- Caching

Unterscheide je Funktion:

- Vollständig implementiert und getestet
- Implementiert, aber unzureichend getestet
- Teilweise implementiert
- Fehlerhaft
- Fehlend
- Externer Gerätetest notwendig

Wichtige Feststellungen immer durch konkrete Dateien, Funktionen oder Tests belegen.

### 0.3 Datenbank überprüfen

Überprüfe das tatsächliche Prisma-Schema. Besonders relevant:

- `User`
- `ExerciseLibrary`, `WorkoutPlan`, `WorkoutDay`, `WorkoutExercise`, `WorkoutSession`, `WorkoutSet`
- `FoodItem`, `Meal`, `MealItem`, `NutritionPlan`
- `AIChat`, `AIChatMessage`
- `WearableConnection`, `WearableMeasurement`, `WearableSleepSession`, `WearableSyncLog`, `DailyHealthMetric`

Prüfe das Vorhandensein der Modelle und deren Relationen, ohne Modelle ausschließlich wegen dieser Liste anzulegen. Prüfe vorhandene Migrationen und mögliche Schemaabweichungen.

### 0.4 Datenbankexport untersuchen

Suche `NEXFORM_DATABASE_EXPORT.zip`. Prüfe ausschließlich lesend:

- Integrität und Exportversion
- Hauptdateien und Datensatzanzahlen
- Feldtypen und Enum-Kompatibilität
- Metadatenstruktur
- Vorhandenes Importskript
- Konflikte mit dem lokalen Prisma-Schema

Noch keinen Import durchführen. Falls das ZIP fehlt, dokumentiere dies und führe alle anderen Prüfungen trotzdem aus.

### 0.5 Bestehende Tests und Build

Ermittle die tatsächlich verfügbaren Testbefehle. Führe soweit sicher und lokal möglich aus:

- TypeScript-Prüfung
- ESLint
- Prisma-Schemavalidierung
- Bestehende Unit-Tests
- Relevante Integrationstests
- Produktionsbuild

Bevor Datenbanktests oder Builds ausgeführt werden, prüfe mögliche Seiteneffekte und die Zielumgebung. Verwende keine produktiven Daten für Schreibtests. Wenn ein Prüfskript getrackte Dateien verändern würde, verwende eine isolierte Kopie oder dokumentiere den ausgelassenen Schritt. Vergleiche den Git-Status vorher und nachher.

### 0.6 Ergebnis

Erstelle `NEXFORM_PROGRESS.md`. Dokumentiere kompakt:

- Ausgangszustand
- Kritische Fehler
- Aktueller Teststatus
- Bereits vorhandene Funktionen
- Fehlende Funktionen
- Status des Datenbankexports
- Status der Wearable-Anbindung
- Empfohlene nächste Unterphase

**Abnahme**

- Tatsächlicher Entwicklungsstand ist dokumentiert.
- Offene Fehler sind priorisiert.
- Keine vorhandenen Funktionen wurden verändert.
- Die weitere Entwicklung kann gezielt beginnen.

---

<a id="phase-1"></a>

## Phase 1 – Trainingssystem perfektionieren

**Priorität SEHR HOCH · Benjamin · Qualitätsziel: Hevy und Strong als funktionale Orientierung**

### 1.1 Übungsdatenbank integrieren

Verwende ausschließlich den bereitgestellten Export aus `NEXFORM_DATABASE_EXPORT.zip`. Hauptdatei: `01_TRAINING/exercises.json` mit **533 vorhandenen Übungen**.

| Muskelgruppe | Anzahl | Muskelgruppe | Anzahl |
|---|---:|---|---:|
| CHEST | 53 | BACK | 63 |
| SHOULDERS | 63 | BICEPS | 34 |
| TRICEPS | 36 | LEGS | 110 |
| ABS | 62 | CARDIO | 56 |
| CALVES | 27 | FOREARMS | 29 |

| Ausführungsart | Anzahl |
|---|---:|
| REPETITIONS | 317 |
| REPETITIONS_PER_SIDE | 113 |
| DURATION | 64 |
| DISTANCE | 28 |
| DURATION_PER_SIDE | 11 |

Das bestehende Prisma-Modell `ExerciseLibrary` enthält unter anderem folgende Felder:

- `slug`, `name`, `muscleGroup`, `difficulty`
- `description`, `instructions`, `equipment`
- `primaryMuscles`, `secondaryMuscles`, `isCompound`, `imageUrl`

Vergleiche diese Struktur mit dem lokalen Schema.

**Aufgaben**

1. Vorhandene Übungen mit dem Export vergleichen.
2. Bestehende Slugs und IDs erhalten.
3. Bereits referenzierte Übungen nicht löschen.
4. Trainingshistorie und persönliche Rekorde erhalten.
5. Konflikte zwischen alten und neuen Übungen dokumentieren.
6. Neue Übungen sicher importierbar machen.
7. Metadaten über `slug` verknüpfen.
8. Bestehende Such- und Filterfunktionen erweitern.
9. Import zuerst gegen eine isolierte Testdatenbank prüfen.

Folgende Metadaten sinnvoll nutzbar machen:

- Englischer Übungsname und alternative Bezeichnungen
- Trainingskategorie und Bewegungsmuster
- Trainingsort und benötigtes Equipment
- Ausführungsart und einseitige Ausführung
- Häufige Fehler
- Einfachere Alternative und alternative Übungen
- Trainingsziel und Coaching-Hinweise

Die Metadaten enthalten unter anderem die Kategorie `MOBILITY`. Nicht jedes zusätzliche Feld muss unmittelbar als eigene Prisma-Spalte angelegt werden. Wähle die einfachste wartbare und performante Lösung.

Bei fehlenden Bildern einen hochwertigen vorhandenen Fallback verwenden. Keine erfundenen Bild-URLs oder automatischen Bilddownloads.

**Abnahme**

- Alle 533 Exportübungen sind verarbeitet oder nachvollziehbar als bestehend beziehungsweise Konflikt dokumentiert.
- Keine doppelten Einträge durch erneuten Import.
- Bestehende Trainingspläne funktionieren weiterhin.
- Übungen lassen sich auf Deutsch und Englisch suchen.
- Muskelgruppen- und Equipmentfilter funktionieren.

### 1.2 Übungsbibliothek und Detailansicht

Überprüfe und vervollständige:

- Schnelle Suche
- Favoriten und zuletzt verwendete Übungen
- Filter nach Muskelgruppe, Equipment, Schwierigkeitsgrad, Trainingsort und Trainingskategorie
- Eigene Übungen
- Alternative Übungen
- Übungsaustausch während des Trainings

**Detailansicht**

- Deutscher und englischer Name
- Hauptmuskelgruppen und sekundäre Muskelgruppen
- Equipment und Schwierigkeitsgrad
- Beschreibung und schrittweise Ausführung
- Häufige Fehler und Coaching-Hinweise
- Leichtere Alternativen
- Persönliche Trainingshistorie und persönliche Rekorde

Die 533 Übungen müssen auch bei begrenzten API-Ergebnissen vollständig auffindbar sein. Keine unnötige Übertragung aller Detaildaten auf jeder Seite.

### 1.3 Trainingsplaner

Überprüfe und vervollständige:

- Trainingsplan erstellen, bearbeiten, duplizieren und archivieren
- Trainingstage hinzufügen und verschieben
- Übungen hinzufügen und austauschen
- Reihenfolge per Drag-and-drop
- Individuelle Satzanzahl, Wiederholungsbereiche und Gewichtsvorgaben
- Individuelle Pausenzeiten
- RPE und RIR
- Aufwärmsätze, Arbeitssätze, Dropsätze und Supersätze
- Übungsnotizen und Trainingsvorlagen

**Anforderungen**

- Mobile Bedienbarkeit und verständliche Eingabefelder.
- Keine verlorenen Änderungen.
- Bestehende Trainingspläne bleiben kompatibel.
- Keine unnötigen vollständigen Seitenneuladungen.
- Persistenz nach Neustart überprüfen.

### 1.4 Live-Training und Speichersicherheit

**Dieser Bereich besitzt besonders hohe Priorität.**

Bekanntes Risiko im historischen Stand in `src/components/workout/live-workout.tsx`:

Änderungen an einem Satz werden teilweise um 400 ms verzögert gespeichert. Eine laufende Anfrage für dieselbe Satz-ID kann dazu führen, dass ein weiterer Speichervorgang frühzeitig beendet wird. Überprüfe dieses Verhalten zuerst reproduzierbar.

**Regressionstest**

1. Ersten PATCH-Request um 1,5 Sekunden verzögern.
2. Gewicht von 80 kg auf 82,5 kg ändern.
3. Nach 600 ms auf 85 kg ändern.
4. Training abschließen. Wiederhole den Versuch einmal mit sofortigem Abschluss und einmal nach Ende der offenen Anfragen.
5. Seite neu laden.
6. Gewicht in Datenbank und Zusammenfassung kontrollieren.

**Erwartetes Ergebnis: 85 kg.**

Bei bestätigtem Fehler:

- Änderungen pro Satz zuverlässig puffern.
- Neueste Änderungen dürfen nicht verloren gehen.
- Veraltete Antworten dürfen aktuelle Werte nicht überschreiben.
- Ausstehende Speicherungen vor Abschluss abschließen.
- Fehlgeschlagene Speicherungen sichtbar machen.
- Erneuten Speicherversuch ermöglichen.
- Lokale Entwürfe bei Fehlern erhalten.
- Doppelte Abschlussanfragen sicher behandeln.

Zusätzlich überprüfen:

- Trainingsdauer
- Automatischer Pausentimer, Pause überspringen und verlängern
- Letztes Trainingsgewicht und letzte Wiederholungen
- Persönliche Rekorde und Live-Volumen
- Satz hinzufügen und löschen
- Übung während des Trainings hinzufügen
- Training pausieren, abbrechen und wiederherstellen
- Bildschirm sperren und entsperren
- App schließen und erneut öffnen

**Abnahme:** Ein vollständiges Training muss auch bei langsamer Internetverbindung zuverlässig gespeichert werden.

### 1.5 Unterschiedliche Trainingsarten

Berücksichtige die `executionType`-Metadaten des Exports. Ermögliche passende Eingaben für:

- Wiederholungen und Gewicht
- Wiederholungen pro Seite
- Körpergewicht
- Zeitbasierte Übungen
- Zeit pro Seite
- Distanzbasierte Übungen
- Cardio-Aktivitäten

Eine Plank darf keine künstliche Wiederholungszahl benötigen. Eine Laufübung darf kein erfundenes Trainingsgewicht benötigen.

Prüfe das bestehende `WorkoutSet`-Modell insbesondere hinsichtlich `durationSec` und fehlender Distanzfelder. Erweitere das Datenmodell nur bei tatsächlichem Bedarf.

### 1.6 Trainingsauswertung

Überprüfe und vervollständige:

- Trainingshistorie und Kalender
- Trainingsdauer und Trainingsfrequenz
- Gesamtvolumen und abgeschlossene Sätze
- Muskelgruppenvolumen pro Woche
- Persönliche Rekorde und Kraftentwicklung
- Geschätztes One-Rep-Maximum
- Vergleich zum letzten Training
- Fortschritt je Übung
- Wochen- und Monatsvergleich
- Trainingsverteilung und interaktive Diagramme

Unvollständige Sätze dürfen nicht als abgeschlossene Trainingsleistung gezählt werden. Zeit- und Distanzübungen getrennt von Gewichtstraining auswerten. Geschätzte Werte eindeutig kennzeichnen.

### 1.7 Trainingsabnahme

Teste mindestens:

- Neuen Trainingsplan mit mehreren Trainingstagen.
- Übungen aus dem importierten Katalog.
- Bearbeiten eines vorhandenen Plans.
- Vollständiges Live-Training.
- Schnelle Gewichtsänderungen.
- Pausentimer.
- Wiederherstellung.
- Persönlichen Rekord.
- Trainingsabschluss.
- Trainingshistorie nach Neustart.
- Kontowechsel.
- Training bei langsamer Verbindung.

Führe die bestehenden Trainingstests und ergänzte Regressionstests aus. **Echter Gerätetest auf einem Smartphone erforderlich.**

---

<a id="phase-2"></a>

## Phase 2 – Ernährung und Lebensmitteldatenbank

**Priorität SEHR HOCH · Benjamin · Qualitätsziel: YAZIO und MacroFactor**

### 2.1 Bestehende Lebensmitteldaten importieren

**Keine neue Lebensmitteldatenbank generieren.** Der Benutzer hat bereits eine fertige Datenquelle bereitgestellt. Verwende `NEXFORM_DATABASE_EXPORT.zip` → `02_FOOD/foods.json` mit **25.675 Lebensmitteln**.

Vergleiche das bestehende Prisma-Modell `FoodItem` mit:

- `slug`, `name`, `brand`, `category`
- `calories`, `proteinG`, `carbsG`, `fatG`, `fiberG`, `servingG`
- `barcode`, `offCode`, `dataSource`, `imageUrl`

Das bestehende Modell enthält zusätzlich eine `userId`. Globale Katalogprodukte verwenden `userId = null`, sofern dies weiterhin dem aktuellen lokalen Datenmodell entspricht. Private Lebensmittel dürfen niemals in globale Lebensmittel umgewandelt werden.

Implementiere die Importanforderungen aus Kapitel 7. Verwende den in Phase 1.1 gegebenenfalls bereits erweiterten Importer.

**Besondere Tests**

- Import in leere Testdatenbank.
- Import in Testdatenbank mit vorhandenen Produkten.
- Mehrfacher Import.
- Abbruch nach mehreren Batches.
- Wiederaufnahme desselben Imports.
- Konflikt zwischen `slug` und `barcode`.
- Konflikt mit privatem Lebensmittel.
- Barcode mit führenden Nullen.
- Ungültige Datensätze.
- Vergleich der Datensatzanzahlen vor und nach dem Import.

Vergleiche nach Wiederaufnahme auch die Menge der tatsächlich gespeicherten Schlüssel mit einem ununterbrochenen Referenzlauf. Keine produktive Ausführung ohne ausdrückliche Freigabe.

### 2.2 Metadaten und Nährwerte

Integriere die vorhandenen Zusatzinformationen aus:

- `food_metadata.json`
- `food_aliases.json`
- `food_portions.json`
- `food_tags.json`
- `food_categories.json`

Relevante Zusatzinformationen:

- Alternative Namen
- Herkunftsland und Verfügbarkeit in Ländern
- Hersteller und Händler
- Portionsgrößen
- Kategorie und Unterkategorie
- Datenquelle und Datenqualität
- Zucker, Ballaststoffe, gesättigte Fettsäuren, Salz und weitere vorhandene Nährwerte
- Allergene mit Hinweis auf unvollständige Angaben
- Zubereitungszustand

Alle 25.675 Datensätze verwenden laut überprüften Metadaten die Referenzeinheit **100 g**. 707 Datensätze enthalten eine bereits dokumentierte Dichteumrechnung von 100 ml auf 100 g. Diese Produkte dürfen nicht erneut umgerechnet werden.

Milliliter nur anhand einer belegten Dichte oder einer passenden originären Referenzeinheit berechnen. Keine Annahme, dass 1 ml immer 1 g entspricht.

Fehlende Allergendaten dürfen nicht als Allergenfreiheit dargestellt werden.

### 2.3 Lebensmittelsuche optimieren

Verwende die vorhandenen Suchservices und erweitere sie. Bestehende lokale Datenbank als bevorzugte Datenquelle nutzen. Open Food Facts als ergänzende externe Quelle für Produkte einsetzen, die lokal fehlen oder gezielt aktualisiert werden müssen.

**Anforderungen**

- Schnelle lokale Suche.
- Deutsche und österreichische Begriffe.
- Groß- und Kleinschreibung ignorieren.
- Umlaute und alternative Schreibweisen berücksichtigen.
- Fehlertolerante Suche.
- Marken und Produktnamen gemeinsam durchsuchen.
- Exakte Treffer priorisieren.
- Österreichische Produkte priorisieren.
- Suchergebnisse sinnvoll sortieren.
- Dubletten zusammenführen, sofern eindeutig.
- Favoriten und häufig verwendete Produkte berücksichtigen.
- Funktionierende Suche bei Ausfall von Open Food Facts.
- Veraltete Suchanfragen abbrechen.
- Keine unnötigen API-Aufrufe pro Tastendruck.

**Beispiel-Suchbegriffe**

Magertopfen, Magerquark, Clever Topfen, Skyr, Hühnerbrust, Hühnerfilet, Haferflocken, Erdäpfel, Kartoffeln, Faschiertes, Banane, Vollkornbrot, Reis, Proteinpudding.

Prüfe vorhandene Synonyme aus dem Export. Im historischen Stand setzt die schnelle Suche einzelne Felder wie `fiberG` und `offCode` pauschal auf `null` und die Datenquelle auf `local`. Überprüfe, ob dadurch vorhandene Produktinformationen verloren gehen.

### 2.4 Barcode-Scanner

Überprüfe:

- Kameraberechtigungen und mobile Kamera.
- Automatische Erkennung und manuelle Barcodeeingabe.
- Lokale Datenbankabfrage.
- Externe Suche bei fehlendem Produkt.
- Mehrfache Scan-Erkennung verhindern.
- Benutzerfreundliche Fehlermeldungen.
- Verhalten bei fehlender Internetverbindung.
- Verhalten bei verweigerter Kameraberechtigung.

**Sicherheitsprüfung**

Im historischen Stand sucht `importOffProductByCode` in `src/lib/food/food-database-service.ts` zunächst nach `barcode` oder `offCode`. Überprüfe, ob diese Abfrage ausschließlich globale oder eigene Produkte berücksichtigt. Verwende vorhandene Berechtigungsfunktionen aus `src/lib/food/food-access.ts`.

Keine privaten Lebensmittel anderer Benutzer ausgeben, auch nicht über Barcode- oder Import-Routen. Mit zwei isolierten Testkonten prüfen.

### 2.5 Nährwertberechnung

Überprüfe sämtliche Berechnungen zwischen Suchergebnis, Produktdetailansicht, Portionsauswahl, Mahlzeitenvorschau, gespeicherter Mahlzeit, Ernährungstagebuch, Home-Dashboard, Wochenstatistik und KI-Coach.

**Berechnungsgrundlage**

`Nährwert einer Portion = Nährwert pro 100 g × Menge in g / 100`

Rundung erst für die Darstellung durchführen.

Konkreter Testdatensatz aus dem gelieferten Export: **Clever Speise Topfen mager** · Barcode `9009504007998`

| Nährwert | Pro 100 g | Erwartet für 250 g |
|---|---:|---:|
| Energie | 68 kcal | 170 kcal |
| Protein | 13 g | 32,5 g |
| Kohlenhydrate | 4,1 g | 10,25 g |
| Fett | 0,2 g | 0,5 g |

Prüfe die Werte nach Speichern und erneutem Laden.

### 2.6 Ernährungstagebuch

Überprüfe und vervollständige:

- Frühstück, Mittagessen, Abendessen und Snacks
- Individuelle Mahlzeiten
- Lebensmittel bearbeiten und löschen
- Mahlzeiten kopieren
- Andere Tage auswählen
- Mahlzeiten vom Vortag übernehmen
- Eigene Lebensmittel
- Favoriten und zuletzt verwendete Produkte
- Rezepte und Portionsgrößen
- Wassertracking
- Makronährstoffverteilung und Tagesziele
- Wochenübersicht und Monatsübersicht

Alle Änderungen müssen nach Neustart erhalten bleiben.

### 2.7 Ernährungsplanung

Überprüfe:

- Muskelaufbau, Fettabbau und Gewichtserhaltung
- Individuelle Kalorienziele und Makronährstoffziele
- Ernährungspläne
- Tages- und Wochenplanung
- Zielanpassungen
- Gewichtstrends

Manuelle Benutzerziele dürfen nicht ohne Zustimmung überschrieben werden.

### 2.8 Ernährungsabnahme

Teste mindestens 20 reale österreichische Produkte. Wenn möglich jeweils fünf Produkte von BILLA, SPAR, Hofer und Lidl.

Dokumentiere:

- Produktname und Marke
- Barcode
- Produkt gefunden
- Position im Suchergebnis
- Übereinstimmung mit Verpackungsangaben
- Abweichungen
- Fehlende Informationen

Keine Verpackungsangaben erfinden. **Echte Verpackungen und Kameratests als manuelle Abnahmepunkte dokumentieren.**

---

<a id="phase-3"></a>

## Phase 3 – Smartwatch und Gesundheitsdaten

**Priorität SEHR HOCH · Dominik · Qualitätsziel: WHOOP und Apple Health**

### 3.1 Bestehende Anbindung überprüfen

Die lokale Implementierung kann weiter fortgeschritten sein als der historische GitHub-Stand. Suche zuerst nach:

- `HEALTH_AUTO_EXPORT`, `Health Auto Export`, `HAE`
- `WearableConnection`, `WearableMeasurement`, `WearableSleepSession`, `WearableSyncLog`
- Import-Routen und Geräteverwaltung
- Verbindungsschlüsseln
- Normalisierung und Duplikaterkennung
- Synchronisierungsstatus

Vorhandene funktionierende Implementierungen erhalten.

### 3.2 Datenübertragung

**Primärer Übertragungsweg**

Amazfit Balance → Zepp → Apple Health → Health Auto Export → NEXFORM API → PostgreSQL → Dashboard und KI-Coach

**Zusätzlicher Übertragungsweg**

Apple Watch → Apple Health → Health Auto Export → NEXFORM API

NEXFORM ist eine Webanwendung und erhält die Apple-Health-Daten über diesen Übertragungsweg. Keine direkte HealthKit-Verbindung vortäuschen.

### 3.3 Sichere Geräteverbindung

Überprüfe und vervollständige:

- Eigene Verbindung pro Benutzer.
- Eindeutige Verbindungs-ID.
- Sichere Verbindungsschlüssel.
- Verbindungsschlüssel widerrufen und erneuern.
- Einwilligung vor Datenimport.
- Verbindungsstatus.
- Letzte erfolgreiche Synchronisierung.
- Letzter Importfehler.
- Verbindung trennen.
- Datenquellen anzeigen.
- Verständliche Einrichtungsanleitung.

**Anforderungen**

- Keine fremden Gesundheitsdaten.
- Keine global geteilten persönlichen Importverbindungen.
- Keine Geheimnisse in URLs oder Logs.
- Keine Schlüssel im öffentlichen Frontend-Bundle.
- Serverseitige Zuordnung des Imports zum Benutzer.
- Keine freie Benutzerzuordnung über eine `userId` im Payload.
- Schutz vor übergroßen oder fehlerhaften Importen.
- Keine weitere Synchronisierung nach Widerruf.

### 3.4 Health-Auto-Export-Importer

Nutze reale, anonymisierte Exportbeispiele und die tatsächlich verwendete HAE-Konfiguration. Keine erfundenen produktiven Payload-Formate voraussetzen.

Überprüfe:

- JSON-Parsing und Eingabevalidierung
- Einheiten und Zeitstempel
- Zeitzone `Europe/Vienna`, Sommer- und Winterzeit sowie Tagesgrenzen
- Datenquellen
- Duplikate und Mehrfachübertragung
- Aktualisierte Messwerte
- Importhistorie und Fehlerprotokollierung
- Datenbankpersistenz

Vorhandene Funktionen wiederverwenden:

- `normalizeMeasurement`
- `upsertMeasurementForUser`
- `buildDeduplicationKey`
- Bestehende Aggregationsregeln

Doppelte Exporte dürfen keine doppelten Tageswerte erzeugen.

### 3.5 Gesundheitsmetriken

| Priorität A | Priorität B |
|---|---|
| Schritte | Herzfrequenzvariabilität |
| Herzfrequenz | Schlafphasen |
| Ruhepuls | Körpergewicht |
| Schlafdauer | Trainingsdauer |
| Aktive Kalorien | Sauerstoffsättigung |
| Trainingsaktivitäten | Atemfrequenz |
| Distanz | |

Ausschließlich tatsächlich verfügbare und freigegebene Daten übernehmen. Wenn Zepp, Apple Health oder die Uhr einen Messwert nicht bereitstellen, zeige keine erfundenen Ersatzwerte.

### 3.6 Gesundheitsdashboard

Alle geeigneten Gesundheitsdiagramme erhalten:

- Tagesansicht, Wochenansicht, Monatsansicht, Jahresansicht und Gesamtzeitraum
- Navigation zwischen Zeiträumen
- Interaktive Tooltips
- Durchschnittswerte
- Minimum und Maximum, sofern sinnvoll
- Vorperiodenvergleich
- Letzte Aktualisierung
- Datenquelle
- Verständliche Einheiten
- Leere Zustände bei fehlenden Daten

**Fachlich korrekte Aggregation**

- Schritte als geeignete Tagesgesamtsumme.
- Pulswerte als geeigneter Durchschnitt.
- Ruhepuls separat behandeln.
- Schlafsessions über Mitternacht korrekt zuordnen.
- Schlafphasen nicht doppelt addieren.
- Aktive Kalorien nicht zusätzlich durch dasselbe importierte Workout doppelt zählen.

### 3.7 Regeneration und Belastung

Nutze vorhandene Gesundheitsdaten für nachvollziehbare Auswertungen:

- Schlafentwicklung
- Trainingsbelastung
- Ruhepulstrends
- HRV-Trends bei ausreichender Datenlage
- Persönliche Durchschnittswerte
- Geschätzte Trainingsbereitschaft
- Erholungstrends

Keine willkürlichen Scores. Berechnungen müssen dokumentiert und nachvollziehbar sein. Bei unzureichenden Daten keine scheinpräzise Bewertung. Keine medizinischen Diagnosen.

### 3.8 Echter Gerätetest

**Diese Unterphase kann nicht ausschließlich durch Code abgeschlossen werden.**

- [ ] Amazfit Balance mit Zepp synchronisieren.
- [ ] Zepp mit Apple Health verbinden.
- [ ] Berechtigungen überprüfen.
- [ ] Health Auto Export konfigurieren.
- [ ] Messwerte in Apple Health überprüfen.
- [ ] Manuellen Export durchführen.
- [ ] Automatischen Export durchführen.
- [ ] iPhone-Bildschirm sperren.
- [ ] Mindestens zwei Exportintervalle abwarten.
- [ ] Schritte mit Originalquelle vergleichen.
- [ ] Herzfrequenz mit Originalquelle vergleichen.
- [ ] Schlafdaten vergleichen.
- [ ] Übertragung erneut ausführen.
- [ ] Doppelte Daten ausschließen.
- [ ] Verbindung widerrufen.
- [ ] Erneuten Import nach Widerruf ausschließen.
- [ ] Zweites Benutzerkonto überprüfen.

Apple Watch separat testen, sofern diese Unterstützung für die Abgabe zugesagt wird. Pro Versuch Datum, Commit, Gerät, Betriebssystem, App-Version, Quelle, erwartetes und beobachtetes Verhalten dokumentieren. Persönliche Werte anonymisieren.

Bis zum tatsächlichen Gerätetest bleibt der Status `[GERÄTETEST OFFEN]`.

---

<a id="phase-4"></a>

## Phase 4 – KI-Coach perfektionieren

**Priorität SEHR HOCH · Dominik · Ziel: Personalisierter, datenbasierter Fitness-Assistent**

### 4.1 Bestehende KI-Architektur

Überprüfe:

- OpenAI-Anbindung
- Lokale Coach-Engine
- Streaming
- Chatverlauf
- Kontexterstellung
- Intent-Erkennung
- Persönliche Empfehlungen
- Coach-Aktionen
- Tokenverbrauch
- Fehlerbehandlung
- API-Nutzung

Bestehende funktionierende Architektur erhalten.

### 4.2 Persönlicher Kontext

Der Coach soll relevante persönliche Informationen gezielt berücksichtigen:

- Alter, Körpergröße und Körpergewicht
- Fitnessziel und Trainingserfahrung
- Trainingsplan und Trainingshistorie
- Persönliche Rekorde und Trainingsvolumen
- Ernährungsziele, Kalorien und Makronährstoffe
- Gewichtsentwicklung
- Schlaf, Schritte und Herzfrequenz
- Regeneration
- Freigegebene Gesundheitsdaten

Nur notwendige Daten für die jeweilige Anfrage laden. Keine vollständigen Datenbanktabellen an das Sprachmodell senden. Keine fremden Benutzerdaten verwenden. Keine fehlenden Gesundheitswerte ergänzen oder erfinden.

### 4.3 Trainingscoach

Der Coach soll folgende Fragen beantworten können:

- Wie entwickelt sich mein Bankdrücken?
- Welche Muskelgruppe trainiere ich am häufigsten?
- Wie viele Arbeitssätze mache ich für die Brust?
- Warum stagniert meine Leistung?
- Wie kann ich meinen Trainingsplan verbessern?
- Welche Alternative gibt es für diese Übung?
- Was habe ich beim letzten Training geschafft?
- Wie hat sich mein Trainingsvolumen verändert?

Verwende tatsächliche Trainingsdaten. Neue Trainingspläne sollen vorhandene Übungen aus `ExerciseLibrary` über stabile IDs referenzieren. Keine erfundenen Übungs-IDs.

### 4.4 Ernährungscoach

Der Coach soll beantworten können:

- Wie viele Kalorien habe ich heute noch offen?
- Wie viel Protein fehlt mir?
- Welche Mahlzeit passt noch zu meinen Makros?
- Wie hat sich meine Ernährung diese Woche entwickelt?
- Wie erreiche ich mein individuelles Ziel?

Nährwertberechnungen durch deterministische Anwendungsfunktionen durchführen. Das Sprachmodell erhält die berechneten Resultate. Verwende vorhandene Lebensmittel und verifizierbare Produktinformationen. Keine erfundenen Produktnährwerte.

### 4.5 Gesundheitscoach

Mögliche Funktionen:

- Schlafentwicklung zusammenfassen.
- Schrittentwicklung analysieren.
- Trainingsbelastung einordnen.
- Erholungstrends erklären.
- Datenlücken erkennen.
- Tages- und Wochenberichte erstellen.

Nur verfügbare Daten verwenden. Keine medizinischen Diagnosen oder unbelegten Gesundheitsaussagen.

### 4.6 Direkte Coach-Aktionen

Aktuell vorhandene `CoachActions` darauf prüfen, ob sie lediglich Navigation darstellen oder bereits echte Anwendungsaktionen ausführen.

Schrittweise echte Aktionen ergänzen:

- Trainingsplan vorschlagen und speichern.
- Übung austauschen.
- Mahlzeit vorschlagen und hinzufügen.
- Ernährungsplan erstellen.
- Persönliche Ziele anpassen.

Jede schreibende Aktion benötigt:

1. Strukturierten Vorschlag.
2. Serverseitige Validierung.
3. Übersicht der geplanten Änderungen.
4. Ausdrückliche Benutzerbestätigung.
5. Berechtigungsprüfung.
6. Sichere Ausführung.
7. Rückmeldung über das Ergebnis.

Keine automatische Ausführung von Modelltext als Code, SQL oder frei definierte API-Anfrage. Doppelte Bestätigung darf keine doppelten Einträge erzeugen.

### 4.7 KI-Kosten und Zuverlässigkeit

- Selektives Laden von Kontext.
- Begrenzte Gesprächshistorie.
- Kontextzusammenfassungen bei langen Chats.
- Keine unnötigen mehrfachen Modellanfragen.
- Strukturierte Antworten bei Aktionen.
- Streaming stabilisieren.
- Timeouts und Rate Limits behandeln.
- Lokale Coach-Engine bei API-Ausfall.
- Verständliche Fehlermeldungen.
- Tokenverbrauch und Kosten messbar machen.
- Keine privaten Gesprächsinhalte in Diagnoseausgaben.

### 4.8 KI-Tests

Teste mindestens:

- Nutzer ohne Trainingsdaten.
- Nutzer ohne Gesundheitsdaten.
- Nutzer mit vollständigen Daten.
- Anschlussfragen und Wechsel des Gesprächsthemas.
- Zwei unterschiedliche Benutzerkonten.
- Fehlender API-Key.
- API-Ausfall und Stream-Abbruch.
- Ungültige Modellantwort.
- Wiederholte Aktionsbestätigung.
- Ablehnung vorgeschlagener Aktionen.
- Unbekannte Lebensmittel und Übungen.

Vorhandene Tests berücksichtigen:

- `scripts/test-coach-engine.ts`
- `scripts/test-coach-context-v3.ts`
- `scripts/test-coach-chats.ts`
- `scripts/test-training-intelligence.ts`
- `scripts/test-nutrition-intelligence.ts`
- `scripts/test-adaptive-recommendations.ts`

Eine echte OpenAI-Anfrage gesondert prüfen, sofern der API-Zugang verfügbar und die kostenpflichtige Nutzung freigegeben ist.

---

<a id="phase-5"></a>

## Phase 5 – Vollständige Systemintegration

**Priorität HOCH · Gemeinsam**

### 5.1 Einheitliche Datenbasis

Alle Bereiche müssen dieselben fachlichen Berechnungen verwenden. Betroffen sind Home, Training, Ernährung, Gesundheit, Fortschritt, KI-Coach und Statistiken.

Vermeide unabhängig voneinander berechnete widersprüchliche Werte. Prüfe insbesondere:

- Kalorienaufnahme, Kalorienziel und verbleibende Kalorien
- Protein, Kohlenhydrate und Fett
- Körpergewicht
- Trainingsvolumen
- Aktivitätskalorien
- Trainingsdauer
- Schritte und Schlaf

Aktivitätskalorien und importierte Trainingseinheiten dürfen nicht doppelt angerechnet werden.

### 5.2 Home-Dashboard

Das Home-Dashboard soll eine personalisierte Übersicht des aktuellen Tages darstellen.

Überprüfe und vervollständige:

- Persönliche Begrüßung und Tagesziel
- Kalorienübersicht und Makronährstoffe
- Nächstes Training
- Aktives Training fortsetzen
- Letztes Training
- Schritte und Schlaf
- Gewichtsverlauf
- Trainingsbereitschaft bei ausreichenden Daten
- Persönliche Empfehlungen
- Schnellaktionen
- Tagesfortschritt

Keine dauerhaft eingebauten Beispieldaten. Bei fehlenden Messwerten sinnvolle leere Zustände und Einrichtungsmöglichkeiten anbieten.

### 5.3 Tages- und Wochenberichte

Implementiere beziehungsweise überprüfe:

- Persönliche Tageszusammenfassung.
- Trainingsfortschritt der Woche.
- Durchschnittliche Kalorienaufnahme und Proteinzufuhr.
- Körpergewichtstrend.
- Schrittentwicklung und Schlafentwicklung.
- Zielerreichung.
- Empfehlungen für die kommende Woche.

Wochenberichte aus tatsächlichen aggregierten Daten erstellen. Keine täglichen kostenpflichtigen KI-Anfragen ohne Bedarf.

### 5.4 Cache und Aktualisierung

Nach Änderungen müssen betroffene Ansichten aktualisiert werden.

| Ereignis | Erwartete Aktualisierung |
|---|---|
| Mahlzeit gespeichert | Ernährung, Home, Tagesbilanz und Coach-Kontext |
| Training abgeschlossen | Historie, Rekorde, Dashboard und Trainingsanalyse |
| Wearable-Daten importiert | Gesundheit, Home und relevante Coach-Daten |
| Körpergewicht geändert | Gewichtsdiagramme und relevante Berechnungen |
| Benutzer gewechselt | Persönliche Daten und Caches strikt voneinander trennen |

### 5.5 Integrationstest

Führe einen vollständigen synthetischen Testtag durch:

1. Testbenutzer mit vorhandenen Profilwerten verwenden.
2. Frühstück mit importiertem Lebensmittel speichern.
3. Training starten.
4. Mehrere Sätze speichern.
5. Training abschließen.
6. Gesundheitsmesswerte über Test-Import hinzufügen.
7. Home-Dashboard öffnen.
8. Fortschrittsseite öffnen.
9. KI-Coach nach dem heutigen Tag fragen.
10. Anwendung neu starten.
11. Alle relevanten Werte erneut vergleichen.

Alle Ansichten müssen konsistente Ergebnisse liefern.

---

<a id="phase-6"></a>

## Phase 6 – Premium UI/UX und Performance

**Priorität HOCH · Benjamin**

### 6.1 Designkonsistenz

Überprüfe die gesamte bestehende Designsprache.

- Einheitliche Typografie, Abstände und Farben.
- Einheitliche Karten, Buttons und Icons.
- Einheitliche Eingabefelder und Dialoge.
- Einheitliche Diagramme.
- Einheitliche Ladezustände und Fehlermeldungen.
- Konsistente Navigation.

Das bestehende NEXFORM-Branding bewahren. Keine vollständige Neugestaltung ohne konkreten Bedarf.

### 6.2 Mobile Optimierung

Überprüfe insbesondere:

- Kleine und große Smartphones.
- iPhone Safari und Android Chrome.
- Tablet und Desktop.
- PWA-Ansicht.
- Safe Areas und Bildschirmtastatur.
- Untere Navigation und Touch-Ziele.
- Horizontales Überlaufen und Scrollpositionen.
- Dialoge und Bottom Sheets.

Wichtige Bedienaktionen müssen während eines Trainings einfach mit einer Hand ausführbar sein.

### 6.3 Interaktionen

Sinnvolle Verbesserungen:

- Dezente Animationen.
- Skeleton Loading.
- Sofortige visuelle Rückmeldung.
- Optimistische Updates mit Fehlerbehandlung.
- Verständliche leere Zustände.
- Fortschrittsanzeigen.
- Bestätigung kritischer Aktionen.
- Wiederholungsoption bei Fehlern.
- Barrierearme Kontraste.
- Unterstützung reduzierter Animationen.

### 6.4 Performance

Messe vor Optimierungen die tatsächlichen Engpässe.

Überprüfe:

- Initiale Ladezeit und Seitenwechsel.
- API-Antwortzeiten und Datenbankabfragen.
- Client-Bundle-Größe.
- Unnötige React-Rerenders.
- Mehrfache Requests und N+1-Abfragen.
- Bildgrößen und Speicherverbrauch.
- Cache-Strategien und Datenbankindizes.

**Besonders wichtig:** Die 25.675 Lebensmittel und 533 Übungen dürfen nicht vollständig bei jedem Seitenaufruf geladen werden.

Verwende geeignete serverseitige Suche, Pagination, begrenzte Feldauswahl, Lazy Loading, Caching, Datenbankindizes und Request-Deduplizierung.

**Angestrebte Messziele unter dokumentierten Testbedingungen**

- Lokale Lebensmittelsuche p95 unter 300 ms.
- Keine unnötige Verzögerung bei Satzänderungen.
- Keine mehrfachen identischen API-Anfragen.
- Flüssige mobile Navigation.
- Keine sichtbaren Layout-Sprünge.
- Keine dauerhaft blockierenden Ladezustände.

Messwerte vollständig dokumentieren. Keine erfundenen Performance-Ergebnisse.

### 6.5 PWA und Offline-Verhalten

Überprüfe:

- Installierbarkeit.
- App-Icons, Manifest und Splash Screen.
- Service Worker und Cache-Versionierung.
- Updates.
- Wiederherstellung bei Netzwerkausfall.
- Lokale Trainingsentwürfe.
- Verhalten bei abgelaufenen Sessions.

Keine sensiblen personenbezogenen API-Antworten unkontrolliert im Service Worker speichern.

---

<a id="phase-7"></a>

## Phase 7 – Qualitätssicherung und Sicherheit

**Priorität KRITISCH · Gemeinsam**

### 7.1 Codequalität

Überprüfe:

- TypeScript-Fehler
- ESLint-Fehler
- Build-Fehler
- Unbehandelte Promise-Rejections
- Fehlende Fehlerbehandlung
- Fehlerhafte Loading States
- Ungültige API-Antworten
- Offene kritische TODOs
- Unbenutzte problematische Implementierungen

Keine Fehler lediglich durch pauschal deaktivierte Typprüfungen oder ESLint-Regeln verstecken.

### 7.2 Datenschutz und Berechtigungen

Prüfe mit isolierten Testkonten:

- Benutzer A sieht keine persönlichen Daten von Benutzer B.
- Private Lebensmittel bleiben privat.
- Private Trainingspläne bleiben privat.
- Private Bilder sind nicht öffentlich abrufbar.
- Gesundheitsdaten werden korrekt zugeordnet.
- Coach-Chats bleiben benutzergebunden.
- Caches werden beim Kontowechsel getrennt.
- Getrennte Wearable-Verbindungen bleiben isoliert.
- Widerrufene Verbindungen liefern keine neuen Daten.
- Keine Secrets befinden sich im Client-Bundle.
- Keine sensiblen Informationen werden protokolliert.

Bestehende Authentifizierung unverändert lassen.

### 7.3 Automatisierte Tests

Führe alle geeigneten vorhandenen Tests aus. Ergänze gezielt fehlende Regressionstests für:

- Trainingsspeicherung und Trainingsabschluss
- Persönliche Rekorde
- Nährwertberechnungen
- Lebensmittelimport und Übungsimport
- Barcodezugriff
- Cache-Isolation
- Wearable-Import und doppelte Messwerte
- Zeitumstellungen
- KI-Kontext
- Chatverlauf
- Coach-Aktionen

Nutze vorhandene Testwerkzeuge, soweit geeignet.

### 7.4 End-to-End-Tests

Prüfe vollständige Nutzerabläufe:

1. Vorhandene Anmeldung verwenden.
2. Home-Dashboard öffnen.
3. Trainingsplan erstellen.
4. Training vollständig durchführen.
5. Lebensmittel suchen.
6. Mahlzeit speichern.
7. Barcode scannen.
8. Gesundheitsdaten importieren.
9. Fortschritt anzeigen.
10. KI-Coach verwenden.
11. Anwendung neu laden.
12. Benutzerkonto wechseln.

Mindestens folgende Bildschirmgrößen berücksichtigen:

- 375 × 812
- 390 × 844
- 430 × 932
- 768 × 1024
- 1440 × 900

Echte Gerätetests gesondert dokumentieren.

### 7.5 Stabilitätstests

Teste:

- Langsame Internetverbindung.
- Verbindungsabbruch.
- API-Ausfall.
- OpenAI-Ausfall.
- Open-Food-Facts-Ausfall.
- Datenbankfehler in isolierter Umgebung.
- Doppelklicks.
- Mehrfaches Speichern.
- Gleichzeitige Änderungen.
- Unterbrochenen Datenimport.
- Erneuten App-Start.
- Große Datenmengen.

### 7.6 Beta-Test

Vorbereitung für eine freiwillige Testgruppe von 5 bis 10 Personen. Testdauer mindestens eine Woche empfohlen.

Erstelle eine kompakte Testcheckliste und ermögliche die strukturierte Erfassung von:

- Fehlerbeschreibung
- Gerät
- Betriebssystem
- Reproduktionsschritte
- Erwartetes Verhalten
- Tatsächliches Verhalten
- Priorität

Keine erfundenen Testergebnisse.

---

<a id="phase-8"></a>

## Phase 8 – Produktionsrelease und Diplomarbeit

**Priorität KRITISCH · Gemeinsam · Ziel: NEXFORM 1.0**

### 8.1 Release-Vorbereitung

Überprüfe:

- Produktionsbuild
- Umgebungsvariablen
- Datenbankmigrationen
- Backup-Konzept und Wiederherstellung
- Vercel-Konfiguration
- API-Konfiguration
- HTTPS
- Speicherbereiche
- Importstatus
- Datenbankindizes
- Monitoring und Fehlerprotokollierung
- Quellennachweise
- Datenschutzinformationen

Keine produktiven Änderungen ohne ausdrückliche Freigabe. Erstelle eine konkrete Release-Checkliste mit Reihenfolge und Rückfallmöglichkeit.

### 8.2 Technische Dokumentation

Erstelle erst in dieser Phase die erforderlichen ausführlichen Dokumentationen. Verwende vorhandene Dokumentation weiter.

| Vorgesehene Datei | Inhalt |
|---|---|
| `docs/ARCHITECTURE.md` | Systemarchitektur, Technologieentscheidungen und Datenflüsse |
| `docs/DATABASE.md` | Datenbankstruktur, Relationen und Migrationen |
| `docs/API.md` | API-Endpunkte, Berechtigungen und Fehlerfälle |
| `docs/TRAINING.md` | Trainingsablauf, Übungsimport und wichtige Berechnungen |
| `docs/NUTRITION.md` | Lebensmittelimport, Portionslogik und Nährwertberechnungen |
| `docs/WEARABLES.md` | Wearable-Übertragung, Einheiten, Zuordnung und Synchronisierung |
| `docs/AI_COACH.md` | KI-Kontext, Modellanbindung, Aktionen und lokale Antworten |
| `docs/SECURITY.md` | Sicherheitskonzept und Trennung der Benutzerdaten |
| `docs/TESTING.md` | Testverfahren, Ergebnisse und bekannte Einschränkungen |
| `docs/DEPLOYMENT.md` | Release-Schritte, Backup und Wiederherstellung |
| `docs/DATA_SOURCES.md` | Datenquellen, Lizenzhinweise und erforderliche Quellenvermerke |

Dokumentiere ausschließlich tatsächlich implementierte Funktionen und überprüfte Ergebnisse. Kennzeichne bekannte Einschränkungen.

### 8.3 Diplomarbeit und Präsentation

Vorbereitung folgender Inhalte:

- Projektbeschreibung und Ausgangssituation
- Problemstellung und Zielsetzung
- Technische Anforderungen
- Architekturdiagramm
- ER-Diagramm
- Ablaufdiagramme
- Screenshots
- Testprotokolle
- Technische Herausforderungen und Lösungsansätze
- Ergebnisse
- Zukunftsperspektiven

Aufgaben und Leistungen von Benjamin und Dominik nachvollziehbar trennen. Keine erfundenen Arbeitsstunden oder Testergebnisse.

### 8.4 Demonstrationsmodus

Bereite eine zuverlässige Präsentation vor. Wenn benötigt, isolierte synthetische Demodaten verwenden.

**Beispielablauf**

1. Home-Dashboard zeigen.
2. Trainingsplan öffnen.
3. Training starten.
4. Satz speichern.
5. Training auswerten.
6. Lebensmittel suchen.
7. Barcode demonstrieren.
8. Mahlzeit speichern.
9. Gesundheitsdaten zeigen.
10. KI-Coach nach persönlichen Fortschritten fragen.
11. Wochenbericht präsentieren.

Demodaten eindeutig von echten Nutzerdaten trennen. Keine öffentlich nutzbaren Zugangsdaten im Repository.

### 8.5 Finale Abnahme

Erstelle einen finalen Release-Bericht. Dieser muss enthalten:

- Versionsnummer
- Git-Stand
- Abgeschlossene Funktionen
- Testergebnisse
- Gerätetests
- Bekannte Einschränkungen
- Offene Fehler
- Datenbankstatus
- Importstatus
- Deploymentstatus
- Release-Empfehlung

---

## 8. Priorisierung

Falls die verfügbare Entwicklungszeit knapp wird, gelten folgende Prioritäten. P0-Probleme immer vor rein kosmetischen Verbesserungen bearbeiten.

### P0 – Unverzichtbar

- Zuverlässige Trainingsspeicherung
- Funktionierende Trainingspläne
- Integration des Übungsexports
- Integration des Lebensmittelexports
- Korrekte Nährwertberechnung
- Funktionierender Health-Auto-Export-Import
- Tatsächliche Gesundheitsdaten
- Funktionierender KI-Coach
- Datenschutz und Benutzerisolation
- Fehlerfreier Produktionsbuild
- Datenbankintegrität

### P1 – Sehr wichtig

- Erweiterte Trainingsanalyse
- Hochwertige Lebensmittelsuche
- Barcode-Scanner
- Gesundheitsdiagramme
- Personalisierte Empfehlungen
- Systemübergreifende Datenkonsistenz
- Mobile Optimierung
- Performance

### P2 – Erweiterungen bei ausreichender Zeit

- Zusätzliche Animationen
- Erweiterte Coach-Aktionen
- Zusätzliche Trainingsmethoden
- Erweiterte Regenerationsbewertungen
- Zusätzliche Wearable-Anbieter
- Weitere optionale Komfortfunktionen

## 9. Entwicklungszeitplan

Orientierungsplan bis zur Abgabe. Die schriftliche Dokumentation soll parallel zur Entwicklung gepflegt werden.

| Zeitraum | Entwicklungsziel |
|---|---|
| 17.12.2026 – 20.12.2026 | Phase 0 – Bestandsaufnahme |
| 21.12.2026 – 31.12.2026 | Phase 1 – Trainingssystem |
| 01.01.2027 – 10.01.2027 | Phase 2 – Ernährung und Lebensmittel |
| 11.01.2027 – 24.01.2027 | Phase 3 – Smartwatch und Gesundheitsdaten |
| 25.01.2027 – 07.02.2027 | Phase 4 – KI-Coach |
| 08.02.2027 – 14.02.2027 | Phase 5 – Systemintegration |
| 15.02.2027 – 21.02.2027 | Phase 6 – Design und Performance |
| 22.02.2027 – 07.03.2027 | Phase 7 – Qualitätssicherung |
| 08.03.2027 – 21.03.2027 | Phase 8 – Release und Dokumentation |
| 22.03.2027 – 01.04.2027 | Zeitreserve, Präsentation und letzte Korrekturen |
| **02.04.2027** | **Abgabe der Diplomarbeit** |

## 10. Definition of Done

NEXFORM 1.0 gilt erst als fertig, wenn die folgenden Kriterien erfüllt oder nachvollziehbar als bewusste Einschränkung der Release-Version akzeptiert wurden. Den aktuellen Status zu diesen Punkten in `NEXFORM_PROGRESS.md` festhalten.

### Training

- [ ] Übungsexport vollständig verarbeitet.
- [ ] Trainingspläne funktionieren.
- [ ] Live-Training funktioniert zuverlässig.
- [ ] Keine verlorenen Satzänderungen.
- [ ] Trainingshistorie funktioniert.
- [ ] Persönliche Rekorde funktionieren.
- [ ] Trainingsanalysen sind korrekt.

### Ernährung

- [ ] Lebensmittelexport vollständig verarbeitet.
- [ ] Keine unbeabsichtigten Duplikate.
- [ ] Österreichische Produkte sind auffindbar.
- [ ] Barcode-Scanner auf echtem Gerät getestet.
- [ ] Nährwertberechnungen sind korrekt.
- [ ] Mahlzeiten bleiben gespeichert.
- [ ] Ernährungsziele funktionieren.
- [ ] Quellenangaben sind vorhanden.

### Gesundheit

- [ ] Health Auto Export ist verbunden.
- [ ] Echte Daten der Amazfit Balance wurden empfangen.
- [ ] Automatische Synchronisierung überprüft.
- [ ] Keine doppelten Messwerte.
- [ ] Gesundheitsdiagramme funktionieren.
- [ ] Benutzerisolation überprüft.
- [ ] Fehlende Messwerte werden korrekt dargestellt.

### KI-Coach

- [ ] Persönlicher Kontext funktioniert.
- [ ] Trainingsdaten werden berücksichtigt.
- [ ] Ernährungsdaten werden berücksichtigt.
- [ ] Verfügbare Gesundheitsdaten werden berücksichtigt.
- [ ] Keine erfundenen persönlichen Messwerte.
- [ ] Chatverlauf funktioniert.
- [ ] API-Ausfall wird behandelt.
- [ ] Tokenverbrauch ist kontrollierbar.

### Gesamtanwendung

- [ ] Home-Dashboard zeigt konsistente Daten.
- [ ] Mobile Bedienung überprüft.
- [ ] Keine kritischen bekannten Fehler.
- [ ] TypeScript-Prüfung erfolgreich.
- [ ] Produktionsbuild erfolgreich.
- [ ] Relevante automatisierte Tests erfolgreich.
- [ ] Manuelle Gerätetests dokumentiert.
- [ ] Datenschutzmaßnahmen überprüft.
- [ ] Technische Dokumentation vorhanden.
- [ ] Release-Checkliste abgeschlossen.
- [ ] Präsentationsablauf erfolgreich getestet.

## 11. Verbindliches Antwortformat für Cursor

Antworte nach jeder bearbeiteten Aufgabe kurz und konkret. Verwende folgendes Format:

```text
PHASE X.X – NAME

Status: ABGESCHLOSSEN / TEILWEISE / BLOCKIERT

Umgesetzt:
- Maximal fünf wichtige Punkte.

Tests:
- Anzahl und Ergebnis der tatsächlich ausgeführten Tests.

Offen:
- Nur relevante offene Punkte und externe Abhängigkeiten.

Nächster Schritt:
- Konkrete nächste Unterphase.
```

Keine vollständigen Codeblöcke ausgeben. Keine langen Zusammenfassungen. Keine unnötige Wiederholung dieser Datei. Keine erfundenen Erfolge. Keine Behauptung, dass ein Gerätetest durchgeführt wurde, wenn kein echtes Gerät verfügbar war.

Wenn alles innerhalb des aktuellen Auftrags erledigt ist, aktualisiere `NEXFORM_PROGRESS.md` und beende die Phase.

---

<a id="cursor-befehle"></a>

## Anhang – Cursor-Befehle zum Kopieren

### Ablage im Projektordner

Öffne in Cursor den Ordner mit der `package.json`, zum Beispiel `K:\Fitness app\`.

| Datei oder Verzeichnis | Zweck |
|---|---|
| `NEXFORM_MASTERPLAN.md` | Dieses Dokument |
| `NEXFORM_DATABASE_EXPORT.zip` | Unveränderter Grok-Export |
| `NEXFORM_PROGRESS.md` | Wird von Cursor in Phase 0 erstellt |
| `package.json` | Bestehendes Projekt und Skripte |
| `prisma/`, `src/`, `scripts/`, `public/`, `docs/` | Bestehende Projektordner, soweit vorhanden |

### Erster Prompt für Cursor

```text
Lies @NEXFORM_MASTERPLAN.md vollständig und übernimm diese
Datei als zentrale Entwicklungsgrundlage für NEXFORM.

Bearbeite jetzt Phase 0 – Entwicklungsstand überprüfen
vollständig inklusive aller Unterpunkte.

Berücksichtige auch die bereitgestellte
NEXFORM_DATABASE_EXPORT.zip.

Nimm entsprechend Phase 0 noch keine funktionalen Änderungen
am Anwendungscode vor. Führe keinen Import und keine Migration aus.

Erstelle anschließend die NEXFORM_PROGRESS.md und halte
deinen Abschlussbericht kurz und konkret.

Arbeite selbstständig und tokensparend.
```

### Folgeaufträge im selben Chat

Jede Zeile ist ein einzelner Beispielauftrag. Verwende nur den gewünschten Schritt.

| Schritt | Prompt |
|---|---|
| 1 | Mache Phase 1.1 gemäß @NEXFORM_MASTERPLAN.md. |
| 2 | Mache Phase 1.2 vollständig. |
| 3 | Fahre mit Phase 1.3 fort. |
| 4 | Mache Phase 1.4 inklusive aller Regressionstests. |
| 5 | Schließe die restliche Phase 1 ab. |
| 6 | Starte Phase 2 gemäß Masterplan. |
| 7 | Kontrolliere Phase 2 und aktualisiere den Fortschritt. |
| 8 | Fahre mit Phase 3 fort. |

### Neuer Cursor-Chat

```text
Lies @NEXFORM_MASTERPLAN.md und @NEXFORM_PROGRESS.md.
Fahre mit dem nächsten offenen Arbeitspaket fort.
Arbeite selbstständig und tokensparend.
```

**Empfehlung für begrenzte Weekly Credits:** Bearbeite insbesondere Phase 1, 2, 3 und 4 in einzelnen Unterphasen. So kann Cursor gezielt arbeiten und du kannst jeden wichtigen Entwicklungsschritt prüfen.

*Ende des NEXFORM-Masterplans*

