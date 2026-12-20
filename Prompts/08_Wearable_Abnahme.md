# 08 · Wearable-Import und Datenlebenszyklus belastbar prüfen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/wearables/import/health-auto-export/route.ts`
- `src/lib/wearables/sync.ts`
- `src/lib/wearables/credential-store.ts`
- `src/lib/wearables/connection-service.ts`
- `scripts/test-wearable-import.ts`
- `docs/wearables/`

## Arbeitsauftrag für Cursor

1. Erstelle eine Testmatrix für zwei synthetische Konten und mehrere Verbindungen. Prüfe Besitz, Rotation, Ablauf, Trennung, Widerruf je Kategorie und gleichzeitigen Import. Überprüfe, dass ein bereits laufender Request nach abgeschlossenem Widerruf die Verbindung nicht wieder aktiviert. Prüfe konkurrierende Wiederholungen und persistente Zähler anhand des finalen DB-Zustands. Fehler dürfen keine erfolgreiche Speicherung melden.
2. Die Route liest derzeit req.text() und übergibt text.length als byteLength. Prüfe die Grenze IMPORT_MAX_BYTES auch bei UTF-8-Mehrbytezeichen, fehlender Größenangabe und knapp zu großem Body. Begrenze die gelesene Menge vor teurer Verarbeitung. Prüfe das vorhandene Minutenlimit lokal, einschließlich parallel eintreffender Anfragen. Keine Last auf externe Ziele.
3. Prüfe echte Korrekturen und fehlgeschlagene Transaktionen. Vergleiche created, updated und invalid mit dem persistierten Zustand, lastSyncAt und bereinigtem Fehlercode. Unterscheide unbekannte Nutzdaten, Zeitfehler und fehlende Freigaben. Prüfe die Bedeutung fehlgeschlagener Importe für den HTTP-Vertrag und bestehende Clients, bevor du Antworten änderst.
4. Messe auf der isolierten Testdatenbank kleine und größere zulässige Batches. Der aktuelle Schreibpfad liest und schreibt je Zeile. Erfasse Abfragezahl, Dauer, Duplikate und Speicherbedarf. Optimiere nach Messung. Prüfe Startverhalten und Bootstrap ohne große Historien. Lege neue Indexmigrationen bei explizitem Task-Stopp zur Freigabe vor.
5. Ergänze die Anleitungen mit belegtem Funktionsstand, Status, Exportgrenzen, Wiederimport und tatsächlichen Testergebnissen. Halte reale Hardware und lokale Tests getrennt.

## Konkreter Nachweis

Prüfe test-wearable-credentials.ts, test-wearable-credential-store.ts, test-wearable-connections.ts, test-wearable-import.ts, test-wearable-delete.ts und die relevanten Basis- und Adaptertests. Bei fehlender Hardware bleiben WEAR-609 und WEAR-611 offen. Unabhängige Dokumentation und Training fortsetzen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-601 · Isolation

- **Ziel** – Benutzertrennung über API, DB, Cache und Coach.
- **Abnahme** – Konten A/B und Account-Wechsel ohne Datenleck getestet.

### WEAR-602 · Token/API-Sicherheit

- **Ziel** – Auth, Rotation, Widerruf, Limits, Logs und konkurrierende Imports.
- **Abnahme** – Negativtests grün.

### WEAR-603 · Consent/Widerruf

- **Ziel** – Verarbeitungsgrenzen durchsetzen.
- **Abnahme** – Keine weitere unzulässige Verarbeitung nach Widerruf. Externe KI getrennt.

### WEAR-604 · Löschtests

- **Ziel** – Genehmigte Löschstrategie verifizieren.
- **Abnahme** – Isolierte Testdaten vollständig und korrekt gelöscht.

### WEAR-605 · DB-Performance

- **Ziel** – Queries/Indizes prüfen.
- **Abnahme** – Keine unbeschränkten/N+1-Abfragen, nachvollziehbare Messung.
- **STOPP** – Neue Migration freigeben.

### WEAR-606 · Lasttest

- **Ziel** – Größere historische Importe unter Plattformgrenzen.
- **Abnahme** – Gemessene Verarbeitung ohne unkontrollierte Timeouts/Duplikate.

### WEAR-607 · Startup

- **Ziel** – Wearables verlangsamen App-Start nicht unnötig.
- **Abnahme** – Request-/Ladevergleich, keine volle Historie im Bootstrap.

### WEAR-608 · Zeitgrenzen

- **Ziel** – DST, Tageswechsel, Zeitzonenwechsel.
- **Abnahme** – Entsprechende Regressionstests grün.

### WEAR-609 · Reale Hardware-Abnahme

- **Ziel** – Amazfit → NEXFORM inklusive Dashboard/Status verifizieren.
- **Abnahme** – Reale Daten stimmen mit Quelle überein.
- **MANUELL** – Nutzer bestätigt.

### WEAR-610 · Dokumentation

- **Ziel** – Architektur, Schema, API, Setup, Einschränkungen.
- **Abnahme** – Entspricht getesteter Implementierung, externe App und Hintergrundlimits ausdrücklich genannt.

### WEAR-611 · Smartwatch-Abnahme

- **Ziel** – Sechs Phasen abschließen.
- **Abnahme** – Alle Pflichtaufgaben, Tests und reale Hardwareprüfung abgeschlossen. Produktivstatus getrennt dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [09_Trainingsplaene](09_Trainingsplaene.md) im selben Agentenlauf.
