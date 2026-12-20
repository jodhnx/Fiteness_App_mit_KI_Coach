# 21 · Durchgängige Funktionsprüfung und lokaler Release-Plan

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `TASKS.md`
- `package.json`
- `scripts/`
- `prisma/migrations/`
- `prisma/schema.prisma`
- `docs/`
- `next.config.ts`

## Arbeitsauftrag für Cursor

1. Stelle eine Testmatrix für frisches und bestehendes synthetisches Konto zusammen. Prüfe die normalen Abläufe Registrierung und Onboarding nur soweit isoliert erlaubt. Teste Plan → Live-Training → Abschluss → Mahlzeit → Fortschritt → Coach → Wearables. Anschließend Reload und Kontowechsel. Bestätige jede Station aus gespeichertem Zustand, einschließlich sinnvoller Leerzustände.
2. Prüfe Testskripte einzeln auf Ziel, Secrets, E-Mail, Storage, Fremddienste und Schreiboperationen. Gruppiere lokale Unit-Tests, isolierte Integrationstests, Browser und manuelle Prüfungen. Kein ungeprüfter Glob über scripts/. Fehlende Tests bleiben Blocker. Behebe belegte Fehler, wiederhole den betroffenen Ablauf und die passende Regression.
3. Führe die vorgeschriebenen Checks am finalen lokalen Stand aus. Prüfe vorher Build-Hooks. Notiere Befehl, Zeit, Ergebnis, Warnungen und geprüften Stand. Beende keine fremde App, falls ein Build-Artefakt belegt ist. Nach funktionalen Änderungen die betroffenen Freigabebelege erneut erheben.
4. Erarbeite ausschließlich den Plan für eine spätere Produktionsmigration. Vergleiche die lokalen Migrationen, Reihenfolge, Datenverträglichkeit, nötige Vorprüfungen, Backup und Wiederherstellung, App-Kompatibilität, Abbruchkriterien und Verantwortliche. Unbekannten Produktionsstand nicht raten. Keine produktive Verbindung, keine Ausführung, kein Test-Deployment.

## Konkreter Nachweis

Trenne erfüllte Kriterien, offene Tests, Hardware und Freigaben. Der Prüfbericht muss von einem Dritten reproduzierbar sein. FINAL-1402 erfordert die geforderten realen Nachweise. Ein erfolgreicher lokaler Build deckt weder die Produktionsmigration noch die Abnahme ab.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### FINAL-1401 · Funktionstest

- **Ziel** – Alle Hauptbereiche gemeinsam prüfen.
- **Abnahme** – Definierte Kernfunktionen in sicherer Testumgebung getestet.

### FINAL-1402 · E2E-Ablauf

- **Ziel** – Registrierung → Onboarding → Training → Ernährung → Progress → Coach → Wearables.
- **Abnahme** – Realistischer Ablauf verifiziert.
- **MANUELL** – Erforderliche reale Geräte-/Browseraktionen bestätigen.

### FINAL-1403 · Vollständige Tests

- **Ziel** – Alle verpflichtenden Test-Suites.
- **Abnahme** – Grün. Nicht ausführbare Pflichtprüfung bleibt Blocker.

### FINAL-1404 · Finaler Build

- **Ziel** – Produktionsfähigkeit prüfen.
- **Abnahme** – Build/Typecheck und Pflichtprüfungen erfolgreich, keine produktiven Schreib-Hooks.

### FINAL-1405 · Produktionsmigrationsplan

- **Ziel** – Ausstehende Migrationen, Backup, Rückfallplan, Reihenfolge und Abwärtskompatibilität mit aktuell laufender App prüfen.
- **Abnahme** – Überprüfter Plan ohne produktive Änderung.
- **STOPP** – Separate Freigabe zur Ausführung.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [22_Freigaben](22_Freigaben.md) im selben Agentenlauf.
