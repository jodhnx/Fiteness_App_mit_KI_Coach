# 09 · Vom eigenen Plan zum richtigen Trainingstag

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/(app)/workouts/`
- `src/components/workout/`
- `src/components/workouts/`
- `src/app/api/workouts/plans/`
- `src/lib/plan-configurator.ts`
- `src/lib/plan-training-days.ts`
- `src/lib/plan-next-day.ts`
- `src/lib/exercise-picker-cache.ts`
- `src/lib/workout-cache-sync.ts`

## Arbeitsauftrag für Cursor

1. Inventarisiere die existierenden Wege über create, my-plans, catalog, plans/[id], days und exercises/pick. Ordne jeder Kernaktion Route, Service, Prisma-Modell, Cache und überprüfbares Ergebnis zu. Priorisiere die konkrete Lücke. Katalogvorlage und persönlicher Plan dürfen nicht verwechselt werden.
2. Lege mit synthetischem Konto A einen Plan mit zwei Tagen und mehreren Übungen an. Prüfe Namen, Reihenfolge, Wiederholungen, Sätze und Pausen nach Reload. Bearbeite den zweiten Tag, ändere die Reihenfolge, speichere und vergleiche Listen-, Detail- und Home-Ansicht. Fehlgeschlagene Änderungen dürfen die letzte bestätigte Version nicht verlieren.
3. Überprüfe Planwahl, Wochenwechsel, Ruhetag und lokalen Tageswechsel. Nach einer Änderung muss Home gezielt den gültigen Trainingstag zeigen. Gehe den Ablauf zusätzlich ohne aktiven Plan durch. Keine erzwungenen Ganzseiten-Reloads.
4. Prüfe Suche nach existierenden deutschen Bezeichnungen, Umlauten, Alternativen und Filtern mit realen Katalogdaten. Teste leere Suche und schnelle Eingaben bei vertauschter Antwortreihenfolge. Fehlende Metadaten kennzeichnen. Vermeide doppelte Requests.
5. Prüfe vor dem Löschen, ob abgeschlossene Sessions und Historie betroffen wären. Vorhandene Semantik nur an synthetischen Plänen testen. Neue Löschstrategie oder Migration für TRAIN-704 getrennt freigeben lassen.

## Konkreter Nachweis

Teste planbezogene Zugriffe mit Konto B, einschließlich verschachtelter Tages- und Übungs-IDs. Belege Erstellen, Speichern, erneutes Laden, Bearbeiten, Home-Aktualisierung, Abbruch und bisherigen Löschpfad. Nutze test-training-intelligence.ts, wo passend. Ergänze gezielte Tests für Pläne.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### TRAIN-701 · Trainingsinventar

- **Ziel** – Vorhandene Funktionen und konkrete Defizite feststellen.
- **Abnahme** – Überprüfte Feature-Liste, unklare neue Anforderungen vor Umsetzung geklärt.

### TRAIN-702 · Plan erstellen

- **Ziel** – Name, Tage, Übungen speichern.
- **Abnahme** – Plan erstellen und nach Reload wieder laden.

### TRAIN-703 · Plan bearbeiten

- **Ziel** – Übungen und Reihenfolge ändern.
- **Abnahme** – Änderungen persistent, nur eigener Plan.

### TRAIN-704 · Plan löschen

- **Ziel** – Bestätigte Löschung ohne ungeplanten Historienverlust.
- **Abnahme** – Genehmigte Semantik in Tests bestätigt.
- **STOPP** – Neue Löschstrategie/Migration freigeben.

### TRAIN-705 · Übungsdatenbank

- **Ziel** – Vorhandene Übungs-, Muskelgruppen- und Equipmentdaten prüfen.
- **Abnahme** – Auswahl funktioniert. Fehlende Metadaten transparent.

### TRAIN-706 · Übungssuche

- **Ziel** – Name, Muskelgruppe und Equipment filtern.
- **Abnahme** – Korrekte Suchergebnisse ohne redundante Requests.

### TRAIN-707 · Trainingstage/Home

- **Ziel** – Geplante Einheit synchronisieren.
- **Abnahme** – Planänderung aktualisiert Home gezielt.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [10_Live_Training](10_Live_Training.md) im selben Agentenlauf.
