# 07 · Gesundheitsdaten im Coach zweckgebunden halten

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/lib/coach-context-engine.ts`
- `src/lib/coach-context/`
- `src/lib/coach-context.ts`
- `src/lib/wearables/consent.ts`
- `src/app/api/coach/chat/route.ts`
- `src/lib/openai.ts`

## Arbeitsauftrag für Cursor

1. Verfolge den lokalen Kontext bis zu allen möglichen Modellaufrufen einschließlich Briefing, Verlauf, Zusammenfassungen und Wiederholungen. Prüfe jeden Abzweig, der Daten an einen externen Anbieter senden könnte. Verwende für Tests ausschließlich lokale Doubles ohne Netzwerk.
2. Trenne Anzeige, Verarbeitung durch den internen Coach und externe Weitergabe. Die allgemeine Coach-Freigabe ersetzt keine gesonderte Zustimmung zu Anbieter und Zweck. Halte den externen Datenweg ohne die ausdrücklichen Freigaben geschlossen. WEAR-524 bleibt bis zum belegten Entscheid offen. Das hindert die lokalen Negativtests nicht.
3. Gib intern nur notwendige Zusammenfassungen mit Zeitraum, Aktualität, Herkunft und Einheit frei. Keine Rohhistorie, Gerätekennungen oder Token. Bei fehlender Kategorie, anderer Session, Ablauf, Trennung oder Widerruf alte Kontexte aus dem Zugriff nehmen. Keine automatische Löschung gespeicherter Chats als Nebenwirkung.
4. Prüfe Coach-Antworten bei frischen, alten, fehlenden und widersprüchlichen Daten. Der Coach darf Unsicherheit nennen, keine Diagnose oder erfundene Trainingsempfehlung auf fehlende Messwerte stützen.

## Konkreter Nachweis

Nutze test-coach-context-v3.ts und test-wearable-consent.ts. Prüfe mit einem synthetischen Marker und lokalem Testadapter, dass kein nicht freigegebener Wert den Ausgang erreicht, auch nach Cache-Treffer und Retry. WEAR-527 nur mit vollständigen Belegen zu Umfang, Aktualität und Rechten abnehmen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-523 · Coach-Kontext

- **Ziel** – Minimale geeignete Health-Zusammenfassung.
- **Abnahme** – Datenherkunft/Zeitraum/Verfügbarkeit, nur intern und mit geeigneter Freigabe.

### WEAR-524 · Externe KI-Freigabe

- **Ziel** – Separate Opt-in und technisch durchgesetzter Widerruf.
- **Abnahme** – Ohne Freigabe kein Health-Payload an externe KI.
- **STOPP** – Anbieter, Zweck und Übermittlung ausdrücklich freigeben.

### WEAR-525 · Coach-Nutzung

- **Ziel** – Freigegebene Gesundheitsdaten in Trainings-/Ernährungs-/Recovery-Beratung verwenden.
- **Abnahme** – Personalisiert, keine erfundenen Werte oder Diagnosen.

### WEAR-526 · Coach-Aktualität

- **Ziel** – Veraltete Daten nicht als aktuell behandeln.
- **Abnahme** – Tests für aktuelle/alte/fehlende Werte und Widerruf.

### WEAR-527 · Phase-5-Abnahme

- **Ziel** – Konsistente Health-Anwendung.
- **Abnahme** – Daten, Herkunft, Zeiträume und Rechte in allen integrierten Ansichten getestet.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [08_Wearable_Abnahme](08_Wearable_Abnahme.md) im selben Agentenlauf.
