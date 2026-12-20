# 20 · Die Implementierung für die HTL-Diplomarbeit belegen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `docs/`
- `docs/wearables/PHASE_1_ARCHITECTURE.md`
- `docs/wearables/HEALTH_AUTO_EXPORT_CONTRACT.md`
- `docs/wearables/HEALTH_AUTO_EXPORT_SETUP.md`
- `prisma/schema.prisma`
- `PROJECT_CONTEXT.md`
- `README.md`

## Arbeitsauftrag für Cursor

1. Prüfe vorhandene Unterlagen und aktualisiere passende Abschnitte an Ort und Stelle. Nutze einen verlinkten Einstieg. Historische Berichte behalten ihr Datum. Widersprüche auflösen, etwa den alten Eintrag „Kein Import-Endpunkt“ neben dem heutigen POST-Handler und dem noch ausstehenden Gerätetest.
2. Dokumentiere Browser, Next.js-Routen, Services, Prisma und Datenbank. Zeige den Datenweg für einen gespeicherten Satz, einen Food-Log und den Wearable-Import. Erstelle ein lesbares ER-Diagramm aus dem tatsächlichen Schema mit Schlüsseln, Kardinalitäten und relevanten Löschregeln. Trenne geplante und vorhandene Modelle.
3. Beschreibe Messgerät, Zepp bei Amazfit, Apple Health, externe iPhone-App, HTTPS-Anfrage und Datenverarbeitung. Skizziere die Systemgrenzen. Trenne getestete Software, Herstellerangaben und reale Ergebnisse. Führe für den Hardwareversuch Prüfschritt, Soll, Ist, Abweichung und Nachweis. Ungeprüfte Felder bleiben offen.
4. Dokumentiere tatsächlich unterstützte API-Methoden, Eingaben, Einheiten, Berechtigungen, Fehler und Größenlimits anhand des Codes. Nur synthetische Beispiele. Beschreibe Einwilligung, Datenminimierung, Aufbewahrung, Widerruf, Löschen und Grenzen externer KI. Offene organisatorische Punkte getrennt ausweisen.
5. Ergänze Testübersicht, Windows-Einrichtung, isolierte Testumgebung, Startvoraussetzungen und kurze Nutzerabläufe. Schreibe nur belegte Versionsangaben. Nenne benötigte Konfigurationsnamen ohne Werte. Dokumentiere KI-Hilfe anhand der tatsächlichen Arbeitsweise. Kennzeichne konkret KI-generierte React-Abschnitte gemäß Schulvorgabe. Keine erfundene Urheberschaft.
6. Synchronisiere PROJECT_CONTEXT.md mit TASKS.md und den geprüften Ergebnissen. Prüfe Links, Startbefehle und die Trennung von lokalem und produktivem Stand.

## Konkreter Nachweis

Prüfe jede beschriebene Route gegen den Handler, jede Modellbeziehung gegen das Schema und jeden Teststatus gegen einen Beleg. Vermerke fehlende Versuche ausdrücklich. Lass die Dokumentation den tatsächlichen Stand beschreiben, auch wenn Aufgaben noch offen sind.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### DOC-1301 · Systemarchitektur

- **Ziel** – Tatsächliches Frontend/Backend/DB/Auth/Integrationen dokumentieren.
- **Abnahme** – Stimmt mit Repository überein.

### DOC-1302 · Datenmodell

- **Ziel** – Relationen und Benutzerzuordnung erklären.
- **Abnahme** – Aktuelles ER-Diagramm oder nachvollziehbare Modellbeschreibung.

### DOC-1303 · Hardwareanbindung

- **Ziel** – Uhr → Smartphone → Health → HAE → NEXFORM erklären.
- **Abnahme** – Realer Datenfluss, Testaufbau und Einschränkungen korrekt, keine native App behauptet.

### DOC-1304 · API-Dokumentation

- **Ziel** – Wichtige Endpunkte, Auth, Fehler und Limits.
- **Abnahme** – Entspricht realen Schnittstellen ohne Secrets.

### DOC-1305 · Datenschutz/Sicherheit

- **Ziel** – Isolation, Tokens, Consent und Schutzmaßnahmen erläutern.
- **Abnahme** – Technische Maßnahmen von offenen organisatorischen/rechtlichen Punkten getrennt.

### DOC-1306 · Testdokumentation

- **Ziel** – Testfälle und Ergebnisse nachvollziehbar darstellen.
- **Abnahme** – Nur tatsächlich ausgeführte Tests als bestanden, bekannte Einschränkungen enthalten.

### DOC-1307 · KI-Einsatz

- **Ziel** – KI-Unterstützung transparent nach Schulvorgaben dokumentieren.
- **Abnahme** – KI-generierte und selbst erstellte/überarbeitete Teile korrekt und wahrheitsgemäß beschrieben.

### DOC-1308 · Entwicklungsanleitung

- **Ziel** – Windows-Setup, Start und Tests reproduzierbar.
- **Abnahme** – Voraussetzungen und Konfiguration dokumentiert, keine realen Secrets.

### DOC-1309 · Benutzeranleitung

- **Ziel** – Kernfunktionen und Smartwatch-Setup erklären.
- **Abnahme** – Entspricht tatsächlich getesteten Funktionen.

### DOC-1310 · Kontext aktualisieren

- **Ziel** – PROJECT_CONTEXT.md final verifizieren.
- **Abnahme** – Tatsächliche Pfade, Versionen, Modelle und Einschränkungen dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [21_Abnahme](21_Abnahme.md) im selben Agentenlauf.
