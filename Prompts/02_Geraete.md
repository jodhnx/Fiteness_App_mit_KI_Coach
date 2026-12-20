# 02 · Geräteverwaltung im angemeldeten Zustand prüfen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/(app)/geraete/page.tsx`
- `src/components/health/health-auto-export-panel.tsx`
- `src/lib/wearables/connection-service.ts`
- `src/app/api/wearables/connections/[id]/data/route.ts`

## Arbeitsauftrag für Cursor

1. Nutze eine separate lokale Instanz auf freiem Loopback-Port mit geprüfter Testkonfiguration und sauberem Browserprofil. Verhindere Konflikte um .next mit laufenden Instanzen. Ein vorhandener Entwicklungsserver kann Produktion lesen. Bestehende Anmeldung mit synthetischem Konto nutzen. Weder Session noch Auth-Implementierung manipulieren.
2. Prüfe 320×568, 390×844, 768×1024 und 1440×900 in Hell und Dunkel. Kontrolliere Tab-Reihenfolge, Zoom, Dialoghöhe mit Tastatur, lange Namen, lange Testzeichenfolge, Status und alle Aktionsflächen. Vergleiche scrollWidth mit clientWidth und prüfe visuell das Umbruchverhalten. Keine Screenshots mit Tokens.
3. Erstelle eine Testverbindung, prüfe PENDING, selektive Einwilligung, einmalige Tokenanzeige, Rotation, erfolgreichen synthetischen Import, Status neu laden, veraltete Synchronisierung, Widerruf und Trennung. Prüfe serverseitig, dass Trennen Zeilen erhält und die bisherige Berechtigung erlischt. „Status neu laden“ löst keinen Export aus.
4. Gehe die Löschaktion separat durch. Bestätigung LÖSCHEN, Abbrechen, Fehlermeldung, erfolgreicher Abschluss, erneutes Laden. Erkläre vor der Bestätigung, dass ein aktiver Export frühere Zeiträume wieder einspielen kann. Bei Bedarf vorher trennen. Keine Änderung der Account-Löschung.

## Konkreter Nachweis

Nutze test-wearable-connections.ts und test-wearable-delete.ts. Pro geprüfter Größe Ergebnis angeben. Ohne angemeldeten Browserlauf bleiben die entsprechenden Punkte offen. Bei Blockade mit Paket 03 fortfahren.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-414 · Responsive UI

- **Ziel** – Geräteverwaltung auf Mobile/Desktop/Light/Dark prüfen.
- **Abnahme** – Dialoge, lange Tokens, Status und Aktionen bedienbar.

### WEAR-415 · Phase-4-Abnahme

- **Ziel** – Vollständige Geräteverwaltung testen.
- **Abnahme** – Setup, Consent, Token, Status, Rotation, Disconnect und genehmigte Löschfunktionen nachweisbar.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [03_Messwerte](03_Messwerte.md) im selben Agentenlauf.
