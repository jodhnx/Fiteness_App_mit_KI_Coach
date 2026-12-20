# 01 · Die reale Übertragung nachvollziehbar testen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `docs/wearables/HEALTH_AUTO_EXPORT_SETUP.md`
- `docs/wearables/HEALTH_AUTO_EXPORT_CONTRACT.md`
- `src/app/api/wearables/import/health-auto-export/route.ts`

## Arbeitsauftrag für Cursor

WEAR-302 ist schon abgehakt. Nutze die Anleitung. Prüfe, ob ihr Header, die Zeitgruppierung und die unterstützten Kategorien noch dem Code entsprechen. Bereite bei fehlender Freigabe nur ein kurzes leeres Prüfprotokoll in der bestehenden Dokumentation vor. Danach sofort zu Paket 02. Das ist keine Aufforderung, einen Dienst bereitzustellen.

1. Vor dem ersten echten Lauf müssen Testperson, Konto, Kategorie, HTTPS-Testziel, isolierte Datenbank und Aufräumplan bestätigt sein. Beginne mit Schritten, wenn genau diese freigegeben sind. Weder die laufende Produktions-App noch ein öffentlicher Tunnel oder ein freigegebener DB-Port sind eine Ausweichlösung.
2. Lass die Testperson den Weg Amazfit Balance → Zepp → Apple Health oder Apple Watch → Apple Health bestätigen. Die externe iPhone-App Health Auto Export sendet an den vereinbarten Endpunkt. Kein Fernstart aus dem Browser. Das Exportgeheimnis bleibt beim Gerät.
3. Vor Ort Quelle, Zeitbereich, Zeitzone, Einheit und Konto gegenprüfen. Erfasse nur Prüfergebnis, Abweichungsklasse und Softwarestand. Export wiederholen, anschließend eine belegte Korrektur testen. Wiederholung darf keinen zusätzlichen Tageswert erzeugen. Eine Korrektur muss denselben fachlichen Wert ersetzen.
4. Schlaf, Puls, Energie und Aktivitäten nur einzeln nach Freigabe und tatsächlicher Verfügbarkeit prüfen. Für Hintergrundsync Beobachtungsfenster und Verzögerung dokumentieren. Keine Garantie eines Intervalls.

## Konkreter Nachweis

Belege pro Stufe getrennt führen. Vorhandene Adaptertests belegen das Format. WEAR-313 erfordert einen realen vollständigen Transfer. WEAR-609 und WEAR-611 sind separate Abnahmen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-301 · Test-Setup

- **Ziel** – Sicherer Weg zur Einrichtung einer Test-Connection, Consent und Credential vor fertiger UI.
- **Abnahme** – In isolierter Umgebung erzeugbar, kein Token in Repo/Logs.
- **STOPP** – Echte Testperson und Datenkategorien vorher freigeben lassen.

### WEAR-303 · HTTPS-Testumgebung

- **Ziel** – Von iPhone erreichbarer sicherer Test-Endpunkt mit isolierter DB.
- **Abnahme** – HTTPS, Auth, Consent und Isolation getestet.
- **STOPP** – Deployment/Testmigration/Config-Freigabe vor Durchführung. Keine produktive DB.

### WEAR-304 · Amazfit → Zepp

- **Ziel** – Hardwaredaten in Zepp bestätigen.
- **Abnahme** – Realer Messwert in Zepp vorhanden.
- **MANUELL** – Nutzer bestätigt.

### WEAR-305 · Zepp → Apple Health

- **Ziel** – Freigegebene Daten in Apple Health nachweisen.
- **Abnahme** – Realer Wert samt Quelle vorhanden.
- **MANUELL** – Nutzer erteilt Freigabe und bestätigt.

### WEAR-306 · HAE konfigurieren

- **Ziel** – REST-Export mit korrektem Header/HTTPS-Ziel.
- **Abnahme** – Nutzer hat Export und Kategorien konfiguriert.
- **MANUELL** – Installation und Konfiguration. Keine kostenpflichtige Funktion ohne Zustimmung.

### WEAR-307 · Reale Schritte

- **Ziel** – Erster End-to-End-Import.
- **Abnahme** – Reale Schritte mit richtiger Quelle, Zeit und User gespeichert. Keine sensiblen Details im Bericht.

### WEAR-308 · Weitere Messwerte

- **Ziel** – Energie, Distanz, Herzfrequenz und Schlaf prüfen.
- **Abnahme** – Tatsächlich verfügbare Kategorien verifiziert. Nicht exportierbare Werte dokumentiert und als fehlend behandelt.

### WEAR-309 · Workouts

- **Ziel** – Reale importierte Aktivität prüfen.
- **Abnahme** – Reale Aktivität korrekt gespeichert oder fehlende Provider-Unterstützung nachweisbar dokumentiert.
- **MANUELL** – Erforderliches Testtraining vom Nutzer.

### WEAR-310 · Wiederholung

- **Ziel** – Denselben realen Export erneut verarbeiten.
- **Abnahme** – Keine unberechtigten zusätzlichen Datensätze.

### WEAR-311 · Überlappungen/Korrekturen

- **Ziel** – Korrigierte und überlappende Exporte testen.
- **Abnahme** – Aggregate aktualisiert. Keine künstliche Erhöhung. Reale Grenzen dokumentiert.

### WEAR-312 · Hintergrundsync

- **Ziel** – Tatsächliches Übertragungsverhalten beobachten.
- **Abnahme** – Beobachtete Verzögerungen und Einschränkungen dokumentiert.
- **MANUELL** – Nutzer bestätigt erforderliche reale Beobachtung, keine garantierten Zeitintervalle behaupten.

### WEAR-313 · Phase-3-Abnahme

- **Ziel** – Hardware-Datenfluss nachweisen.
- **Abnahme** – Mindestens ein realer End-to-End-Transfer bestätigt, weitere verfügbare Kategorien und Grenzen dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [02_Geraete](02_Geraete.md) im selben Agentenlauf.
