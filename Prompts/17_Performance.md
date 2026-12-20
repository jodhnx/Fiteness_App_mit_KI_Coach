# 17 · Langsame Pfade messen und gezielt verbessern

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/lib/app-init-perf.ts`
- `src/lib/app-init.ts`
- `src/lib/post-login-cache.ts`
- `src/lib/nav-cache-warmer.ts`
- `src/lib/client-cache.ts`
- `src/lib/persistent-cache.ts`
- `src/components/layout/app-client-shell.tsx`
- `src/app/api/bootstrap/`
- `scripts/measure-api-performance.ts`

## Arbeitsauftrag für Cursor

1. Prüfe Messskript und Zielserver vor der Ausführung. Gleiche lokale Datenbasis, Build-Art, Browserprofil, Gerätegröße und Messpunkte vor und nach jeder Änderung. Nenne bei kleinen Stichproben Einzelwerte und Median. Trenne kalten Prozess, kalten Cache und warme Navigation. Verwende keine erfundenen Werte oder Zielprozente.
2. Messe mindestens den ersten verwendbaren Inhalt nach regulärem Login, Home, Training, Ernährung, Fortschritt, Coach und Zurück. Schlüssle Zeit, Anzahl Requests, Antwortgröße, redundante Requests, DB-Abfragen und blockierende Komponenten auf. Entferne Nutzer- und Geheimdaten aus den Messbelegen.
3. Verfolge Bootstrapping, Provider, Warmer und gezielte Revalidierung. Prüfe doppelte Anfragen mit gleichen Parametern, unnötige Warteketten und zu früh geladene Diagramme. Unterscheide identische Anfragen von verschiedenen Nutzern, Tagen und Filtern. Verändere nur den nachgelagerten Datenpfad.
4. Priorisiere die größten gemessenen Kosten. Optimiere selektierte Felder, begrenzte Historien, N+1, Render-Ursachen und Bundle nur bei Nachweis. Wiederhole die Messung nach jeder isolierbaren Änderung. Keine Freigabe für eine von PERF-1005 gesondert gestoppte Indexmigration unterstellen.
5. Prüfe invalidierte Ansichten nach Log, Workout, Import, Löschung, Logout, Kontowechsel, Mitternacht und Zeitzonenwechsel. Schnelleres Laden mit veralteten oder fremden Daten ist ein Fehler.

## Konkreter Nachweis

Nutze test-bootstrap-dedup.ts, test-instant-restore.ts, test-keep-alive-freeze.ts, test-cache-isolation.ts, test-scroll-restore.ts und test-nutrition-active-plan-cache.ts nach Prüfung. Dokumentiere Ausgangswert, Endwert, Messbedingungen und Restengpass. Ohne messbaren Effekt unnötige eigene Optimierungen weglassen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### PERF-1001 · Messbasis

- **Ziel** – Ladezeiten, Requests und ggf. Bundle-Metriken erfassen.
- **Abnahme** – Reproduzierbare Ausgangsmessungen und Bedingungen dokumentiert.

### PERF-1002 · Startup-Audit

- **Ziel** – Blockierende Initialisierung finden.
- **Abnahme** – Abhängigkeiten und Requests dokumentiert.

### PERF-1003 · Post-Login-Datenladen

- **Ziel** – Cold Starts/Initialisierung optimieren.
- **Abnahme** – Messbar besser oder keine zusätzliche Verzögerung, Auth-Flow unverändert.

### PERF-1004 · Requests

- **Ziel** – Redundante Fetches deduplizieren.
- **Abnahme** – Identische parallele Requests zusammengefasst, Daten korrekt.

### PERF-1005 · Queries

- **Ziel** – DB-Abfragen auf Felder, Zeiträume und N+1 optimieren.
- **Abnahme** – Nachvollziehbare Verbesserungen.
- **STOPP** – Indexmigration freigeben.

### PERF-1006 · Bundle

- **Ziel** – Unnötiges Client-JS reduzieren.
- **Abnahme** – Gemessene Reduktion oder dokumentierte Begründung.

### PERF-1007 · Re-Renders

- **Ziel** – Gemessene unnötige Updates reduzieren.
- **Abnahme** – Weniger unnötige Renders ohne Zustandsfehler.

### PERF-1008 · Invalidierung

- **Ziel** – Änderungen an Zielen, Gewicht, Ernährung, Training, Health und Plänen korrekt übernehmen.
- **Abnahme** – Abhängige Ansichten aktuell, keine unnötigen Reloads.

### PERF-1009 · Account/Datum

- **Ziel** – Veraltete Tage/fremde Konten verhindern.
- **Abnahme** – Tests für Logout, Kontowechsel, Mitternacht und Zeitzonenwechsel grün.

### PERF-1010 · Vergleich

- **Ziel** – Abschlussmessung gegen Baseline.
- **Abnahme** – Vergleichbare Messbedingungen, Verbesserungen oder dokumentierte Restengpässe, keine relevante Regression.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [18_Sicherheit](18_Sicherheit.md) im selben Agentenlauf.
