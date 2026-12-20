# 18 · Berechtigungen, private Daten und Fehlerbehandlung prüfen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/`
- `src/lib/secure-upload.ts`
- `src/lib/storage/`
- `src/lib/api-response.ts`
- `src/lib/format-api-error.ts`
- `src/lib/security/`
- `package-lock.json`

## Arbeitsauftrag für Cursor

1. Erstelle anhand der vorhandenen Route Handler eine Matrix aus Ressource, Operation, Eigentümerprüfung, Rolle, validierten Feldern und Fehlerverhalten. Prüfe mit lokalen synthetischen Konten A und B und ohne Anmeldung die vorgesehenen Grenzen für Lesen, Ändern und Entfernen. Berücksichtige verschachtelte Ressourcen wie Satz/Session und Nachricht/Chat.
2. Nutze bestehende serverseitige Auth-Helfer. Prüfe Grenzen für leere oder ungültige Datumsangaben, Mengen, Einheiten, Dateitypen, Größen und Seitengrenzen. Validierung und Fehlerausgaben müssen zum vorhandenen API-Vertrag passen. Repariere belegte Mängel nur außerhalb geschützter Auth- und Account-Abläufe.
3. Führe unterstützte Login-, Registrierungs-, Rollen-, Passwort- und Logout-Regressionsprüfungen nur isoliert durch. Keine echten Mails, OAuth- oder Produktivzugriffe. Wo kein sicherer Test möglich ist, getrennt als ausstehend dokumentieren. Keine Änderung an Auth-Konfiguration, Middleware oder Account-Löschung.
4. Prüfe private Dateien, Chatverläufe, Gesundheitsdaten, Cache und externe Weitergaben. Berücksichtige Fehlerobjekte in handleApiError. Protokolliere nur bereinigte Fehlerklassen. Keine Geheimnisse, Tokens, direkten Verbindungsdaten, Fotos, Nachrichten oder Gesundheitswerte in Logs, Testreports oder Screenshots.
5. Prüfe Lockfile und vorhandene lokale Prüfberichte. Beurteile Auswirkungen und Kompatibilität, führe keine erzwungenen Upgrades aus. Keine externen Scans, automatischen Uploads oder Tests an realen Diensten. Dokumentiere bei fehlender aktueller Prüfung die Grenze.

## Konkreter Nachweis

Nutze geeignete vorhandene Tests erst nach Prüfung ihrer Konfiguration. Bericht je Prüffall mit erwartetem Zugriff, tatsächlichem Ergebnis, Korrektur und erneutem Test. Kritische Befunde als Release-Blocker kennzeichnen. Keine pauschale Behauptung rechtlicher Konformität.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### SEC-1101 · API-Autorisierung

- **Ziel** – Persönliche Daten auf Objekt-/Benutzerebene schützen.
- **Abnahme** – Unautorisierte und fremde Zugriffe in Tests blockiert.

### SEC-1102 · Eingabevalidierung

- **Ziel** – Manipulierte/ungültige Requests abweisen.
- **Abnahme** – Relevante Negativ- und Grenztests grün.

### SEC-1103 · Rollen

- **Ziel** – USER von ADMIN-Funktionen ausschließen.
- **Abnahme** – Unberechtigte Zugriffe abgewiesen.
- **STOPP** – Auth-Änderung freigeben.

### SEC-1104 · Auth-Regression

- **Ziel** – Login/Registrierung/Session/Logout/Passwort/E-Mail prüfen.
- **Abnahme** – Sichere Testumgebung bestätigt alle unterstützten Abläufe.
- **STOPP** – Funktionale Änderungen vorab freigeben.

### SEC-1105 · Private Dateien

- **Ziel** – Fotos und persönliche Uploads schützen.
- **Abnahme** – Kein unberechtigter Zugriff über URL/ID, zulässige Links begrenzt.
- **STOPP** – Produktions-Policy-Änderung freigeben.

### SEC-1106 · Dependencies

- **Ziel** – Vorhandene Pakete auf relevante Schwachstellen prüfen.
- **Abnahme** – Findings bewertet und sichere kompatible Fixes geprüft.
- **STOPP** – Breaking Updates freigeben.

### SEC-1107 · Logs/Secrets

- **Ziel** – Sensible Informationen aus Logging/Fehlern heraushalten.
- **Abnahme** – Keine rohen Tokens/Passwörter/unnötigen Gesundheitsdaten in Tests und Logs.

### SEC-1108 · Fehlerzustände

- **Ziel** – Sichere API-, Netzwerk- und DB-Fehlerbehandlung.
- **Abnahme** – Verständliche Fehler ohne interne Secrets oder dauerhaft blockierte UI.

### SEC-1109 · Datenschutz

- **Ziel** – Consent, Widerruf, Aufbewahrung und Löschung prüfen.
- **Abnahme** – Technische Umsetzung getestet. Organisatorische/rechtliche Restpunkte dokumentiert.

### SEC-1110 · Sicherheitsbericht

- **Ziel** – Ergebnisse und Restrisiken festhalten.
- **Abnahme** – Tatsächliche Prüfungen und nicht verifizierte Bereiche unterscheidbar.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [19_Bedienung](19_Bedienung.md) im selben Agentenlauf.
