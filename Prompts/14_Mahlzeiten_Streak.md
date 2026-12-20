# 14 · Mahlzeiten, Pläne, Streak und Wasser durchgängig testen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/lib/nutrition-log-saved-meal.ts`
- `src/lib/nutrition-plans.ts`
- `src/lib/nutrition-plan-cache.ts`
- `src/lib/nutrition-streak.ts`
- `src/lib/nutrition-day-rollover.ts`
- `src/lib/nutrition-to-home.ts`
- `src/app/api/nutrition/`

## Arbeitsauftrag für Cursor

1. Speichere eine Testmahlzeit aus zwei Zutaten. Lade sie erneut, verwende sie an einem anderen lokalen Tag und ändere die Menge. Prüfe, dass vergangene Logs nicht ungewollt mit der Vorlage verändert werden. Ein fehlgeschlagener Schreibvorgang darf keinen neuen Eintrag hinterlassen.
2. Prüfe Rezeptportionen und Planaktivierung. Ein Rezept mit vier Portionen und 1.200 kcal insgesamt ergibt für anderthalb Portionen 450 kcal. Geplante Mahlzeiten zählen erst nach tatsächlichem Logging als gegessen. Teste schnellen Planwechsel, Kalendernavigation und verspätete Antworten.
3. Prüfe den Streak mit einer kontrollierten lokalen Uhr. Montag zwei erfolgreiche Lebensmittel ergeben einen Tag. Dienstag nur Wasser, Training und App-Start. Bis der Dienstag ganz vergangen ist, darf der Montag sichtbar bleiben. Mittwoch mit neuem Lebensmittel ergibt einen neuen Streak von einem Tag. Prüfe auch gescheitertes Logging, rückdatierte Einträge, Mitternacht und Entfernen des letzten Eintrags nach geltender Regel.
4. Teste Wasser über Tagesgrenzen. 250 ml plus 0,5 l ergeben 750 ml. Prüfe Bearbeitung, Offlinefehler und Reload. Wasser verändert weder Makros noch den Food-Streak.
5. Gehe den Ablauf Suche → Hinzufügen → Bearbeiten → bestätigt Löschen im UI durch. Kontrolliere jeweils Tageswerte, Home, Kalender und erneutes Laden mit zwei Konten.

## Konkreter Nachweis

Nutze test-nutrition-streak.ts, test-nutrition-active-plan-cache.ts, test-nutrition-calendar-cache.ts, test-nutrition-plans.ts, test-nutrition-display.ts und test-recipe-filters.ts. Ergänze fehlende Tests an der fachlichen Grenze, statt nur gerenderte Texte zu vergleichen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### NUTR-807 · Gespeicherte Mahlzeiten

- **Ziel** – Speichern und erneut loggen.
- **Abnahme** – Eigene Mahlzeit persistent, korrekte Nährwerte beim Wiederverwenden.

### NUTR-808 · Rezepte/Pläne

- **Ziel** – Portionen und aktive Pläne konsistent behandeln.
- **Abnahme** – Korrekte Nährwerte und benutzerbezogene Cache-Aktualisierung.

### NUTR-809 · Nutrition Streak

- **Ziel** – Aufeinanderfolgende Ernährungstage korrekt zählen.
- **Abnahme** – Ein Tag pro lokalen Kalendertag mit erfolgreichem Food-Log, Wasser/Training irrelevant, ausgelassener Tag unterbricht.

### NUTR-810 · Wasser

- **Ziel** – Einträge und Tageswerte korrekt verwalten.
- **Abnahme** – Einheiten, Tageswechsel und Persistenz getestet.

### NUTR-811 · Ernährungsabnahme

- **Ziel** – Kompletter Logging-Ablauf.
- **Abnahme** – Suchen, hinzufügen, bearbeiten, bestätigt löschen und Tageswerte korrekt.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [15_Fortschritt](15_Fortschritt.md) im selben Agentenlauf.
