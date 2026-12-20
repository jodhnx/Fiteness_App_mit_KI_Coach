# 16 · Chatverlauf, Kontext und Fehlerfälle absichern

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/app/api/coach/chat/route.ts`
- `src/app/api/coach/chats/`
- `src/lib/coach-chat-store.ts`
- `src/lib/coach-chat-cache.ts`
- `src/lib/coach-chats.ts`
- `src/lib/coach-context-engine.ts`
- `src/lib/coach-engine/`
- `src/components/coach/`

## Arbeitsauftrag für Cursor

1. Bestimme, welcher Codepfad Chatnachrichten, Verlauf, Systemkontext und Modellwahl tatsächlich steuert. Trenne vorhandene Funktionen, ungenutzten Code und Lücken. Prüfe Streaming und Retry anhand der realen Schnittstelle.
2. Teste zwei Chats mit unterschiedlichen Titeln und mehreren Nachrichten. Neuer Chat startet leer. Prüfe Suche, Umbenennung, Abbruch, Löschung und Reload. Verlasse einen Thread während einer verzögerten Antwort. Die Antwort muss ihrem ursprünglichen Chat zugeordnet bleiben. Kein doppeltes Speichern nach Retry.
3. Im geprüften Store gibt es allgemeine Browser-Schlüssel für Liste und aktiven Chat. Prüfe ihre tatsächliche Verwendung, Bereinigung und Berechtigungsprüfung bei A → B im selben Browser. Simuliere einen späten Request aus A. Korrigiere im Fachmodul, wenn nötig. Keine Änderung an Login, Logout oder Sessions.
4. Prüfe in lokalen Tests je ein Profil mit unterschiedlichem Ziel und unterschiedlichem Datenstand. Keine erfundenen Präferenzen, Diagnosen, Messwerte oder alten Trainings als aktuelle Einheit. Berücksichtige die Regeln aus Paket 07 auch für Verlauf und Zusammenfassungen. Teste einen Cache-Treffer nach Widerruf.
5. Simuliere fehlenden Key, Netzwerkfehler, leere Antwort, Abbruch und fehlgeschlagene Wiederholung. Der Eingabebereich wird wieder bedienbar. Der lokale Regelpfad muss als solcher erkennbar sein. Keine tatsächlichen Providerkosten auslösen.

## Konkreter Nachweis

Nutze test-coach-chats.ts, test-coach-context-v3.ts und test-coach-engine.ts. Vergleiche gespeicherte Nachrichtenanzahl mit dem UI. Prüfe erneute Anmeldung, wo isoliert möglich. Dokumentiere getrennt getestete lokale und ausstehende externe Funktionen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### COACH-901 · Coach-Inventar

- **Ziel** – Chat, Provider, Kontext und Fallback prüfen.
- **Abnahme** – Tatsächliche Funktionen und Lücken dokumentiert.

### COACH-902 · Chatverlauf

- **Ziel** – Eigene Unterhaltungen persistent.
- **Abnahme** – Reload/erneute Anmeldung erhalten Verlauf ohne fremde Daten.

### COACH-903 · Neue Chats

- **Ziel** – Neuen leeren Chat starten.
- **Abnahme** – Neue ID, keine alten Nachrichten im neuen Chat.

### COACH-904 · Verwaltung

- **Ziel** – Suche, Umbenennung und bestätigte Löschung.
- **Abnahme** – Nur eigene Unterhaltungen, korrekte UI-Aktualisierung.

### COACH-905 · Kontext

- **Ziel** – Relevante Ziele, Ernährung, Training, Fortschritt, freigegebene Health-Daten zentral aufbereiten.
- **Abnahme** – Begrenzte und autorisierte Daten, korrekte Einheiten.

### COACH-906 · Lokaler Fallback

- **Ziel** – Unterstützte Fragen ohne verpflichtenden API-Key beantworten.
- **Abnahme** – Nachvollziehbare Fitnessinformationen, Grenzen transparent. Keine Behauptung eines lokalen LLM ohne tatsächlich vorhandenes Modell.

### COACH-907 · Streaming/Retry

- **Ziel** – Fehler und Abbrüche sauber behandeln.
- **Abnahme** – Keine doppelten Nachrichten oder dauerhaft blockierten Ladezustände.

### COACH-908 · Personalisierung

- **Ziel** – Ziele und vorhandene Messwerte sinnvoll nutzen.
- **Abnahme** – Testfälle für verschiedene Ziele, fehlende/alte Daten, keine erfundenen Nutzerinformationen.

### COACH-909 · Coach-Abnahme

- **Ziel** – Chat, Fallback, Personalisierung und Datenschutz prüfen.
- **Abnahme** – Kernfunktionen nachgewiesen. Provider- und Kostenlimits dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [17_Performance](17_Performance.md) im selben Agentenlauf.
