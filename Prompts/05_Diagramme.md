# 05 · Zeitreihen ohne abgeschnittene Historie anzeigen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/components/progress/wearable-steps-chart.tsx`
- `src/components/progress/progress-charts-section.tsx`
- `src/components/charts/lazy-stat-chart.tsx`
- `src/lib/progress-chart-utils.ts`
- `src/app/(app)/progress/page.tsx`

## Arbeitsauftrag für Cursor

1. Prüfe WEAR-511 gezielt nach. „Gesamt“ beginnt aktuell vor fünf Jahren, die Anfrage ist auf 500 Zeilen begrenzt und das Repository sortiert aufsteigend. Belege den Fehler mit einem sechs Jahre alten Punkt und mehr als 500 Zeilen bis heute. Nutze die gemeinsame Auswertung aus Paket 04. Voller Zeitraum mit begrenzter Punktzahl, z. B. serverseitig passend gruppiert. Alte und neueste Werte müssen vertreten sein.
2. Implementiere die Filter je Diagramm unabhängig. Nutze die vorhandene Bereichsdefinition konsistent. Dokumentiere rollierende Zeitfenster und Kalendergrenzen. Bei „Tag“ zeige nur belegte Auflösung. Aus einem Tageswert keinen Stundenverlauf erzeugen. Keine Verbindungslinie über unbekannte Phasen, wenn dadurch Kontinuität vorgetäuscht wird.
3. Trenne Puls, Ruhepuls, HRV SDNN und RMSSD, Schlaf, aktive Energie und Distanz. Einheit und Darstellung müssen zu den Daten passen. Prüfe verfügbare HAE-Felder, Adapter, Speicherung und Leseweg vor jeder Grafik. Wo der Import fehlt, den fehlenden Teil mit belegtem Vertrag umsetzen oder transparent markieren. Optionale Werte nur bei geeigneter Datenbasis.
4. Wechselnde Filter dürfen keine alten Antworten anzeigen. Ladefehler mit Wiederholen von echten Leerzuständen unterscheiden. Nutze vorhandene Lazy-Komponenten. Teste kleine Breiten, Tooltip und zugängliche Beschriftung.

## Konkreter Nachweis

Zwei Diagramme parallel öffnen. Eines auf Gesamt, das andere auf Tag stellen. Schnelle Wechsel mit verzögertem ersten Request prüfen. Vergleiche Stichproben gegen Home und serverseitige Summen. Kontrolliere Datenlücken und Schaltjahr. Keine Verdopplung des historischen Downloads pro Diagramm.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-512 · Puls-Chart

- **Ziel** – Reale Herzfrequenzzeitreihe.
- **Abnahme** – Eigener Filter, geeignete Aggregation.

### WEAR-513 · Ruhepuls-Chart

- **Ziel** – Ruhepulsmessung separat darstellen.
- **Abnahme** – Eigener Filter, kein erfundener Ruhepuls.

### WEAR-514 · HRV-Chart

- **Ziel** – Vorhandene HRV-Werte anzeigen.
- **Abnahme** – SDNN/RMSSD getrennt, eigener Filter, fehlende Daten transparent.

### WEAR-515 · Schlaf-Chart

- **Ziel** – Historische Dauer/Phasen darstellen.
- **Abnahme** – Eigener Filter, richtige Tageszuordnung.

### WEAR-516 · Energie-/Distanz-Charts

- **Ziel** – Aktivitätsverlauf anzeigen.
- **Abnahme** – Korrekte Einheiten, je Diagramm eigener Filter.

### WEAR-517 · Optionale Messwerte

- **Ziel** – SpO2, Atemfrequenz, VO2max etc. nur bei Verfügbarkeit.
- **Abnahme** – Kein Fake-Wert und klare leere Zustände.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [06_Workouts_Recovery](06_Workouts_Recovery.md) im selben Agentenlauf.
