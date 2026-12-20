# 10 · Sätze, Timer und laufende Einheiten zuverlässig wiederherstellen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/(app)/workouts/live/[sessionId]/page.tsx`
- `src/app/api/workouts/sessions/route.ts`
- `src/app/api/workouts/sessions/[id]/route.ts`
- `src/lib/workout-start.ts`
- `src/lib/live-session-draft.ts`
- `src/lib/live-rest-timer.ts`
- `src/lib/workout-input.ts`

## Arbeitsauftrag für Cursor

1. Starte aus Plan und Schnelltraining. Simuliere Doppeltipp und langsame Antwort. Pro beabsichtigtem Start genau eine nutzbare Session. Prüfe Übungsauswahl und Set-Vorbelegung. Platzhalter gelten nicht als absolvierte Werte.
2. Prüfe mobile Ansicht bei 320 und 390 px, Header, Zurück, Sticky-Footer, iOS-Safe-Area, Tastatur und Scrollposition für das letzte Feld. Verlasse eine offene Einheit und kehre zurück. Keine unbeabsichtigte Beendigung.
3. Trage 8 Wiederholungen mit 62,5 kg ein, ändere kurz vor dem Speichern auf 9, wechsle dann die Ansicht. Teste leere Eingabe, zulässige Null, ungültigen Dezimalwert und ausstehende Requests. Prüfe RPE gegen Schema und UI. RIR nur übernehmen, wenn Modell und Semantik belegt sind. Keine stillschweigende Gleichsetzung beider Skalen.
4. Nutze die bestehende Zeitstempellogik. Bei 90 Sekunden Pause müssen nach 35 Sekunden noch 55 verbleiben. Teste Pause, Fortsetzen, Hintergrundtab, Rückkehr nach Ablauf und Reload. Kein doppeltes Signal oder negativer Timer.
5. Vergleiche mergeLiveSession, temporäre Satz-IDs, ausstehende Patches und Serverdaten. Prüfe, ob lokale Abweichungen bereits bestätigte neuere Werte überschreiben. Prüfe Notizen und Satzpausen getrennt. Ein bestätigter temporärer Satz darf beim Reload nicht doppelt auftauchen.
6. Draft und Timer verwenden im geprüften Stand Session-IDs als Schlüssel. Prüfe im tatsächlich verwendeten Speicher das Verhalten bei Kontowechsel und Sessionende. B darf vor dem Laden eigener Daten keinen Entwurf von A sehen. Löse nötige Korrekturen im Trainingsmodul. Geschützten Logout unverändert lassen.

## Konkreter Nachweis

Erstelle deterministische Timer- und Merge-Tests mit kontrollierter Uhr. Prüfe zusätzlich den echten lokalen Ablauf mit Navigation, Retry und Reload. Dokumentiere für jede Eingabe den nach Reload gespeicherten Zustand. Bei fehlendem Browser die Unit- und Serviceprüfungen fortsetzen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### TRAIN-708 · Live-Start

- **Ziel** – Geplante oder freie Einheit starten.
- **Abnahme** – Korrekte Übungen, eindeutige Session.

### TRAIN-709 · Live-Layout

- **Ziel** – Header, Zurück-Button, Safe Areas korrigieren.
- **Abnahme** – Auf geprüften Mobilgrößen nichts abgeschnitten.

### TRAIN-710 · Sätze

- **Ziel** – Gewichte, Wiederholungen und Satzstatus speichern.
- **Abnahme** – Nach Reload korrekte Session und Werte.

### TRAIN-711 · Belastung

- **Ziel** – Vorhandenes RPE/RIR validieren und speichern.
- **Abnahme** – Passende Werte persistent, keine unvereinbarten Schemaänderungen.

### TRAIN-712 · Pausentimer

- **Ziel** – Start/Pause/Fortsetzen/Reset.
- **Abnahme** – Korrekte Zeit auch nach Navigation und vorübergehendem Hintergrundzustand.

### TRAIN-713 · Session-Wiederherstellung

- **Ziel** – Laufendes Training nach Reload erhalten.
- **Abnahme** – Wiederaufnahme ohne fremde Kontodaten oder Duplikate.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [11_Abschluss_Statistik](11_Abschluss_Statistik.md) im selben Agentenlauf.
