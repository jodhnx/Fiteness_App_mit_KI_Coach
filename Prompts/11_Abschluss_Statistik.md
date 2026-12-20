# 11 · Training genau einmal abschließen und auswerten

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/workouts/sessions/[id]/route.ts`
- `src/app/api/workouts/sessions/[id]/summary/route.ts`
- `src/app/(app)/workouts/summary/[sessionId]/page.tsx`
- `src/lib/workout-metrics.ts`
- `src/lib/pr-recalculate.ts`
- `src/lib/pr-center.ts`
- `src/lib/gamification.ts`
- `src/lib/workout-session-analysis.ts`

## Arbeitsauftrag für Cursor

1. Prüfe shouldApplyCompletionRewards und den nachfolgenden Statuswechsel. Zwei Requests können den Ausgangszustand gleichzeitig lesen. Belege das Verhalten mit zwei synchronisierten Aufrufen gegen dieselbe synthetische Session. Erfasse Session, Historie, XP, Rekorde und Streak. Prüfe auch einen Retry nach verlorener Antwort.
2. Wenn eine Lücke besteht, beanspruche den gültigen Statusübergang serverseitig atomar und benutzerbezogen. Nur der erfolgreiche Übergang darf einmalige Folgen auslösen. Berücksichtige Fehler zwischen Speichern und Nebenwirkungen. Erhalte die bestehende Antwort für bereits abgeschlossene Trainings. Verlasse dich nicht allein auf einen deaktivierten Button.
3. Prüfe Abbrechen, Zurück und Abschluss gegeneinander. Kein XP für abgebrochene Sessions. Vorhandene Behandlung erhaltener Trainingsdaten respektieren. Bei ungeklärtem Datenverlust vor der betreffenden Änderung stoppen. Nach erfolgreicher Speicherung Entwurf und Timer gezielt bereinigen.
4. Prüfe Zusammenfassung, Verlauf und Übungsdetail gegen die gespeicherten Sätze. Rechenprobe für gültige abgeschlossene Sätze mit Gewicht ergibt 8 × 60 + 6 × 65 = 870 kg. Ein offener Satz mit 10 × 100 darf den Wert nicht erhöhen. Definiere Sonderfälle anhand der vorhandenen Regeln.
5. Prüfe PRs nach Korrektur eines Ergebnisses, gleicher Leistung und zulässiger Entfernung synthetischer Testwerte. Trenne gemessene Leistung und geschätztes 1RM. Kontrolliere unabhängige Zeitfilter und lokales Abschlussdatum.

## Konkreter Nachweis

Nutze test-workout-metrics.ts und ergänze einen Integrationstest für gleichzeitigen Abschluss, Wiederholung und Teilfehler. Ein einzelner Status-Unit-Test belegt keine einmalige XP-Vergabe. Vergleiche die Daten nach Reload und nach Wechsel auf Konto B.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### TRAIN-714 · Training abschließen

- **Ziel** – Einheit genau einmal speichern.
- **Abnahme** – Wiederholter Abschluss erzeugt keine doppelte Historie.

### TRAIN-715 · Training abbrechen

- **Ziel** – Bewusster Abbruch nach Bestätigung.
- **Abnahme** – Genehmigte Datenbehandlung korrekt.
- **STOPP** – Neue destruktive Semantik freigeben.

### TRAIN-716 · Zusammenfassung

- **Ziel** – Dauer, Übungen, Sätze und Volumen darstellen.
- **Abnahme** – Entspricht gespeicherten Werten.

### TRAIN-717 · Historie

- **Ziel** – Eigene abgeschlossene Einheiten anzeigen.
- **Abnahme** – Richtige Zeit, Details und Benutzerzuordnung.

### TRAIN-718 · PRs

- **Ziel** – Bestleistungen berechnen.
- **Abnahme** – Reale gültige Sätze, Korrekturen und gelöschte Testeinträge berücksichtigt.

### TRAIN-719 · Trainingsvolumen

- **Ziel** – Volumen je geeignetem Übungstyp korrekt berechnen.
- **Abnahme** – Definierte Rechenfälle grün.

### TRAIN-720 · Übungsfortschritt

- **Ziel** – Reale Leistungshistorie visualisieren.
- **Abnahme** – Gewicht/Reps/Leistung und unabhängige Zeitfilter korrekt.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [12_Cardio_Trainingstest](12_Cardio_Trainingstest.md) im selben Agentenlauf.
