# 15 · Körperdaten, Fotos und Diagramme konsistent anzeigen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/progress/route.ts`
- `src/app/api/progress/photos/[id]/image/route.ts`
- `src/lib/progress-photo-storage.ts`
- `src/lib/storage/private-storage.ts`
- `src/lib/progress-chart-utils.ts`
- `src/lib/progress-cache.ts`
- `src/components/progress/`

## Arbeitsauftrag für Cursor

1. Prüfe Gewicht und Maße mit zwei lokalen Tagen, Dezimalwerten und einer Korrektur an einem früheren Tag. Nach Reload müssen der letzte gültige Stand, Verlauf, Trend und davon abhängige Profil- und Zielwerte denselben Datenstand zeigen. Keine doppelte Speicherung durch lokale Datumsverschiebung.
2. Verwende ausschließlich synthetische Bilddateien ohne Personen. Prüfe Upload, Vergleich, Sortierung, fehlendes Bild und berechtigte Entfernung von Testobjekten. Verfolge den privaten Objektschlüssel bis zur autorisierten Auslieferung. Alte /uploads/-Verweise dürfen keinen öffentlichen Fallback erzwingen. Keine Storage-Policy ändern, keine reale Fotomigration starten.
3. Teste anonymen Zugriff, A und B, direkte Bildanfrage und erneuten Aufruf nach Kontowechsel. Kontrolliere Bildercache und Fehleransichten. Keine echten Bildpfade oder signierten URLs im Bericht.
4. Inventarisiere Diagramme in Gewicht, Maßen, Ernährung, Training und Wearables. Prüfe pro Grafik Tag, Woche, Monat, Jahr und Gesamt. Filter bleiben unabhängig, alle fünf Optionen sind auch auf 320 px bedienbar. Leere Daten, ein Punkt, sehr lange Historie, verspätete Antworten und Zeitzonenwechsel berücksichtigen.
5. Prüfe die Aktualisierung nach Änderungen ohne kompletten Seitenreload und den Zustand nach hartem Reload. Verwende bestehende Chart- und Cache-Komponenten.

## Konkreter Nachweis

Ergänze Tests für lokale Datumsgrenzen, isolierte Fotoauslieferung und zwei unabhängige Filter. Führe für PROG-816 einen lokalen Ablauf vom Eintragen bis zur aktualisierten Grafik durch. Fehlende externe Storage-Prüfungen explizit offenhalten.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### PROG-812 · Gewicht

- **Ziel** – Speicherung und sofortige Anzeige.
- **Abnahme** – Persistente Daten, korrekte abhängige Berechnung.

### PROG-813 · Körpermaße

- **Ziel** – Eigene Messwerte speichern und historisch zeigen.
- **Abnahme** – Bearbeitung, Reload und Isolation getestet.

### PROG-814 · Fotos

- **Ziel** – Privater Upload, Persistenz und Vergleich.
- **Abnahme** – Autorisierte eigene Bilder, fremde/öffentliche Zugriffe blockiert.
- **STOPP** – Storage-/Policy-Änderung oder produktive Tests freigeben.

### PROG-815 · Chart-Zeitfilter

- **Ziel** – Individuelle Filter statt globalem Selector.
- **Abnahme** – Tag/Woche/Monat/Jahr/Gesamt je Diagramm unabhängig, ohne horizontales Scrollen.

### PROG-816 · Fortschrittsabnahme

- **Ziel** – Speicherung, Historien und Cache gemeinsam testen.
- **Abnahme** – Reale Änderungen korrekt und ohne unnötigen Reload sichtbar.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [16_Coach](16_Coach.md) im selben Agentenlauf.
