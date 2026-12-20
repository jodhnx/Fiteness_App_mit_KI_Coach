# 03 · Anzeigefreigaben, Puls und Schlaf korrekt auswerten

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/wearables/metrics/route.ts`
- `src/lib/wearables/repository.ts`
- `src/lib/wearables/consent.ts`
- `src/lib/wearables/consent-store.ts`
- `src/lib/wearables/aggregation.ts`
- `src/lib/wearables/providers/hae-adapter.ts`
- `src/lib/wearables/sync.ts`

## Arbeitsauftrag für Cursor

Prüfe zuerst die Zugriffsgrenze. Im gelesenen GET-Pfad sehe ich Session und userId, jedoch keine erkennbare Prüfung von display pro Verbindung und Kategorie. Verfolge die gesamte Kette. Bei bestätigter Lücke einen verknüpften Korrekturtask anlegen und vor neuen Anzeigen schließen. Verwende die bestehenden Consent-Helfer. Filtere vor Aggregation und Begrenzung. Auch Abfragen ohne metric müssen korrekt eingeschränkt sein. Prüfe fehlende, inaktive, getrennte und widerrufene Verbindungen. Keine nachträgliche Filterung allein im Browser.

1. Prüfe limit als positive ganze Zahl, maximal 500 für die vorhandene Lese-API. Ungültige Eingaben kontrolliert behandeln. Prüfe gültige Zeitstempel, Sortierung bei identischen Zeiten und dokumentiere die Intervallgrenzen.
2. Der HAE-Adapter übernimmt bei heart_rate aktuell Avg. Rekonstruiere daraus keine gemessenen Minima oder Maxima. Trenne echte Samples, Gruppenmittel und dokumentierte Extrema. Bei 60 und 90 bpm mit belegten Stichprobenumfängen 1 und 3 beträgt das gewichtete Mittel 82,5 bpm. Fehlen Gewichte oder kompatible Zeitbezüge, kennzeichne die Aussagegrenze. Ruhepuls ist eine eigene Metrik.
3. Schlaf über Mitternacht, Tageswechsel, überlappende Segmente, Nickerchen und die Sommerzeit prüfen. Hole auch Sitzungen, die vor dem Fenster starten und hineinreichen. Verwende eine dokumentierte lokale Zuordnung. Zeit im Bett und Wachzeit sind keine Schlafdauer. Prüfe die Bedeutung von totalSleep gegenüber dem berechneten Zeitfenster. Eine Zusammenfassung und ihre Segmente dürfen sich nicht addieren.
4. Der Update-Zweig für bestehenden Schlaf schreibt im gelesenen Stand nur Dauer, lightSec und Importzeit. Prüfe korrigierte REM-, Tief-, Wach- und unspezifische Zeiten einschließlich entfallener Felder. Kläre Vollersatz gegenüber Teilkorrektur anhand des belegten Vertrags.

## Konkreter Nachweis

Erweitere test-wearable-consent.ts, test-wearable-repository.ts, test-hae-adapter.ts und test-wearable-import.ts. Teste zwei Verbindungen mit verschiedenen Freigaben, gemischte Kategorien, Widerruf nach erstem Abruf, fehlende Werte und korrigierten Schlaf. Ein fehlender Gerätebeleg bleibt sichtbar.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-503 · Pulsstatistik

- **Ziel** – Fachlich korrekte Min/Max/Ø soweit Datenbasis geeignet.
- **Abnahme** – Durchschnitt unterschiedlicher Granularität nicht blind gemittelt, fehlende Werte korrekt.

### WEAR-504 · Schlafaggregation

- **Ziel** – Schlafdauer/Phasen aus Intervallen bzw. geeigneten Aggregaten.
- **Abnahme** – Überlappungen und Mitternacht geprüft. Keine erfundenen Phasen.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [04_Cache_Home](04_Cache_Home.md) im selben Agentenlauf.
