# 22 · Änderungen prüfen und den tatsächlichen Abschluss melden

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `AGENTS.md`
- `TASKS.md`
- `PROJECT_CONTEXT.md`
- `docs/`
- `prisma/migrations/`

## Arbeitsauftrag für Cursor

1. Prüfe FINAL-1406 ausschließlich auf dokumentierte Voraussetzungen. Eine Produktionsmigration erfordert einen getrennten konkreten Auftrag und bestätigtes Backup. Diese Datei gibt keine Aktion frei. Lasse die Ausführung offen und gehe zu den unabhängigen Prüfungen.
2. Erstelle für FINAL-1407 lokal eine Übersicht der Änderungen und der betroffenen Module. Trenne vorhandene Nutzerarbeit und neue Änderungen. Prüfe auch unversionierte Dateien. NEXFORM_DATABASE_EXPORT.zip, Backups, Umgebungsdateien, Rohdaten und Logs weder öffnen noch aufnehmen. Kein pauschales Staging. Dokumentiere offene Risiken und erforderliche Freigaben.
3. FINAL-1408 und FINAL-1409 bleiben gesperrt, bis der jeweilige separate Auftrag vorliegt. Kein Commit, Push, Release, Deployment, produktiver Lese- oder Schreibtest. Bereite die zulässigen Prüfpunkte für einen späteren Smoke-Test nur als Text vor.
4. Erstelle für FINAL-1410 einen ehrlichen Zwischenstand, solange Pflichtpunkte ungeklärt sind. Gliedere in lokal implementiert, lokal nachgewiesen, am Gerät bestätigt, produktiv bestätigt und offen. Für jeden Blocker nur die kleinste nötige nächste Handlung nennen. Keine pauschale Release-Freigabe.
5. Gleiche die aktuellen offenen IDs erneut mit der gesamten Aufgabenliste ab. Ist inzwischen eine unabhängige Aufgabe ausführbar, kehre sofort dorthin zurück. Andernfalls sichere den Stand und gib einen kompakten Abschlussbericht aus.

## Konkreter Nachweis

Vergleiche Anzahl und IDs mit der aktuellen TASKS.md. Jede offene Pflichtaufgabe hat einen nachvollziehbaren Grund oder ist als nächster Arbeitsschritt eingeplant. Die sechs FUTURE-Aufgaben bleiben außerhalb des Auftrags. Ein offener Produktions- oder Hardwaretest darf im Bericht nicht verschwinden.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### FINAL-1406 · Produktionsmigration

- **Ziel** – Genehmigte Migration in genehmigter Umgebung ausführen.
- **Abnahme** – Migration und Datenintegrität bestätigt. Laufende App geschützt.
- **STOPP** – Ausdrückliche Ausführungsfreigabe und Backup erforderlich.

### FINAL-1407 · Release Review

- **Ziel** – Diff, Dokumentation, Secrets, Regressionen und Restpunkte kontrollieren.
- **Abnahme** – Geprüfter Änderungssatz und Release-Bericht vorhanden.

### FINAL-1408 · Deployment

- **Ziel** – Genehmigter Commit/Push und Vercel-Release.
- **Abnahme** – Erfolgreiches Deployment und erreichbare App.
- **STOPP** – Ausdrückliche Commit-/Push-/Deployment-Freigabe. Keine Force-Pushes.

### FINAL-1409 · Produktions-Smoke-Test

- **Ziel** – Login, Home, APIs, Training, Ernährung und Wearables prüfen.
- **Abnahme** – Autorisierter risikoarmer Smoke-Test. Produktive Schreibtests nur explizit genehmigt.

### FINAL-1410 · Abschlussbericht

- **Ziel** – Entwicklung und Diplomarbeit abschließen.
- **Abnahme** – Implementierte/testete/produktiv verifizierte Funktionen und verbleibende Grenzen vollständig und wahrheitsgemäß dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Prüfe anschließend gemäß [Startauftrag](00_START.md) die vollständige Pflichtliste noch einmal.
