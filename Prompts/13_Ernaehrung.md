# 13 · Kalorien, Lebensmittelsuche, Barcode und Fotoanalyse prüfen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/lib/calorie-target.ts`
- `src/lib/nutrition-day.ts`
- `src/lib/nutrition-service.ts`
- `src/lib/food-per-100g.ts`
- `src/lib/food-macros.ts`
- `src/app/api/food/search/route.ts`
- `src/app/api/food/barcode/[ean]/route.ts`
- `src/app/api/nutrition/photo-recognize/route.ts`

## Arbeitsauftrag für Cursor

1. Verfolge Profil, Ziele, Home, Ernährung und Coach bis zur zentralen Tagesberechnung. Prüfe Zielwechsel zwischen Cut, Erhaltung und Aufbau mit denselben Testeingaben. Verbleibend und über Ziel müssen auch bei Überschreitung korrekt beschriftet sein. Vergleiche kcal, Gramm und Rundung über die Ansichten. Keine neue parallele Berechnung.
2. Lege eine rein synthetische Testportion von 150 g bei 200 kcal und 10 g Protein pro 100 g zugrunde. Erwartet sind 300 kcal und 15 g Protein. Prüfe Portion, halbe Portion, Dezimalkomma, Änderung und Löschung. Verwechsle weder Gramm und Portionen noch kJ und kcal. Fehlen Angaben für die Umrechnung von Volumen, keine Dichte erfinden.
3. Prüfe die vorhandene lokale Produktbasis auf belegte österreichische Lebensmittel, Marken, Schreibvarianten wie Topfen, Umlaute und Einheiten. Messe Suchdauer und Requests bei schnellen Änderungen. Eigenprodukte und öffentliche Katalogeinträge korrekt trennen. Keine Vollständigkeitsbehauptung aus alter Bestandszahl ableiten. Keine automatische Massenübernahme.
4. Verwende verifizierte vorhandene EAN-/UPC-Fixtures als Zeichenketten mit führenden Nullen. Prüfe unbekannten Code, zweifachen Scan, verweigerte Kamera, Abbruch und Freigabe der Kamera. Unbekannte Produkte führen zur manuellen Eingabe oder belegter Suche. Echte Kameraprüfung getrennt markieren.
5. Prüfe Bildvalidierung, Abbruch, keine Erkennung, mehrere Komponenten und Korrektur von Portionen mit lokalen Testantworten. Schätzungen müssen sichtbar und vor dem Speichern anpassbar sein. Kein externer Bildversand oder kostenpflichtiger Aufruf ohne Freigabe.

## Konkreter Nachweis

Prüfe test-nutrition-canonical.ts, test-nutrition-targets.ts, test-food-nutrition-consistency.ts, test-food-search.ts und test-food-ai-schema.ts auf Seiteneffekte und nutze geeignete Fälle. Dokumentiere getrennt, welche Daten lokal belegt, simuliert oder manuell zu testen sind.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### NUTR-801 · Zentrale Ernährungslogik

- **Ziel** – Home/Nutrition konsistent halten.
- **Abnahme** – Gleiche Tageskcal/Makros und korrekte Einheiten.

### NUTR-802 · Zielwechsel

- **Ziel** – Cut/Erhaltung/Aufbau und Gewichtsänderungen korrekt übernehmen.
- **Abnahme** – Abhängige Ziele sofort konsistent, keine neuen parallelen Formeln.

### NUTR-803 · Lebensmittelsuche

- **Ziel** – Bestehende DB und Suchleistung prüfen.
- **Abnahme** – Korrekte vorhandene Daten und gemessene Suchleistung.

### NUTR-804 · Österreichische Lebensmittel

- **Ziel** – Vorhandene Abdeckung und Lücken prüfen, erlaubte Quellen dokumentieren.
- **Abnahme** – Relevante Produkte auffindbar, keine erfundenen Nährwerte.
- **STOPP** – Produktiver Import/neuer kostenpflichtiger Dienst vorher freigeben.

### NUTR-805 · Barcode

- **Ziel** – EAN/UPC erfassen und nachschlagen.
- **Abnahme** – Reale bekannte Barcodes liefern belegte Daten, unbekannte kontrollierter Fallback. Gerätetest falls erforderlich manuell bestätigen.

### NUTR-806 · Fotoanalyse

- **Ziel** – Vorhandene Vision-Funktion zuverlässig nutzbar.
- **Abnahme** – Unterstütztes Bild verarbeitet, Schätzwerte gekennzeichnet und editierbar, private Daten geschützt.
- **STOPP** – Fehlende API-Konfiguration/Kosten/unklare Datenübermittlung klären.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [14_Mahlzeiten_Streak](14_Mahlzeiten_Streak.md) im selben Agentenlauf.
