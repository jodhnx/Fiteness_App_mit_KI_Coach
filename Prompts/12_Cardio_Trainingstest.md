# 12 · Cardio und Regeneration in den Trainingsablauf einbinden

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/(app)/workouts/cardio/`
- `src/lib/cardio/`
- `src/lib/activity-service.ts`
- `src/lib/recovery-service.ts`
- `src/lib/training-snapshot.ts`
- `src/app/api/workouts/recovery/route.ts`
- `src/app/api/workouts/ai-coach/route.ts`

## Arbeitsauftrag für Cursor

1. Erfasse im isolierten Test 5 km in 30 Minuten. Prüfe 5.000 m und 1.800 s im kanonischen Modell und, falls angezeigt, 10 km/h bzw. 6 min/km. Bei fehlender Dauer oder Distanz keine künstliche Geschwindigkeit. Prüfe unterschiedliche Quellen und unterscheide manuelle Einträge von importierten Aktivitäten.
2. Prüfe Muskelzuordnung, mehrere Einheiten derselben Gruppe, zeitlichen Abstand und fehlende Trainingshistorie. Zeige den vorhandenen Erholungswert als Schätzung mit nachvollziehbarer Datenbasis. Ein fehlender Watch-Import darf das normale Training nicht verhindern.
3. Begrenze die Trainingsdaten im Coach auf den angemeldeten Nutzer und den benötigten Zeitraum. Prüfe veraltete Empfehlungen nach Planwechsel oder korrigiertem Abschluss. Externe Modellaufrufe für Tests lokal ersetzen.
4. Führe für TRAIN-724 einen kompletten Durchlauf mit dem tatsächlichen UI durch. Plan anlegen, Tag auswählen, starten, Satz ändern, Timer bedienen, Seite neu laden, fortsetzen, abschließen, Verlauf und Zusammenfassung kontrollieren. Danach mit frischer Sitzung erneut laden.

## Konkreter Nachweis

Nutze test-training-intelligence.ts, test-workout-metrics.ts und die neuen Tests aus den Paketen 09–11. Belege je Durchlauf die überprüften Zustände, verbleibende Gerätegrenzen und etwaige Fehler. Nur tatsächlich ausgeführte Schritte als bestanden notieren.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### TRAIN-721 · Cardio

- **Ziel** – Dauer, Distanz und verfügbare Aktivität erfassen.
- **Abnahme** – Manuelle und importierte Daten eindeutig unterscheidbar.

### TRAIN-722 · Muskelregeneration

- **Ziel** – Bestehende Schätzlogik mit Trainingshistorie verbinden.
- **Abnahme** – Dokumentierte Modelllogik statt medizinischer Gewissheit, reale Eingaben.

### TRAIN-723 · Coach-Training

- **Ziel** – Pläne, Historie und Fortschritte in Kontext integrieren.
- **Abnahme** – Reale eigene Daten, begrenzte Abfragen.

### TRAIN-724 · Trainingsabnahme

- **Ziel** – Vollständiger Trainingsablauf.
- **Abnahme** – Plan → Live → Sätze/Timer → Abschluss → Historie erfolgreich getestet.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [13_Ernaehrung](13_Ernaehrung.md) im selben Agentenlauf.
