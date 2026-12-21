# KI-Unterstützung (Diplomarbeit)

Stand 21.12.2026. Keine erfundene Urheberschaft. Keine pauschale Dateikennzeichnung.

## Arbeitsweise

NEXFORM wurde in Cursor mit Agent-Unterstützung gegen `NEXFORM_FINAL.md`, `AGENTS.md`, `TASKS.md` und `PROJECT_CONTEXT.md` weitergebaut. Der Mensch hat Auftrag, Freigaben und Stopp-Regeln vorgegeben. Der Agent hat TypeScript, Tests, SQL-Migrationen und Dokumentation geschrieben und lokal gegen die Testdatenbank geprüft. Es gab kein separates lokales LLM in der App.

Modellangaben folgen der tatsächlich genutzten Cursor-Session (Grok Build / Cursor Grok 4.6), nicht einem Benchmark.

## Diese Abnahmesitzung (Phase 10 Rest + Phase 11)

| Bereich | Datei / Stelle | Rolle |
| --- | --- | --- |
| Test | `scripts/test-account-date-cache.ts` | vollständig agentgeschrieben |
| Serverstart | `scripts/start-local-prod-measure.mjs` | Agent: Static/Public-Kopie für Standalone |
| CSS | `src/app/globals.css` Zeile `@custom-variant dark` | Agent, eine Variante, Rest der Datei Bestand |
| Doku | `docs/performance/PHASE10_MEASUREMENT.md`, `docs/acceptance/PHASE11_ACCEPTANCE.md`, `docs/release/PRODUCTION_MIGRATION_PLAN.md`, diese Datei | agentgeschrieben nach gemessenen Läufen |

In dieser Sitzung wurden keine neuen React-Komponenten angelegt. Deshalb keine Datei-weiten `KI-generiert`-Kommentare in `.tsx`.

## Vorherige Phasen (21.12.2026), soweit im Repository

Agent-erzeugte oder stark überarbeitete React-Abschnitte — jeweils der betroffene Block, nicht die ganze historische Datei:

| Datei | Abschnitt | Herkunft |
| --- | --- | --- |
| `src/components/health/device-setup-wizard.tsx` | Assistent Health Auto Export / Anbieterwahl | Agent, Phase 6 |
| `src/components/home/home-bottom-cards.tsx` | untere Home-Karten, Nachladen | Agent, Phase 7 |
| `src/components/settings/settings-profile-edit-sheet.tsx` | Zielvorschau, manuell behalten / neu berechnen | Agent, Phase 9 |
| Live-Training / Fullscreen-Portal | Portal nach `document.body` | Agent, Phase 3/4-Nacharbeit |
| Coach-UI | unveränderte Chat-Schale; neue Engine unter `src/lib/coach-engine/` | Engine Agent, Phase 8; Chat-Rahmen Bestand |

Menschlich vorgegeben blieben: Auth-Flow, Produktivverbot, Katalogquelle `NEXFORM_DATABASE_EXPORT.zip`, Wearable-Weg Uhr → Zepp/Health → Health Auto Export → HTTPS.

## Was die KI nicht ist

Die In-App-Coach-Antworten sind kein generatives Modell. Sie kommen aus `src/lib/coach-engine/`. Das hier beschriebene KI-Schreiben betrifft die Entwicklung, nicht den Runtime-Coach.
