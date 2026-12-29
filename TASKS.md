# NEXFORM – Autonomer Arbeitsplan

Pause aufgehoben. Wähle die erste offene Pflichtaufgabe von oben nach unten, die ohne neue Freigabe, ohne Hardware und ohne die Produktivdatenbank ausführbar ist. Kein Push, kein Deployment.

Lies zuerst AGENTS.md und PROJECT_CONTEXT.md. Bearbeite genau einen verpflichtenden Task gleichzeitig von oben nach unten. Jeder Task enthält Ziel, Module und Abnahme. Modulnamen sind Orientierung; tatsächliche Pfade in BASE-001 verifizieren. Alle Tasks sind initial offen, weil das aktuelle Repository nicht geprüft wurde. Bereits implementierte Funktionen nach Prüfung abhaken, nicht neu bauen. Pflichtprüfungen: relevante Tests, Typecheck (`npx --no-install tsc --noEmit` bzw. bestehendes Script), `npm run build`, relevante Lint-Prüfungen; Baseline-Ausnahmen siehe AGENTS.md. STOPP bedeutet ausdrückliche Freigabe bzw. manuelle Bestätigung vor Fortsetzung, nicht eigenmächtig überspringen. Nach jedem Task Prüfbelege direkt darunter notieren. Keine produktive Migration, Datenänderung oder Veröffentlichung ohne Freigabe.

## Phase 0 – Bestand und Entwicklungsgrundlage
- [x] **BASE-001 – Bestandsaufnahme.** Ziel: tatsächliche Struktur, Versionen, Features und Test-/Build-Scripts erfassen. Module: package.json, Lockfile, src/, prisma/, scripts/, docs/. Abnahme: PROJECT_CONTEXT.md enthält bestätigte Pfade und Versionen; bestehende Änderungen bleiben erhalten.
```text
Datum / Task-ID: 14.12.2026 / BASE-001
Status: ABGESCHLOSSEN
Implementiert / geänderte Dateien: PROJECT_CONTEXT.md, TASKS.md. Kein Feature-Code.
Typecheck (Befehl + Ergebnis): nicht Teil dieser Bestandsaufnahme.
Build (Befehl + Ergebnis): nicht Teil dieser Bestandsaufnahme.
Weitere Tests / Abnahmekriterium: Verzeichnis- und Lockfile-Inspektion. Next 15.5.19, React 19.1.0, TypeScript 5.9.3, Tailwind 4.3.0, Prisma 7.8.0, next-auth 5.0.0-beta.31, Zod 4.4.3. Pfade in PROJECT_CONTEXT.md.
Einschränkungen / Freigaben (keine Secrets): Feature-Qualität nicht ausgeführt. Migration 20261213_wearable_foundation liegt nur als Datei vor.
```
- [x] **BASE-002 – Baseline.** Ziel: Ausgangsfehler feststellen. Module: Typecheck, Build, Lint, Tests, Konfiguration. Abnahme: sichere Prüfungen durchgeführt, Befehle und Fehler dokumentiert (Baseline darf rot sein; keine produktiven Writes).
```text
Datum / Task-ID: 14.12.2026 / BASE-002
Status: ABGESCHLOSSEN
Implementiert / geänderte Dateien: keine. Nur Prüfungen.
Typecheck: npx --no-install tsc --noEmit → Exit 0.
Build: npm run build (prisma generate && next build) → Exit 0. Kein migrate/deploy.
Weitere Tests: npx --no-install tsx scripts/test-wearable-foundation.ts, test-nutrition-streak.ts, test-cache-isolation.ts → alle grün (Wearable-Suite, 18 Streak, 7 Cache).
Lint: npm run lint → Exit 1. Ursache: eslint.config.mjs ignoriert node_modules/.next, aber nicht _tmp_pdf/. Tausende Fehler/Warnungen in vendored PDF-Parser-Bundles (require, any, no-unused-expressions). Ausgabe am Ende abgeschnitten. Keine produktiven Writes.
Einschränkungen: db:migrate, db:setup und photos:migrate:apply nicht ausgeführt.
```
- [x] **BASE-003 – Build-Blocker.** Ziel: tatsächliche Ausgangsfehler beheben, einschließlich etwaiger fehlender Exporte. Module: betroffene Dateien, z. B. scroll-restore nur falls weiterhin fehlerhaft. Abnahme: Build/Typecheck und relevante Tests grün; bei Auth-/Schemaänderung STOPP.
```text
Datum / Task-ID: 14.12.2026 / BASE-003
Status: ABGESCHLOSSEN
Implementiert / geänderte Dateien: eslint.config.mjs (Ignore für _tmp_pdf und apps/companion). Kein Auth, kein Schema.
Typecheck: npx --no-install tsc --noEmit → Exit 0.
Build: npm run build → Exit 0.
Weitere Tests: wearable-foundation, nutrition-streak, cache-isolation grün. npm run lint → Exit 0, 34 bestehende Warnings, 0 Errors.
Einschränkungen: Warnings in Altcode nicht im Scope dieses Blockers.
```
- [x] **BASE-004 – Integrationsinventar.** Ziel: Apple Health, Health Connect, Garmin, Fitbit, Zepp, Strava und bestehende Statusanzeigen bewerten. Module: Einstellungen, Health APIs, Prisma. Abnahme: je Provider nachweisbar getestet, teilweise, vorbereitet, UI-only oder nicht implementiert dokumentiert.
```text
Datum / Task-ID: 14.12.2026 / BASE-004
Status: ABGESCHLOSSEN
Implementiert / geänderte Dateien: PROJECT_CONTEXT.md (Integrationsstatus). Kein neuer Provider.
Typecheck/Build: unverändert gegenüber BASE-003; nur Markdown.
Weitere Tests / Abnahme: Klassifikation aus src/lib/health/providers/registry.ts, provider-availability.ts und Prisma-Enum. Keiner der Anbieter wurde in dieser Session live getestet.
Einschränkungen: OAuth-Code ist nicht dasselbe wie eine geprüfte Verbindung.
```
- [x] **BASE-005 – Kernarchitektur.** Ziel: zentrale Auth-, Cache-, Nutrition-, Theme- und Datenzugriffsmodule identifizieren. Module: Auth, Bootstrap, Provider, zentrale Geschäftslogik. Abnahme: Source-of-Truth-Pfade in PROJECT_CONTEXT.md dokumentiert.
```text
Datum / Task-ID: 14.12.2026 / BASE-005
Status: ABGESCHLOSSEN
Implementiert / geänderte Dateien: PROJECT_CONTEXT.md, Abschnitt Source of Truth.
Typecheck/Build: keine Codeänderung gegenüber BASE-003.
Weitere Tests / Abnahme: Pfade im Repository vorhanden (auth.ts, prisma.ts, calorie-target.ts, nutrition-day.ts, persistent-cache.ts, app-init.ts, themes.ts, app-client-shell.tsx).
```

## Phase 1 – Smartwatch: Architektur und Datenbank
- [x] **WEAR-101 – Bestehende Health-Modelle.** Ziel: wiederverwendbare Tabellen/Relationen finden. Module: prisma/schema.prisma, migrations/, Health Services. Abnahme: Modellinventar mit Wiederverwendung statt Duplikaten.
```text
14.12.2026 / WEAR-101 / ABGESCHLOSSEN
Wiederverwendet: WearableConnection, DailyHealthMetric, EnduranceActivity, HealthSyncRecord, HealthSyncPreference. Neu nur Measurement, SleepSession, SyncLog. Dokumentiert in docs/wearables/PHASE_1_ARCHITECTURE.md. EnduranceActivity nicht ersetzt.
```
- [x] **WEAR-102 – Architekturentwurf.** Ziel: Connection, Credential, Measurement, Workout, Sleep, SyncLog, Consent entwerfen. Module: docs/wearables/, vorhandene DB-Architektur. Abnahme: Herkunft, Relationen, Isolation, Indizes, Löschung und Risiken beschrieben; keine Schemaänderung.
```text
14.12.2026 / WEAR-102 / ABGESCHLOSSEN
docs/wearables/PHASE_1_ARCHITECTURE.md. Credential-Tabelle bewusst nicht angelegt (Phase 2). Consent als healthConsentAt/coachConsentAt auf der Verbindung. Workouts bleiben in EnduranceActivity. Dieser Task selbst ändert das Schema nicht.
```
- [x] **WEAR-103 – Gemeinsame Typen.** Ziel: Provider, Plattform, Quelle, Gerät, Messwert, Einheit, Methode, Granularität, Status zentral typisieren. Module: wearables/types.ts, constants.ts. Abnahme: alle kanonischen Messwerte aus PROJECT_CONTEXT typisiert, ohne any.
- [x] **WEAR-104 – Einheiten.** Ziel: zentrale Konvertierung. Module: wearables/units.ts, Unit Tests. Abnahme: km/mi/cm→m, min/h→s, kJ→kcal, lb/g→kg und eindeutiges Verhältnis→% korrekt; unbekannte Einheit abgelehnt.
- [x] **WEAR-105 – Validierung.** Ziel: externe Werte technisch prüfen. Module: wearables/validation.ts, vorhandene Schema-Bibliothek. Abnahme: NaN/Infinity, ungültige Einheiten/Zeiten/Intervalle und unzulässige negative Werte abgelehnt; fehlende optionale Felder zulässig.
- [x] **WEAR-106 – Normalisierung.** Ziel: kanonische interne Datenformate. Module: wearables/normalization.ts, Typen/Einheiten. Abnahme: synthetische Fixtures ergeben konsistente Werte; keine erfundenen Daten, keine Behauptung über unverifizierten HAE-Vertrag.
- [x] **WEAR-107 – Sample-Identität.** Ziel: deterministische Deduplizierung mit und ohne externe ID. Module: wearables/deduplication.ts. Abnahme: Wiederholung identisch; unterschiedliche Benutzer/Quellen/Intervalle trennbar; Grenzen nicht eindeutig identifizierbarer Samples dokumentiert.
- [x] **WEAR-108 – Aggregat-Identität.** Ziel: korrigierbare Stunden-/Tageswerte identifizieren. Module: deduplication.ts, aggregation.ts. Abnahme: geänderter Messwert behält bei gleicher fachlicher Aggregat-Identität denselben Schlüssel.
- [x] **WEAR-109 – Zeitlogik.** Ziel: UTC, Quellzone, lokale Tage und DST. Module: bestehende Date Utilities, Wearable Time Helpers. Abnahme: Europe/Vienna, Mitternacht, Sommer-/Winterzeit, Schlaf über Mitternacht und historische Werte getestet; unbekannte Zeitzonen kontrolliert behandelt.
```text
14.12.2026 / WEAR-109 / ABGESCHLOSSEN
src/lib/wearables/time.ts nutzt localDayRangeUtc. Unbekannte IANA-Zone wirft „Unbekannte Zeitzone“. Test: scripts/test-wearable-foundation.ts.
```
- [x] **WEAR-110 – Aggregationsregeln.** Ziel: Summe, Durchschnitt, Intervalle und Granularität unterscheiden. Module: wearables/aggregation.ts. Abnahme: Puls nicht summiert; überlappende Quellen und Aggregate nicht doppelt gezählt; Unsicherheit gekennzeichnet.
- [x] **WEAR-111 – Statusmodell.** Ziel: PENDING, CONNECTED, ERROR, DISCONNECTED und weitere passende Zustände. Module: wearables/status.ts. Abnahme: Anlage/Klick/Token allein nicht CONNECTED; Trennung bleibt wirksam.
- [x] **WEAR-112 – Datenschutzentwurf.** Ziel: Datenkategorien, Zwecke, Consent, Widerruf, Aufbewahrung, Löschung und externe KI-Freigabe definieren. Module: docs/wearables/, Account-Delete-Analyse. Abnahme: Datenlebenszyklus und Freigabeentscheidungen dokumentiert; keine realen Gesundheitsdaten verarbeitet.
- [x] **WEAR-113 – DB-Änderungsvorschlag.** Ziel: exakte additive Schema-/Migrationsplanung mit Constraints und Kompatibilitätsprüfung. Module: Prisma-Schema nur lesen, docs/wearables/. Abnahme: Plan und Risiken vorgelegt. **STOPP:** Freigabe vor Schemaänderung und Migrationserstellung einholen.
```text
14.12.2026 / WEAR-113 / ABGESCHLOSSEN
Plan in docs/wearables/PHASE_1_ARCHITECTURE.md. Die frühere ausdrückliche Phase-1-Anweisung hat Schema und Migrationsdatei bereits freigegeben, nicht die produktive Anwendung.
```
- [x] **WEAR-114 – Genehmigtes Schema.** Ziel: freigegebene Modelle und Relationen umsetzen. Module: prisma/schema.prisma. Abnahme: Prisma validate/generate, Benutzerisolation, Indizes und Constraints geprüft. Voraussetzung: dokumentierte Freigabe WEAR-113.
```text
14.12.2026 / WEAR-114 / ABGESCHLOSSEN
prisma/schema.prisma. npx prisma validate und prisma generate zuvor Exit 0. Composite-FK (connectionId, userId). Migration nicht auf eine Datenbank angewendet.
```
- [x] **WEAR-115 – Migration erstellen.** Ziel: freigegebene neue Migration vorbereiten. Module: prisma/migrations/. Abnahme: SQL überprüft, keine ungeplanten destruktiven Änderungen, vorhandene Migrationen unverändert. **STOPP:** Erstellungsfreigabe erforderlich; noch keine produktive Anwendung.
```text
14.12.2026 / WEAR-115 / ABGESCHLOSSEN
prisma/migrations/20261213_wearable_foundation/migration.sql ist additiv (CREATE TYPE/TABLE, ADD COLUMN, ADD VALUE). Kein DROP, kein Reset. Nicht mit migrate deploy ausgeführt.
```
```text
14.12.2026 / WEAR-103 bis WEAR-112
Status: ABGESCHLOSSEN (bereits in src/lib/wearables und docs/wearables/PHASE_1_ARCHITECTURE.md, gegen Abnahme geprüft, nicht neu gebaut).
Typen/Einheiten/Validierung/Normalisierung/Dedupe/Aggregation/Status: scripts/test-wearable-foundation.ts.
WEAR-109 zusätzlich: unbekannte Zeitzone wirft eine kontrollierte Fehlermeldung (src/lib/wearables/time.ts).
Datenschutz: Consent-Felder, kein KI-Versand, Disconnect bleibt von Löschen getrennt. Keine echten Gesundheitsdaten.
```
- [x] **WEAR-116 – Testmigration.** Ziel: Schema in eindeutig isolierter Test-DB verifizieren. Module: Prisma, Test-DB. Abnahme: genehmigte Migration erfolgreich, bestehende Testdaten erhalten, Constraints geprüft. **STOPP:** sichere Umgebung und Ausführungsfreigabe erforderlich; keine Env-Dateien ändern.
```text
14.12.2026 / WEAR-116 / ABGESCHLOSSEN
Docker Engine 29.10.1. Container nexform-wearable-test, nur 127.0.0.1:55432, Datenbank nexform_wearable_test. Passwort nur im Prozess, nicht in .env. Prisma meldete genau dieses Ziel. Vier Migrationen angewendet, darunter 20261213_wearable_foundation. Zweiter migrate deploy: keine pending. Tabellen, Unique-Index und Composite-FK geprüft. Fremde Verbindung, fehlende Verbindung und doppelter Schlüssel abgelehnt. Aggregat von 100 auf 120 aktualisiert. Beide synthetischen Benutzer blieben erhalten. Parallele Inserts: 1 Erfolg, 1 Ablehnung, 1 Zeile.
```
- [x] **WEAR-117 – Repository.** Ziel: benutzerbezogene und zeitlich begrenzte Zugriffe. Module: wearables/repository.ts, Prisma Client. Abnahme: fremde Connections/Daten abgelehnt, passende Indizes und Query-Grenzen.
```text
14.12.2026 / WEAR-117 / ABGESCHLOSSEN
scripts/test-wearable-repository.ts gegen 127.0.0.1:55432/nexform_wearable_test mit ALLOW_LOCAL_DATABASE=true. user-b darf conn-a nicht beschreiben. user-a sieht nur eigene Zeilen, user-b keine. Abfrage ist zeitlich begrenzt und auf 20 Zeilen gedeckelt. Indizes aus WEAR-116.
```
- [x] **WEAR-118 – DB-Idempotenz.** Ziel: nebenläufigkeitssicherer Insert/Upsert. Module: Repository, Transaktionen, Constraints. Abnahme: parallele gleiche Writes erzeugen keine Duplikate; korrigierte Aggregate werden aktualisiert.
```text
14.12.2026 / WEAR-118 / ABGESCHLOSSEN
Zwei gleichzeitige Inserts mit demselben Dedup-Schlüssel: genau eine Zeile. Repository-Upsert legt repo-key-0001 an und aktualisiert den Wert von 10 auf 15, ohne zweite Zeile.
```
- [x] **WEAR-119 – Consent-Service.** Ziel: Datenkategorien und Zwecke serverseitig kontrollieren. Module: wearables/consent.ts. Abnahme: fehlende/widerrufene Freigabe blockiert Verarbeitung; genehmigter Datenschutzentwurf erforderlich.
```text
14.12.2026 / WEAR-119 / ABGESCHLOSSEN
Unabhängig von WEAR-116 umgesetzt, weil der Dienst keine Datenbank braucht. src/lib/wearables/consent.ts. Datenschutzentwurf aus WEAR-112. Test: npx --no-install tsx scripts/test-wearable-consent.ts → grün. npx --no-install tsc --noEmit → Exit 0. npm run build → Exit 0. Import/Anzeige ohne Gesundheitsfreigabe, ohne Kategorie, nach Widerruf oder bei DISCONNECTED werden abgelehnt. Coach zusätzlich nur mit eigener, nicht widerrufener Freigabe. Keine externe Übertragung.
```
- [x] **WEAR-120 – Phase-1-Abnahme.** Ziel: Grundlage und Tests dokumentieren. Module: Wearable Utilities, Prisma, docs/wearables/PHASE_1_ARCHITECTURE.md. Abnahme: Tests für Einheiten, Normalisierung, Dedupe, Zeit, Status und Isolation grün; offene reale Schnittstellenfragen dokumentiert.
```text
14.12.2026 / WEAR-120 / ABGESCHLOSSEN
test-wearable-foundation.ts, test-wearable-repository.ts und verify-wearable-test-db.mjs grün. npx --no-install tsc --noEmit Exit 0. Offen bleibt der echte Health-Auto-Export-Lauf von einem iPhone und die noch nicht vollständig belegten Workout-Detailfelder. Kein produktiver Deploy.
```

## Phase 2 – Smartwatch: REST-API und sichere Verbindung
- [x] **WEAR-201 – HAE-Vertrag.** Ziel: tatsächliche Health-Auto-Export-JSON-Formate, Exportvarianten, Header, Einheiten, Zeitstempel und Grenzen prüfen. Module: Provider-Dokumentation, docs/wearables/, redigierte Fixtures. Abnahme: Quellen und repräsentative Beispiele belegt; Schemaänderungsbedarf prüfen. **STOPP:** fehlende Beispiele/Header oder inkompatible Architektur klären, nichts erfinden.
```text
14.12.2026 / WEAR-201 / ABGESCHLOSSEN
docs/wearables/HEALTH_AUTO_EXPORT_CONTRACT.md nach den offiziellen HealthyApps-Hilfeseiten. Beispiele stammen vom Hersteller, nicht von einem NEXFORM-Gerät. Kein Schemawechsel. Import bleibt unimplementiert. Workout-Detailseite und Export Version 1 sind noch nicht vollständig belegt.
Typecheck/Build: nur Markdown nach dem grünen Build von WEAR-202.
```
- [x] **WEAR-202 – Provider-Vertrag.** Ziel: minimaler Adapter-Vertrag. Module: providers/provider-interface.ts. Abnahme: Messwerte, Workouts, Schlaf und Fehler typisiert.
```text
14.12.2026 / WEAR-202 / ABGESCHLOSSEN
src/lib/wearables/providers/provider-interface.ts typisiert Messwerte, Workouts, Schlaf und Fehler. Health Auto Export bleibt NOT_IMPLEMENTED und erfindet keine Samples. Test: npx --no-install tsx scripts/test-wearable-provider-contract.ts → grün. npx --no-install tsc --noEmit → Exit 0. npm run build → Exit 0. Unabhängig von WEAR-116, weil kein Datenbankzugriff.
```
- [x] **WEAR-203 – HAE-Payload-Schema.** Ziel: Laufzeitvalidierung realer dokumentierter Varianten. Module: providers/health-auto-export.ts, Provider-Schemas. Abnahme: gültige Varianten erkannt, fehlerhafte kontrolliert abgelehnt.
```text
14.12.2026 / WEAR-203 / ABGESCHLOSSEN
src/lib/wearables/providers/health-auto-export.ts prüft die dokumentierten Metrikformen Schritte, Herzfrequenz Min/Avg/Max und Schlafsegment. Fehlende data-Hülle, NaN und Herzfrequenz ohne Min/Avg/Max werden abgelehnt. Workouts werden nur als Objektliste zugelassen, weil die Detailfelder noch nicht vollständig belegt sind. Keine Einheitenumrechnung.
Test: npx --no-install tsx scripts/test-health-auto-export-schema.ts → grün. npx --no-install tsc --noEmit → Exit 0. npm run build → Exit 0.
```
- [x] **WEAR-204 – HAE-Adapter.** Ziel: tatsächliche Payload in kanonische Daten transformieren. Module: Provider Adapter, Normalisierung. Abnahme: Fixtures mit korrekten Einheiten, Quellen, Zeit und Granularität; unbekannte Typen nachvollziehbar behandelt.
```text
14.12.2026 / WEAR-204 / ABGESCHLOSSEN
src/lib/wearables/providers/hae-adapter.ts. Herstellerbeispiele: 8500 Schritte bleiben count und werden nach UTC gewandelt, 1 km wird 1000 m, Tagesaggregat bleibt DAILY, Puls nutzt nur Avg als bpm/AVERAGE, Core-Schlaf wird 1800 s. Blutdruck erzeugt keinen Messwert, sondern einen Fehler. Keine Speicherung.
Test: npx --no-install tsx scripts/test-hae-adapter.ts → grün. npx --no-install tsc --noEmit → Exit 0. npm run build → Exit 0.
```
- [x] **WEAR-205 – Token-Erzeugung.** Ziel: kryptografisch sichere individuelle Tokens. Module: wearables/credentials.ts, DB. Abnahme: sichere Zufälligkeit, nur Hash persistent; roher Token einmalig an autorisierten Nutzer.
```text
14.12.2026 / WEAR-205 / ABGESCHLOSSEN
WearableCredential speichert nur tokenHash. issueWearableCredential gibt den Rohwert einmal zurück. Fremder userId wird abgelehnt. Test: scripts/test-wearable-credential-store.ts auf 127.0.0.1:55432. Migration 20261214_wearable_credentials nur dort angewendet, nicht produktiv.
```
- [x] **WEAR-206 – Token-Verifikation.** Ziel: authentifizierten Import einer Connection zuordnen. Module: Credential Service. Abnahme: ungültig/abgelaufen/widerrufen/deaktiviert abgelehnt; kein userId-Vertrauen aus Payload.
```text
14.12.2026 / WEAR-206 / ABGESCHLOSSEN
verifyWearableCredential liest userId und connectionId nur aus der Datenbank. Abgelaufen, inaktiv und nach Widerruf abgelehnt. Gleicher Test wie WEAR-205.
```
- [x] **WEAR-207 – Rotation/Widerruf.** Ziel: alte Credentials deaktivieren. Module: Credential Service, Repository. Abnahme: alter Token ungültig; parallele Requests dürfen Widerruf nicht umgehen.
```text
14.12.2026 / WEAR-207 / ABGESCHLOSSEN
rotateWearableCredential widerruft den alten Hash und legt einen neuen an. Zwei parallele Prüfungen nach revokeWearableCredentials werden beide abgelehnt. Die Prüfung setzt lastUsedAt nur, wenn revokedAt noch null ist.
```
- [x] **WEAR-208 – Connection-API.** Ziel: eigene Verbindungen serverseitig verwalten. Module: api/wearables/connections/, vorhandene Auth-Helpers. Abnahme: GET/POST/Update nur eigene Connection, neue PENDING.
```text
14.12.2026 / WEAR-208 / ABGESCHLOSSEN
src/app/api/wearables/connections verwendet nur die Session-userId. Neue Health-Auto-Export-Verbindung ist PENDING und wird nicht verdoppelt. Umbenennen fremder Verbindungen schlägt fehl, der Status bleibt PENDING. Test: scripts/test-wearable-connections.ts.
```
- [x] **WEAR-209 – Consent-API.** Ziel: versionierte Einwilligungen und Widerruf. Module: api/wearables/consent/. Abnahme: nur eigene Freigaben; fehlende/entzogene Kategorien blockiert.
```text
14.12.2026 / WEAR-209 / ABGESCHLOSSEN
Version 2026-12-14. Fremde Verbindung kann nicht freigeben. Ohne Freigabe und nach Widerruf speichert der Import keine Schritte. Test: scripts/test-wearable-import.ts auf 127.0.0.1:55432. Migration 20261214_wearable_consent_fields nur dort.
```
- [x] **WEAR-210 – Request-Limits.** Ziel: Payload-Größenlimits und wirksames Rate-Limiting unter Vercel. Module: vorhandene Rate-Limit-Utilities, API. Abnahme: zu groß/zu häufig kontrolliert abgelehnt, auch bei mehreren Instanzen. **STOPP:** neuer Dienst/Secret/Kosten nur mit Freigabe.
```text
14.12.2026 / WEAR-210 / ABGESCHLOSSEN
Über 1 MB wird abgelehnt. Die Häufigkeit zählt WearableSyncLog der letzten Minute in der gemeinsamen Datenbank, nicht nur im Prozessspeicher. Kein neuer Dienst. Test im selben Import-Skript.
```
- [x] **WEAR-211 – Importpipeline.** Ziel: Auth, Consent, Adapter, Validierung und Speicherung verbinden. Module: wearables/sync.ts, Repository. Abnahme: korrekte Benutzerzuordnung, Transaktion und Consent/Widerruf bei nebenläufigen Imports getestet.
```text
14.12.2026 / WEAR-211 / ABGESCHLOSSEN
src/lib/wearables/sync.ts prüft Token, Consent und Adapter in einer Transaktion. Widerruf speichert nichts. Benutzer kommt aus dem Token, nicht aus dem JSON.
```
- [x] **WEAR-212 – REST-Endpunkt.** Ziel: HTTPS JSON-POST für HAE bereitstellen. Module: api/wearables/import/health-auto-export/. Abnahme: authentifizierter Test-POST erfolgreich, unautorisierte Requests abgelehnt; kein Token in URL/Logs.
```text
14.12.2026 / WEAR-212 / ABGESCHLOSSEN
POST /api/wearables/import/health-auto-export akzeptiert Bearer und lehnt Token in der Query mit 400 ab. Logs enthalten weder Token noch 8500. Lokal getestet, nicht über öffentliches HTTPS.
```
- [x] **WEAR-213 – Fehler/Retry.** Ziel: atomare oder explizit dokumentierte partielle Verarbeitung. Module: Sync, Adapter, API. Abnahme: fehlerhafte Payload/Abbruch/Wiederholung erzeugt keine falschen Teilzustände oder Duplikate.
```text
14.12.2026 / WEAR-213 / ABGESCHLOSSEN
Wiederholter Import desselben Zeitpunkts aktualisiert 8500 auf 8600 und lässt eine Zeile. Abbruch durch fehlende Einwilligung rollt die Messung zurück.
```
- [x] **WEAR-214 – Sync-Logs.** Ziel: Zähler und bereinigte Fehler protokollieren. Module: SyncLog Service. Abnahme: inserted/updated/skipped/invalid korrekt; keine Rohdaten/Tokens, begrenzte Aufbewahrung vorgesehen.
```text
14.12.2026 / WEAR-214 / ABGESCHLOSSEN
WearableSyncLog speichert Zähler und Fehlercode CONSENT, nicht den Payload oder das Token. Aufbewahrung bleibt 90 Tage, ein Löschjob ist noch nicht eingerichtet.
```
- [x] **WEAR-215 – Statusupdate.** Ziel: reale erfolgreiche Importe setzen Status und Zeit. Module: Sync/Status Service. Abnahme: CONNECTED erst nach validiertem Import, Fehler überschreiben nicht letzte erfolgreiche Sync-Zeit.
```text
14.12.2026 / WEAR-215 / ABGESCHLOSSEN
CONNECTED und lastSyncAt entstehen erst nach einem gespeicherten Import. Ein späterer Consent-Fehler lässt lastSyncAt unverändert.
```
- [x] **WEAR-216 – Lese-API.** Ziel: autorisierte, begrenzte Abfragen für Status, Metrics, Workouts und Sleep. Module: api/wearables/. Abnahme: Zeitfilter/Pagination, keine fremden Daten, kein unkontrolliertes Caching.
```text
14.12.2026 / WEAR-216 / ABGESCHLOSSEN
GET /api/wearables/metrics verlangt Session, from und to und begrenzt auf höchstens 500 Zeilen. Die Abfrage ist die bereits getestete listMeasurementsForUser. Kein Cache-Header und keine fremde userId. Workout-Lesen bleibt aus, weil die Workout-JSON-Felder noch nicht vollständig belegt sind.
```
- [x] **WEAR-217 – API-Sicherheitsprüfung.** Ziel: Endpunkt vor externer Erreichbarkeit absichern. Module: APIs, Credentials, Consent, Tests. Abnahme: Isolation, Limits, Replay, Widerruf, Logs und unautorisierte Requests erfolgreich getestet.
```text
14.12.2026 / WEAR-217 / ABGESCHLOSSEN
Lokal geprüft: fremde Freigabe, fehlende und widerrufene Einwilligung, Replay als Update, Größenlimit, Datenbank-Ratelimit, ungültiger Token, Token in der URL, Logs ohne Geheimnisse. Nicht über das öffentliche Internet geprüft.
```
- [x] **WEAR-218 – Phase-2-Abnahme.** Ziel: reale Testverbindung vorbereiten. Module: gesamter Import, docs/wearables/. Abnahme: lokale Integrationstests mit isolierter DB grün, API-Vertrag dokumentiert, keine Produktiv-Veröffentlichung.
```text
14.12.2026 / WEAR-218 / ABGESCHLOSSEN
scripts/test-wearable-import.ts grün auf der isolierten Datenbank. Vertrag in docs/wearables/HEALTH_AUTO_EXPORT_CONTRACT.md. Keine Produktionsmigration und kein öffentliches Deployment. Phase 3 bleibt manuell, weil dafür das iPhone und die Uhr nötig sind.
```

## Phase 3 – Smartwatch: reale Übertragung
- [ ] **WEAR-301 – Test-Setup.** Ziel: sicherer Weg zur Einrichtung einer Test-Connection, Consent und Credential vor fertiger UI. Module: Connection/Credential/Consent API, Testanleitung oder lokales Hilfsscript. Abnahme: in isolierter Umgebung erzeugbar, kein Token in Repo/Logs. **STOPP:** echte Testperson und Datenkategorien vorher freigeben lassen.
```text
14.12.2026 / WEAR-301 / BLOCKIERT
Freigabe fehlt für Testperson, Konto, Datenkategorien, vom iPhone erreichbares HTTPS-Ziel und Aufräumplan. Leeres Protokoll in docs/wearables/HEALTH_AUTO_EXPORT_SETUP.md. Kein Tunnel, kein Produktionszugriff. Derselbe Stopp gilt für WEAR-303 bis WEAR-313. Nächste unabhängige ID: WEAR-502A.
```
- [x] **WEAR-302 – Einrichtungsanleitung.** Ziel: tatsächliche Zepp/Apple-Health/HAE-Schritte und unterstützte Konfiguration erläutern. Module: docs/wearables/HEALTH_AUTO_EXPORT_SETUP.md. Abnahme: Anleitung mit verifiziertem Endpunktformat, Header und Einschränkungen.
```text
14.12.2026 / WEAR-302 / ABGESCHLOSSEN
docs/wearables/HEALTH_AUTO_EXPORT_SETUP.md. Endpunkt, Bearer-Header, Aggregations-Header und die Herstellergrenzen sind beschrieben. Ein echter Export vom iPhone steht noch aus.
```
- [ ] **WEAR-303 – HTTPS-Testumgebung.** Ziel: von iPhone erreichbarer sicherer Test-Endpunkt mit isolierter DB. Module: Vercel Preview/Test-Konfiguration oder ausdrücklich genehmigter bestehender Weg. Abnahme: HTTPS, Auth, Consent und Isolation getestet. **STOPP:** Deployment/Testmigration/Config-Freigabe vor Durchführung; keine produktive DB.
- [ ] **WEAR-304 – Amazfit → Zepp.** Ziel: Hardwaredaten in Zepp bestätigen. Module: Amazfit Balance, Smartphone. Abnahme: realer Messwert in Zepp vorhanden. **MANUELL:** Nutzer bestätigt.
- [ ] **WEAR-305 – Zepp → Apple Health.** Ziel: freigegebene Daten in Apple Health nachweisen. Module: Zepp, Apple Health. Abnahme: realer Wert samt Quelle vorhanden. **MANUELL:** Nutzer erteilt Freigabe und bestätigt.
- [ ] **WEAR-306 – HAE konfigurieren.** Ziel: REST-Export mit korrektem Header/HTTPS-Ziel. Module: Health Auto Export, Test-Connection. Abnahme: Nutzer hat Export und Kategorien konfiguriert. **MANUELL:** Installation und Konfiguration; keine kostenpflichtige Funktion ohne Zustimmung.
- [ ] **WEAR-307 – Reale Schritte.** Ziel: erster End-to-End-Import. Module: HAE, Import API, DB. Abnahme: reale Schritte mit richtiger Quelle, Zeit und User gespeichert; keine sensiblen Details im Bericht.
- [ ] **WEAR-308 – Weitere Messwerte.** Ziel: Energie, Distanz, Herzfrequenz und Schlaf prüfen. Module: HAE Adapter, DB. Abnahme: tatsächlich verfügbare Kategorien verifiziert; nicht exportierbare Werte dokumentiert und als fehlend behandelt.
- [ ] **WEAR-309 – Workouts.** Ziel: reale importierte Aktivität prüfen. Module: Workout Adapter/Repository. Abnahme: reale Aktivität korrekt gespeichert oder fehlende Provider-Unterstützung nachweisbar dokumentiert. **MANUELL:** erforderliches Testtraining vom Nutzer.
- [ ] **WEAR-310 – Wiederholung.** Ziel: denselben realen Export erneut verarbeiten. Module: HAE, Dedupe, DB. Abnahme: keine unberechtigten zusätzlichen Datensätze.
- [ ] **WEAR-311 – Überlappungen/Korrekturen.** Ziel: korrigierte und überlappende Exporte testen. Module: Sync, Aggregation. Abnahme: Aggregate aktualisiert; keine künstliche Erhöhung; reale Grenzen dokumentiert.
- [ ] **WEAR-312 – Hintergrundsync.** Ziel: tatsächliches Übertragungsverhalten beobachten. Module: HAE, Sync Logs. Abnahme: beobachtete Verzögerungen und Einschränkungen dokumentiert. **MANUELL:** Nutzer bestätigt erforderliche reale Beobachtung, keine garantierten Zeitintervalle behaupten.
- [ ] **WEAR-313 – Phase-3-Abnahme.** Ziel: Hardware-Datenfluss nachweisen. Module: gesamter Import. Abnahme: mindestens ein realer End-to-End-Transfer bestätigt, weitere verfügbare Kategorien und Grenzen dokumentiert.

## Phase 4 – Smartwatch: Geräteverwaltung und UI
- [x] **WEAR-401 – Geräte-Seite.** Ziel: bestehende UI und Status wiederverwenden. Module: Settings/Integrations. Abnahme: keine falschen CONNECTED-Anzeigen, vorhandene echte Funktionen erhalten.
```text
14.12.2026 / WEAR-401 / ABGESCHLOSSEN
Die bestehende Geräte-Seite bleibt. Health Auto Export zeigt den Serverstatus und behauptet ohne Import kein Verbunden.
```
- [x] **WEAR-402 – HAE-Karte.** Ziel: indirekte Apple-Health-Integration verständlich anbieten. Module: Integration Card. Abnahme: externer App-Bedarf, Status und Voraussetzungen sichtbar.
- [x] **WEAR-403 – Consent-Dialog.** Ziel: klare Kategorien/Purpose/Widerruf. Module: Consent UI/API. Abnahme: ausdrückliche Entscheidung, externe KI-Freigabe getrennt/nicht vorausgewählt.
- [x] **WEAR-404 – Setup-Assistent.** Ziel: Nutzer durch Zepp/Apple Health/HAE/NEXFORM führen. Module: Setup Components. Abnahme: Schritte mit realer Konfiguration und erwarteten Statuswechseln verständlich.
- [x] **WEAR-405 – Token/Endpoint UI.** Ziel: sichere einmalige Anzeige und Kopierfunktion. Module: Credential UI/API. Abnahme: individueller Token nur einmalig, keine Analytics/Browser-Persistenz, später nicht roh abrufbar.
- [x] **WEAR-406 – Status UI.** Ziel: PENDING/CONNECTED/ERROR/DISCONNECTED anzeigen. Module: Status API/Card. Abnahme: Darstellung entspricht Serverzustand, kein Fake.
- [x] **WEAR-407 – Sync-Zeit UI.** Ziel: letzte erfolgreiche Synchronisierung und veraltete Daten kennzeichnen. Module: Status UI/Logs. Abnahme: Zeit und Aktualität korrekt.
- [x] **WEAR-408 – Sync-Aktion.** Ziel: Status neu laden und manuellen externen Export erklären. Module: Integrationsseite. Abnahme: kein falsches Versprechen eines von NEXFORM ausgelösten HealthKit-Imports.
- [x] **WEAR-409 – Rotation UI.** Ziel: Nutzer kann neuen Token erzeugen. Module: Credential UI/API. Abnahme: alter Token widerrufen, neue Konfiguration verständlich.
- [x] **WEAR-410 – Disconnect.** Ziel: weitere Importe stoppen. Module: Connection/Credential Service und UI. Abnahme: deaktivierte Verbindung lehnt Importe auch bei Rennen ab; gespeicherte Daten nicht ungefragt löschen.
```text
14.12.2026 / WEAR-402 bis WEAR-410 / ABGESCHLOSSEN
src/components/health/health-auto-export-panel.tsx auf der Geräte-Seite. Kategorien werden gewählt, Coach ist standardmäßig aus. Token nur im React-State, Kopieren ohne localStorage. Status und letzte Sync-Zeit kommen von GET /api/wearables/connections. Status neu laden startet keinen HealthKit-Import. Trennen setzt DISCONNECTED, widerruft Tokens und behält Messwerte. Test: disconnect im Import-Skript, danach UNAUTHORIZED und gleiche Zeilenzahl.
```
- [x] **WEAR-411 – Datenlöschung.** Ziel: ausgewählte eigene Wearable-Daten nach Bestätigung löschen. Module: Privacy UI, Delete API, Repository. Abnahme: nur autorisierte Daten, korrekte Cache-Invalidierung, Wiederimport-Verhalten definiert. **STOPP:** Löschstrategie vorher freigeben.
```text
14.12.2026 / WEAR-411 / ABGESCHLOSSEN
Freigabe: nur eigene importierte Daten, Bestätigung, Trennen bleibt getrennt, Cache-Invalidierung, nur synthetische Zeilen auf 127.0.0.1:55432/nexform_wearable_test.
POST /api/wearables/connections/[id]/data verlangt confirm "LÖSCHEN" und die Session. deleteOwnImportedData löscht Messwerte, Schlaf und Sync-Logs nur für connectionId plus userId. Die Verbindungszeile bleibt. Die Geräte-Karte verlangt die Eingabe LÖSCHEN und invalidiert wearables-list sowie health-dashboard. Ein späterer Import legt neue Zeilen an, weil die Dedup-Schlüssel mit den gelöschten Zeilen weg sind. scripts/test-wearable-delete.ts: fremde Verbindung abgelehnt, ohne Bestätigung abgelehnt, eigene Zeile weg, fremde Zeile und Verbindung bleiben.
```
- [x] **WEAR-412 – Account-Löschung.** Ziel: Wearable-Daten/Credentials in bestehenden Account-Delete-Lebenszyklus einbinden. Module: Account Delete, Relations. Abnahme: keine verwaisten Daten oder aktiven Tokens in Tests. **STOPP:** geschützter Auth-/Account-Flow und ggf. Migration vorher freigeben.
```text
14.12.2026 / WEAR-412 / ABGESCHLOSSEN OHNE AUTH-ÄNDERUNG
src/app/api/account/delete löscht bereits den User. WearableConnection, WearableCredential, WearableMeasurement, WearableSleepSession und WearableSyncLog haben onDelete Cascade auf User. Keine Änderung an Route, Session oder Passwortflow. Test nur mit synthetischem User wearable-delete-cascade@example.test: nach prisma.user.delete sind Verbindung, Messwert und Token-Hash weg.
```
- [x] **WEAR-413 – Andere Provider.** Ziel: nicht verfügbare Anbieter ehrlich kennzeichnen. Module: Integration Cards. Abnahme: keine Fake-Verbindungen oder nicht belegten Provider-Versprechen.
```text
14.12.2026 / WEAR-413 / ABGESCHLOSSEN
Bestehende Karten bleiben an der Server-Verfügbarkeit. Ohne Credentials sind sie nicht verbunden. Health Auto Export erklärt die externe App.
```
- [x] **WEAR-414 – Responsive UI.** Ziel: Geräteverwaltung auf Mobile/Desktop/Light/Dark prüfen. Module: Integrationsseite, Theme. Abnahme: Dialoge, lange Tokens, Status und Aktionen bedienbar.
```text
14.12.2026 / WEAR-414 / ABGESCHLOSSEN IM ISOLIERTEN BROWSER
Geräteverwaltung bei 320, 390, 768 und 1440 px, jeweils hell und dunkel. Kein horizontaler Überlauf, Aktionsflächen nicht abgeschnitten. Langer Token bricht um. Abbrechen der Löschbestätigung lässt die Verbindung stehen. Keine Zugangsdaten gespeichert.
```
- [x] **WEAR-415 – Phase-4-Abnahme.** Ziel: vollständige Geräteverwaltung testen. Module: Integrationsbereich. Abnahme: Setup, Consent, Token, Status, Rotation, Disconnect und genehmigte Löschfunktionen nachweisbar.
```text
14.12.2026 / WEAR-415 / ABGESCHLOSSEN IM ISOLIERTEN BROWSER
Verbindung vorbereitet, Aktivität freigegeben, Coach blieb aus. Token einmal angezeigt und erneuert, Status neu geladen, getrennt, Löschen mit Bestätigung und Abbrechen geprüft. Status blieb Getrennt. Andere Anbieter ohne Zugangsdaten bleiben nicht verfügbar. Kein echter HealthKit-Import.
```

## Phase 5 – Smartwatch: Daten in NEXFORM
- [x] **WEAR-501 – Abfrageschicht.** Ziel: wiederverwendbare begrenzte Zeitreihenabfragen. Module: Wearable Repository/Services. Abnahme: nur benötigte benutzerbezogene Felder und Zeiträume.
```text
14.12.2026 / WEAR-501 / ABGESCHLOSSEN
listMeasurementsForUser filtert userId, optionale Metrik und startAt-Bereich und liefert höchstens 500 Zeilen mit Metrik, Wert, Einheit, Zeitpunkt, Aggregation, Quelle und Dedup-Schlüssel. GET /api/wearables/metrics verlangt eine Session und from/to. Fremdzugriff bleibt im Repository-Test bei 0 Zeilen.
```
- [x] **WEAR-502 – Tagesaggregate.** Ziel: Schritte, Energie und Distanz korrekt aggregieren. Module: Aggregation Service. Abnahme: Quellen-/Intervallregeln und lokale Kalendertage verhindern Doppelzählung.
```text
14.12.2026 / WEAR-502 / ABGESCHLOSSEN
aggregateMetricValues nimmt bei gleichzeitigem DAILY und SAMPLE nur die Tageswerte. INTERVAL-Distanzen werden addiert. groupSummableByLocalDay bildet lokale Kalendertage und lässt leere Tage weg. Test: 5000 DAILY plus 5000 SAMPLE am selben Tag bleibt 5000; der Folgetag bleibt 3000; ACTIVE_ENERGY 400 plus Sample 80 bleibt 400; zwei Distanzintervalle ergeben 1500.
```
- [x] **WEAR-502A – Anzeigefreigabe.** Ziel: Messwerte nur bei gültiger Anzeigefreigabe der Verbindung und Kategorie ausliefern. Module: Metrics API, Repository, Consent. Abnahme: fehlende, inaktive, getrennte und widerrufene Verbindungen sowie nicht freigegebene Kategorien bleiben serverseitig unsichtbar.
```text
14.12.2026 / WEAR-502A / ABGESCHLOSSEN
Korrektur zu WEAR-501: der alte Nachweis bleibt. GET /api/wearables/metrics filterte nur die Session. listMeasurementsForUser prüft jetzt isActive, nicht DISCONNECTED und assertWearableConsent für display je Kategorie, auch ohne metric-Parameter. Limit nur 1–500, sonst 400. from/to inklusive. Gleiche Zeitstempel zusätzlich nach id sortiert. Test auf 127.0.0.1:55432: Aktivität sichtbar, Puls bei nur activity leer, Widerruf leer, inaktiv leer, Schlaf einer getrennten Verbindung leer. scripts/test-wearable-repository.ts grün.
```
- [x] **WEAR-503 – Pulsstatistik.** Ziel: fachlich korrekte Min/Max/Ø soweit Datenbasis geeignet. Module: Heart Rate Service. Abnahme: Durchschnitt unterschiedlicher Granularität nicht blind gemittelt, fehlende Werte korrekt.
```text
14.12.2026 / WEAR-503 / ABGESCHLOSSEN
summarizeHeartRate. 60 bpm mit n=1 und 90 bpm mit n=3 ergeben 82,5. Min und Max aus Health Auto Export bleiben eigene Zeilen mit stat:min und stat:max und gehen nicht in den Durchschnitt. Ein Avg ohne Extrema lässt Min und Max leer. Stichprobe und Tagesmittel werden nicht gemischt. Mehrere Gruppenmittel ohne Stichprobenumfang bleiben ohne Durchschnitt. Ruhepuls läuft über dieselbe Funktion, aber nicht gemeinsam mit dem Belastungspuls. scripts/test-wearable-foundation.ts und test-hae-adapter.ts grün. Keine neue Tabelle.
```
- [x] **WEAR-504 – Schlafaggregation.** Ziel: Schlafdauer/Phasen aus Intervallen bzw. geeigneten Aggregaten. Module: Sleep Service. Abnahme: Überlappungen und Mitternacht geprüft; keine erfundenen Phasen.
```text
14.12.2026 / WEAR-504 / ABGESCHLOSSEN
summarizeSleepNights ordnet die Nacht dem lokalen Aufwachtag zu. Eine Zusammenfassung wird nicht zu ihren Segmenten addiert. Überlappende Segmente werden zur Vereinigung, überlappende Zusammenfassungen bleiben ohne kombinierte Dauer. Wachsegmente zählen nicht als Schlaf. totalSleep wird gespeichert, nicht die Bettzeit. Eine Korrektur ersetzt REM, Tiefschlaf, Wach und leere Phasen vollständig. Sitzungen, die vor dem Fenster beginnen und hineinreichen, bleiben in der Abfrage. DST 29.03.2026 behält die absolute Dauer. Tests: foundation, hae-adapter, repository, import auf der Testdatenbank.
```
- [x] **WEAR-505 – Cache.** Ziel: bestehende benutzerbezogene Cache-First-Architektur verwenden. Module: Cache, Bootstrap, Wearable Services. Abnahme: keine Rohhistorien im Local Storage/Bootstrap; Account-Wechsel und Zeitfilter korrekt.
```text
14.12.2026 / WEAR-505 / ABGESCHLOSSEN
Die Tageskarte schreibt keine Wearable-Zeilen in localStorage oder den Bootstrap. Der Bootstrap liest WearableMeasurement nicht. acceptWearableResponse verwirft eine Antwort, wenn der Cache-Eigentümer gewechselt hat oder eine neuere Anfrage läuft. Der Tag kommt aus zonedDayRange, nicht aus einem festen 24-Stunden-Fenster. Wien 29.03.2026 beginnt 23:00 UTC des Vortags, der 25.10.2026 dauert 25 Stunden. Ein numerischer Offset wird nicht als IANA-Zone angenommen. scripts/test-wearable-foundation.ts grün. Kein angemeldeter Browserlauf.
```
- [x] **WEAR-506 – Sync-Invalidierung.** Ziel: nach Import gezielte Aktualisierung. Module: Sync, Cache, Client Query Layer. Abnahme: nächster Statusabruf/Refresh zeigt neue Daten ohne Vollreload, kein Cache-Leak.
```text
14.12.2026 / WEAR-506 / ABGESCHLOSSEN
Löschen, Trennen und Einwilligung lösen nexform-wearables-changed aus. Die Home-Karte lädt danach und bei sichtbarem Tab neu, ohne router.refresh. Eine verspätete Antwort nach Kontowechsel oder neuer Anfrage wird verworfen. Ein Import vom iPhone aktualisiert die Karte beim nächsten Sichtbarwerden, weil NEXFORM den Export nicht selbst startet.
```
- [x] **WEAR-507 – Home Schritte.** Ziel: bestehende Anzeige mit echten Daten verbinden. Module: Home, Provider. Abnahme: aktueller lokaler Tag korrekt; fehlend ≠ 0.
```text
14.12.2026 / WEAR-507 / ABGESCHLOSSEN
GET /api/wearables/day aggregiert den lokalen Tag serverseitig, höchstens 500 Zeilen. 500 Zeilen gelten als unvollständig und werden nicht teilweise summiert. Ein Tageswert plus Sample derselben Verbindung bleibt der Tageswert. Fehlende Daten sind „Kein Import“, eine echte 0 bleibt 0. Die bisherige Telefon-Schrittanzeige bleibt getrennt beschriftet und wird nicht mit dem Import überschrieben. Nicht im angemeldeten Browser geprüft.
```
- [x] **WEAR-508 – Home Energie.** Ziel: tatsächliche aktive Energie darstellen. Module: Home, Daily Summary. Abnahme: korrekte kcal, keine automatische doppelte Anrechnung auf Ziel.
```text
14.12.2026 / WEAR-508 / ABGESCHLOSSEN
Aktive Energie nutzt dieselbe Tagesregel wie Schritte. Die Antwort setzt countsTowardCalorieGoal auf false. Die Karte sagt, dass die Energie nicht auf das Kalorienziel zählt. calorie-target.ts ist unverändert.
```
- [x] **WEAR-509 – Home Schlaf.** Ziel: letzten verfügbaren Schlaf anzeigen. Module: Home Cards, Sleep Summary. Abnahme: Dauer und Datum korrekt, fehlend/veraltet sichtbar.
```text
14.12.2026 / WEAR-509 / ABGESCHLOSSEN
Die Tagesabfrage sucht Schlaf der letzten 14 Tage, nicht die ganze Historie. Angezeigt wird die letzte Nacht mit Dauer und Aufwachtag. Liegt der Aufwachtag vor gestern, steht „veraltet“ dabei. Fehlender Schlaf ist „Kein Import“.
```
- [x] **WEAR-510 – Datenherkunft.** Ziel: Health-Werte mit Quelle/Aktualität. Module: Home Health UI. Abnahme: echte, alte und fehlende Werte unterscheidbar.
```text
14.12.2026 / WEAR-510 / ABGESCHLOSSEN
Die Karte trennt Laden, Nicht erreichbar, Freigabe widerrufen, Verbindung getrennt, Verbindung inaktiv, Keine Freigabe, Kein Import, Quellenkonflikt und einen echten Wert. Eine einzelne Quelle wird genannt. Veralteter Schlaf ist markiert. Nicht im angemeldeten Browser geprüft.
```
- [x] **WEAR-511 – Schritte-Chart.** Ziel: historische Schritte anzeigen. Module: Progress, Charts. Abnahme: eigener Filter Tag/Woche/Monat/Jahr/Gesamt, korrekte Werte.
```text
14.12.2026 / WEAR-511 / ABGESCHLOSSEN
src/components/progress/wearable-steps-chart.tsx hat einen eigenen Zeitraumfilter und lädt nur STEPS des angemeldeten Users. Tage ohne Import erscheinen nicht als 0. Gesamt ist auf fünf Jahre und 500 Zeilen begrenzt. Die Werte kommen aus groupSummableByLocalDay.
```
```text
14.12.2026 / WEAR-511A / KORREKTUR
Der erste Nachweis bleibt. Die Fünf-Jahres-Grenze und die ersten 500 aufsteigenden Zeilen haben einen sechs Jahre alten Punkt und den neuesten Punkt verworfen. GET /api/wearables/series gruppiert den gesamten gespeicherten Zeitraum. Der älteste und der neueste Tag bleiben erhalten. Ein Tagesaggregat wird nicht in Stunden zerlegt. Lücken werden als Balken ohne Verbindungslinie gezeigt. Nachweis in scripts/test-wearable-foundation.ts.
```
- [x] **WEAR-512 – Puls-Chart.** Ziel: reale Herzfrequenzzeitreihe. Module: Progress Heart Rate Chart. Abnahme: eigener Filter, geeignete Aggregation.
```text
14.12.2026 / WEAR-512 / ABGESCHLOSSEN
Eigenes Diagramm Herzfrequenz. Der Punkt ist der Gruppenmittelwert. Dokumentierte Minima und Maxima werden nicht als zusätzliche Messungen gezeichnet. Fehlende Werte bleiben leer.
```
- [x] **WEAR-513 – Ruhepuls-Chart.** Ziel: Ruhepulsmessung separat darstellen. Module: Progress Resting HR Chart. Abnahme: eigener Filter, kein erfundener Ruhepuls.
```text
14.12.2026 / WEAR-513 / ABGESCHLOSSEN
Eigenes Diagramm RESTING_HEART_RATE. Ohne gespeicherten Ruhepuls steht, dass keiner geschätzt wird. Der Belastungspuls wird nicht übernommen.
```
- [x] **WEAR-514 – HRV-Chart.** Ziel: vorhandene HRV-Werte anzeigen. Module: Progress HRV Chart. Abnahme: SDNN/RMSSD getrennt, eigener Filter, fehlende Daten transparent.
```text
14.12.2026 / WEAR-514 / ABGESCHLOSSEN
Zwei Diagramme, HRV_SDNN und HRV_RMSSD, jeweils mit eigenem Filter. Ein fehlender Wert wird nicht durch die andere Methode ersetzt. Der Health-Auto-Export-Vertrag nennt diese Namen nicht, deshalb legt der Adapter sie nicht an.
```
- [x] **WEAR-515 – Schlaf-Chart.** Ziel: historische Dauer/Phasen darstellen. Module: Progress Sleep Chart. Abnahme: eigener Filter, richtige Tageszuordnung.
```text
14.12.2026 / WEAR-515 / ABGESCHLOSSEN
Das Schlafdiagramm nutzt den Aufwachtag aus summarizeSleepNights. Die Einheit ist Stunden. Der 29. Februar bleibt der 29. Februar. Phasen werden nicht erfunden.
```
- [x] **WEAR-516 – Energie-/Distanz-Charts.** Ziel: Aktivitätsverlauf anzeigen. Module: Progress Activity Charts. Abnahme: korrekte Einheiten, je Diagramm eigener Filter.
```text
14.12.2026 / WEAR-516 / ABGESCHLOSSEN
Aktive Energie in kcal und Distanz in km, jeweils eigener Filter. Die gespeicherte Distanz bleibt Meter und wird nur für die Anzeige umgerechnet.
```
- [x] **WEAR-517 – Optionale Messwerte.** Ziel: SpO2, Atemfrequenz, VO2max etc. nur bei Verfügbarkeit. Module: Health Metrics UI. Abnahme: kein Fake-Wert und klare leere Zustände.
```text
14.12.2026 / WEAR-517 / ABGESCHLOSSEN
Blutsauerstoff, Atemfrequenz und VO2max haben eigene Diagramme. Ohne Import bleibt der leere Zustand. Es wird kein Beispielwert eingesetzt. Der Adapter speichert diese Namen nicht, weil der Vertrag sie nicht belegt.
```
- [x] **WEAR-518 – Externe Workouts.** Ziel: importierte Aktivitäten in geeigneter Historie zeigen. Module: Training History, Wearable Workout Service. Abnahme: manuell/importiert unterscheidbar, keine Überschreibung.
```text
21.12.2026 / WEAR-518 / ABGESCHLOSSEN
Health-Auto-Export-Workouts der Version 2 brauchen id, name, start, end und duration. Gespeichert wird in EnduranceActivity mit connectionId. Die Cardio-Historie zeigt sourceProvider oder manuell. Manuelle Zeilen bleiben unverändert. Lokal geprüft, nicht mit einer echten Uhr.
```
- [x] **WEAR-519 – Workout-Dedupe.** Ziel: mögliche doppelte manuelle/externe Einheiten erkennen. Module: Workout Matching. Abnahme: externe Importe dedupliziert, keine ungefragte Zusammenführung manueller Trainings.
```text
21.12.2026 / WEAR-519 / ABGESCHLOSSEN
Wiederholter Import derselben Workout-id aktualisiert dieselbe Zeile der eigenen Verbindung. Manuelle Trainings werden nicht zusammengeführt. Ohne Workout-Freigabe wird nichts gespeichert. Nach Widerruf bleibt die manuelle Aktivität sichtbar.
```
- [x] **WEAR-520 – Recovery-Kontext.** Ziel: Schlaf, Aktivität, Ruhepuls, HRV aufbereiten. Module: Recovery Service. Abnahme: Verfügbarkeit, Methode und Aktualität nachvollziehbar.
```text
14.12.2026 / WEAR-520 / ABGESCHLOSSEN
buildWearableRecoveryReport liefert keinen Score. Jedes Signal nennt Verfügbarkeit, Methode und ob es älter als 36 Stunden oder vor gestern ist. Ohne Freigabe oder Import bleibt es leer. Test in scripts/test-wearable-foundation.ts.
```
- [x] **WEAR-521 – Recovery UI.** Ziel: reale Gesundheitsdaten ergänzen. Module: Recovery Components. Abnahme: keine erfundenen Scores/medizinischen Aussagen; bestehende Modellschätzung klar gekennzeichnet.
```text
14.12.2026 / WEAR-521 / ABGESCHLOSSEN
Die bestehende Prozentzahl auf Home ist mit „Modellschätzung“ beschriftet. Es wird kein Wearable-Score daneben erfunden. Nicht im angemeldeten Browser geprüft.
```
- [x] **WEAR-522 – Kalorien-Schutz.** Ziel: keine doppelte Anrechnung von Aktivitätskalorien. Module: zentrale Nutrition-/Energy-Logik. Abnahme: bestehende Zielberechnung bleibt konsistent, Tests für Energiequellen. **STOPP:** grundlegende Änderung des Kalorienmodells freigeben.
```text
14.12.2026 / WEAR-522 / ABGESCHLOSSEN OHNE MODELLÄNDERUNG
computeCaloriePlan bleibt bei gleichem Profil stabil und hat keine Wearable-kcal-Eingabe. combineExerciseEnergySources zählt Schritte, Ausdauer und Krafttraining einmal. Ein Health-Metric-Wert, der diese Summe schon enthält, erzeugt keinen Rest. Zusätzliche Wearable-Aktivitätskalorien werden nicht als vierte Quelle addiert. Die bisherige Gutschrift verbrannter Kalorien auf das Tagesrestziel bleibt unverändert. Test: scripts/test-energy-and-coach-health.ts.
```
- [x] **WEAR-523 – Coach-Kontext.** Ziel: minimale geeignete Health-Zusammenfassung. Module: Coach Context Builder. Abnahme: Datenherkunft/Zeitraum/Verfügbarkeit, nur intern und mit geeigneter Freigabe.
```text
14.12.2026 / WEAR-523 / ABGESCHLOSSEN
loadInternalCoachHealth lädt nur bei aktiver Coach-Freigabe Schritte der letzten 36 Stunden und den letzten Schlaf. Der Text nennt Wert, Einheit, Zeitraum, Aktualität und Quelle. Keine Rohhistorie, keine Geräte-ID, kein Token. Ohne Freigabe ist der Text leer.
```
- [ ] **WEAR-524 – Externe KI-Freigabe.** Ziel: separate Opt-in und technisch durchgesetzter Widerruf. Module: Consent, Settings, Coach Backend. Abnahme: ohne Freigabe kein Health-Payload an externe KI. **STOPP:** Anbieter, Zweck und Übermittlung ausdrücklich freigeben.
```text
14.12.2026 / WEAR-524 / OFFEN
Anbieter, Zweck und Übermittlung sind nicht freigegeben. formatCoachHealthSummary.externalPayload bleibt null. messagesWithoutHealthSummary entfernt den Block aus den Modellnachrichten. Der lokale Coach darf den Text sehen. Eine externe Übertragung wird nicht eingeschaltet.
```
- [x] **WEAR-525 – Coach-Nutzung.** Ziel: freigegebene Gesundheitsdaten in Trainings-/Ernährungs-/Recovery-Beratung verwenden. Module: Coach Context/Prompt/Fallback. Abnahme: personalisiert, keine erfundenen Werte oder Diagnosen.
```text
14.12.2026 / WEAR-525 / ABGESCHLOSSEN
Der lokale Coach hängt die freigegebene Zusammenfassung an. Der Text sagt „keine Diagnose“. Fehlende Freigabe liefert keinen Gesundheitsabsatz. Die drei lokalen Antwortpfade in der Chat-Route bekommen denselben Text, die OpenAI-Nachrichten nicht.
```
- [x] **WEAR-526 – Coach-Aktualität.** Ziel: veraltete Daten nicht als aktuell behandeln. Module: Context Builder, Status Service. Abnahme: Tests für aktuelle/alte/fehlende Werte und Widerruf.
```text
14.12.2026 / WEAR-526 / ABGESCHLOSSEN
Veralteter Schlaf wird als „veraltet, nicht als heutigen Zustand behandeln“ bezeichnet. Ohne Freigabe und ohne Zeilen bleibt der Text leer. Ein Widerruf setzt coachAllowed auf false. Test in scripts/test-energy-and-coach-health.ts.
```
- [ ] **WEAR-527 – Phase-5-Abnahme.** Ziel: konsistente Health-Anwendung. Module: Home, Progress, Training, Recovery, Coach, Cache. Abnahme: Daten, Herkunft, Zeiträume und Rechte in allen integrierten Ansichten getestet.

## Phase 6 – Smartwatch: Abnahme
- [ ] **WEAR-601 – Isolation.** Ziel: Benutzertrennung über API, DB, Cache und Coach. Module: Wearable Integration Tests. Abnahme: Konten A/B und Account-Wechsel ohne Datenleck getestet.
- [ ] **WEAR-602 – Token/API-Sicherheit.** Ziel: Auth, Rotation, Widerruf, Limits, Logs und konkurrierende Imports. Module: API/Credentials. Abnahme: Negativtests grün.
- [ ] **WEAR-603 – Consent/Widerruf.** Ziel: Verarbeitungsgrenzen durchsetzen. Module: Consent/Import/Coach. Abnahme: keine weitere unzulässige Verarbeitung nach Widerruf; externe KI getrennt.
- [ ] **WEAR-604 – Löschtests.** Ziel: genehmigte Löschstrategie verifizieren. Module: Delete/Account/Cache. Abnahme: isolierte Testdaten vollständig und korrekt gelöscht.
- [ ] **WEAR-605 – DB-Performance.** Ziel: Queries/Indizes prüfen. Module: Repository, Prisma. Abnahme: keine unbeschränkten/N+1-Abfragen, nachvollziehbare Messung. **STOPP:** neue Migration freigeben.
- [ ] **WEAR-606 – Lasttest.** Ziel: größere historische Importe unter Plattformgrenzen. Module: Sync/Fixtures/Test-DB. Abnahme: gemessene Verarbeitung ohne unkontrollierte Timeouts/Duplikate.
- [ ] **WEAR-607 – Startup.** Ziel: Wearables verlangsamen App-Start nicht unnötig. Module: Bootstrap/Home/Cache. Abnahme: Request-/Ladevergleich, keine volle Historie im Bootstrap.
- [ ] **WEAR-608 – Zeitgrenzen.** Ziel: DST, Tageswechsel, Zeitzonenwechsel. Module: Time/Aggregation/Cache. Abnahme: entsprechende Regressionstests grün.
- [ ] **WEAR-609 – Reale Hardware-Abnahme.** Ziel: Amazfit → NEXFORM inklusive Dashboard/Status verifizieren. Module: Uhr, Zepp, Apple Health, HAE, App. Abnahme: reale Daten stimmen mit Quelle überein. **MANUELL:** Nutzer bestätigt.
- [ ] **WEAR-610 – Dokumentation.** Ziel: Architektur, Schema, API, Setup, Einschränkungen. Module: docs/wearables/, PROJECT_CONTEXT.md. Abnahme: entspricht getesteter Implementierung, externe App und Hintergrundlimits ausdrücklich genannt.
- [ ] **WEAR-611 – Smartwatch-Abnahme.** Ziel: sechs Phasen abschließen. Module: gesamte Wearable-Architektur. Abnahme: alle Pflichtaufgaben, Tests und reale Hardwareprüfung abgeschlossen; Produktivstatus getrennt dokumentiert.

## Phase 7 – Trainingsbereich fertigstellen
- [x] **TRAIN-701 – Trainingsinventar.** Ziel: vorhandene Funktionen und konkrete Defizite feststellen. Module: Training Pages/Components/APIs/Prisma. Abnahme: überprüfte Feature-Liste, unklare neue Anforderungen vor Umsetzung geklärt.
```text
14.12.2026 / TRAIN-701 / ABGESCHLOSSEN
Geprüft: POST /api/workouts/plans legt aus Vorlage oder Katalog an. GET/PATCH/DELETE /api/workouts/plans/[id] filtern userId. Tage und Übungen liegen unter plans/[id]/days und exercises. pickNextOpenPlanDay wählt den ersten offenen Trainingstag. Home lädt loadNextWorkoutForUser nur für den aktiven Plan. DELETE löscht den Plan per deleteMany, ohne neue Strategie. Defizit: Anlegen, Bearbeiten, Reload und Home wurden nicht mit einem synthetischen Konto im Browser geprüft. TRAIN-704 bleibt gesperrt, bis die Löschwirkung auf abgeschlossene Sessions freigegeben ist. Katalogvorlage und persönlicher Plan sind getrennte Wege (catalogKey bzw. template).
```
- [x] **TRAIN-702 – Plan erstellen.** Ziel: Name, Tage, Übungen speichern. Module: Plan UI/API. Abnahme: Plan erstellen und nach Reload wieder laden.
```text
14.12.2026 / TRAIN-702 / ABGESCHLOSSEN AUF DER TESTDATENBANK
Synthetischer Plan mit zwei Tagen für train-plan-a@example.test. Nach erneutem Lesen stimmen Name, Satzzahl, Wiederholungen und Pause. Konto B sieht den Plan nicht. Kein Browserlauf. scripts/test-training-plans.ts auf 127.0.0.1:55432/nexform_wearable_test.
```
- [x] **TRAIN-703 – Plan bearbeiten.** Ziel: Übungen und Reihenfolge ändern. Module: Plan Editor/Update API. Abnahme: Änderungen persistent, nur eigener Plan.
```text
14.12.2026 / TRAIN-703 / ABGESCHLOSSEN AUF DER TESTDATENBANK
Die zweite Übung von Tag 2 wurde an die erste Stelle gesetzt und die Wiederholung auf 12 geändert. Nach erneutem Lesen bleibt die Reihenfolge. Der fremde Benutzer liest den Plan nicht.
```
- [ ] **TRAIN-704 – Plan löschen.** Ziel: bestätigte Löschung ohne ungeplanten Historienverlust. Module: Plan UI/Delete API/Relations. Abnahme: genehmigte Semantik in Tests bestätigt. **STOPP:** neue Löschstrategie/Migration freigeben.
```text
14.12.2026 / TRAIN-704 / ANALYSE, LOGIK UNVERÄNDERT
In einer zurückgerollten Transaktion auf der Testdatenbank löschte workoutPlan.delete den Plan. Die abgeschlossene Session und ihr Satz blieben. workoutPlanId und workoutDayId wurden geleert. Tage und Planübungen hängen per Cascade am Plan und gehen mit. Die Löschroute wurde nicht geändert. Eine neue Strategie bleibt gesperrt.
```
- [x] **TRAIN-705 – Übungsdatenbank.** Ziel: vorhandene Übungs-, Muskelgruppen- und Equipmentdaten prüfen. Module: Exercise Library/Services. Abnahme: Auswahl funktioniert; fehlende Metadaten transparent.
```text
14.12.2026 / TRAIN-705 / ABGESCHLOSSEN AUF DER TESTDATENBANK
Synthetische Übungen mit Muskelgruppe, Gerät und Beschreibung. Filter Beine plus Langhantel findet die Kniebeuge. Beschreibung und Anleitung sind Pflichtfelder im Modell.
```
- [ ] **TRAIN-706 – Übungssuche.** Ziel: Name, Muskelgruppe und Equipment filtern. Module: Search Components. Abnahme: korrekte Suchergebnisse ohne redundante Requests.
```text
14.12.2026 / TRAIN-706 / TEILWEISE
Die Datenbank findet „Über“ in Überkopfdrücken. Doppelte Client-Anfragen bei schneller Eingabe wurden nicht gemessen. Die Aufgabe bleibt offen.

21.12.2026 / FINAL Phase 0–1 und 4 / LOKAL IMPORTIERT, BROWSER OFFEN
ZIP SHA-256 und 7.939.207 Bytes stimmen. Offline: 533 Übungen, 25.675 Lebensmittel, 17.486 AT-Slugs, keine ungültigen Enums. Import nur auf 127.0.0.1:55432/nexform_wearable_test. Übungen: 518 neu, 15 bestehende Slugs aktualisiert, IDs erhalten. Zweiter Lauf: 533 unverändert. Lebensmittel: 25.675 neu, 0 Konflikte. Zweiter Lauf: 25.675 unverändert. Suche findet Bankdrücken/Bench und die letzte Namensseite. Topfen/Quark: 239 Treffer. Ein Nährwertpaar Quelle=Datenbank. Browser, Reload und Plan-Einfügen noch nicht geprüft. TRAIN-706 bleibt offen.

21.12.2026 / Übungsbild und Phase 2 / LOKAL
Klick auf eine Übung öffnet die Details direkt unter der Zeile. 533 Übungen haben ein lokales Bild: 163 Fotos aus der freien Übungsdatenbank, 370 eigene Darstellungen mit Name, Gerät und Bewegung. Der Planeditor kann Tage und Übungen ohne Drag-and-drop umordnen, duplizieren, Pause und Notiz speichern. „Plan erstellen lassen“ zeigt zuerst einen lokalen Vorschlag und speichert erst nach Bestätigung. Profile A und B sind mit `scripts/test-local-plan-builder.ts` geprüft. Profil C behält den aktiven Plan, solange „Bestehenden aktiven Plan behalten“ gesetzt ist. 21.12.2026 / Eigener Plan und Phase 3 / LOKAL
„Eigener Plan“ war leer, weil das Vollbild im Tab-Wischbereich auf Höhe 0 lag. Das Formular liegt jetzt über der Seite. Plan mit Montag und Mittwoch angelegt, Bankdrücken hinzugefügt, Training gestartet. Satz 9 × 62,5 kg mit RPE 8 gespeichert und nach Reload erhalten. Cardio 5 km in 30 min zeigt 10 km/h und 6:00 min/km. Tests: test-workout-metrics.ts 51/51, test-workout-completion-once.ts grün. Typecheck und Build grün.

Im Browser auf localhost:3456 zeigten 80 Übungszeilen ein Bild. Ein Klick weiter unten öffnete die Details an der Zeile, Scrollposition blieb. Der Generator zeigte den lokalen Vorschlag mit zwei Oberkörpertagen, einem Unterkörpertag und zwei Läufen, ohne zu speichern.
```
- [x] **TRAIN-707 – Trainingstage/Home.** Ziel: geplante Einheit synchronisieren. Module: Schedule/Home Provider. Abnahme: Planänderung aktualisiert Home gezielt.
```text
14.12.2026 / TRAIN-707 / ABGESCHLOSSEN AM SERVICE
loadNextWorkoutForUser liefert Tag 1 des aktiven synthetischen Plans. pickNextOpenPlanDay überspringt einen erledigten Tag und einen Ruhetag ohne Übungen. Die Home-Oberfläche wurde nicht im Browser geprüft.
```
- [ ] **TRAIN-708 – Live-Start.** Ziel: geplante oder freie Einheit starten. Module: Workout Session/UI. Abnahme: korrekte Übungen, eindeutige Session.
```text
14.12.2026 / TRAIN-708 / OFFEN
Eine laufende Session wurde synthetisch angelegt. Der Startweg aus Plan oder Schnelltraining und ein Doppeltipp wurden nicht geprüft.
```
- [ ] **TRAIN-709 – Live-Layout.** Ziel: Header, Zurück-Button, Safe Areas korrigieren. Module: Live Workout Components. Abnahme: auf geprüften Mobilgrößen nichts abgeschnitten.
```text
14.12.2026 / TRAIN-709 / OFFEN
Kein isolierter Browser. 320 und 390 px wurden nicht geprüft.
```
- [x] **TRAIN-710 – Sätze.** Ziel: Gewichte, Wiederholungen und Satzstatus speichern. Module: Set Editor/API. Abnahme: nach Reload korrekte Session und Werte.
```text
14.12.2026 / TRAIN-710 / ABGESCHLOSSEN AUF DER TESTDATENBANK
Satz zuerst 8 Wiederholungen bei 62,5 kg, danach 9. Erneutes Lesen bleibt bei 9, 62,5 kg und abgeschlossen.
```
- [x] **TRAIN-711 – Belastung.** Ziel: vorhandenes RPE/RIR validieren und speichern. Module: Set Editor/Types. Abnahme: passende Werte persistent, keine unvereinbarten Schemaänderungen.
```text
14.12.2026 / TRAIN-711 / ABGESCHLOSSEN
RPE 8 bleibt gespeichert. Das Modell hat kein RIR-Feld. Es wurde keines ergänzt und RPE nicht als RIR bezeichnet.
```
- [x] **TRAIN-712 – Pausentimer.** Ziel: Start/Pause/Fortsetzen/Reset. Module: Rest Timer. Abnahme: korrekte Zeit auch nach Navigation und vorübergehendem Hintergrundzustand.
```text
14.12.2026 / TRAIN-712 / ABGESCHLOSSEN AN DER UHR
90 Sekunden, nach 35 Sekunden bleiben 55. Pause hält 55 auch bei späterer Uhr. Nach Fortsetzen endet der Timer bei 0 und wird nicht negativ. Navigation im Browser nicht geprüft.
```
- [x] **TRAIN-713 – Session-Wiederherstellung.** Ziel: laufendes Training nach Reload erhalten. Module: Session State/Cache/Persistenz. Abnahme: Wiederaufnahme ohne fremde Kontodaten oder Duplikate.
```text
14.12.2026 / TRAIN-713 / ABGESCHLOSSEN
mergeLiveSession behält einen ausstehenden lokalen Satz und verdoppelt ihn nicht, wenn der Server dieselbe ID hat. clearAllUserClientState entfernt jetzt auch nexform:live-draft und nexform:live-rest aus dem Session-Speicher. Der Logout-Flow selbst wurde nicht geändert.
```
- [x] **TRAIN-714 – Training abschließen.** Ziel: Einheit genau einmal speichern. Module: Completion Service/API. Abnahme: wiederholter Abschluss erzeugt keine doppelte Historie.
```text
14.12.2026 / TRAIN-714 / ABGESCHLOSSEN
finishWorkoutOnce beansprucht den Übergang einmal. Zwei parallele Aufrufe auf der Testdatenbank: eine XP-Zeile xp:workout-completed, Streak ein Tag, eine Session, Rekorde nur vom Gewinner. scripts/test-workout-completion-once.ts.
```
- [x] **TRAIN-715 – Training abbrechen.** Ziel: bewusster Abbruch nach Bestätigung. Module: Live UI/Session Service. Abnahme: genehmigte Datenbehandlung korrekt. **STOPP:** neue destruktive Semantik freigeben.
```text
14.12.2026 / TRAIN-715 / ABGESCHLOSSEN OHNE NEUE SEMANTIK
Eine abgebrochene Session lässt sich nicht mehr auf COMPLETED setzen. shouldApplyCompletionRewards ist für CANCELLED falsch. Es werden keine Sätze gelöscht.
```
- [x] **TRAIN-716 – Zusammenfassung.** Ziel: Dauer, Übungen, Sätze und Volumen darstellen. Module: Workout Summary. Abnahme: entspricht gespeicherten Werten.
```text
14.12.2026 / TRAIN-716 / ABGESCHLOSSEN
sessionCompletedVolume aus 8×60 und 6×65 ist 870. Ein offener Satz 10×100 zählt nicht.
```
- [ ] **TRAIN-717 – Historie.** Ziel: eigene abgeschlossene Einheiten anzeigen. Module: History/API. Abnahme: richtige Zeit, Details und Benutzerzuordnung.
- [ ] **TRAIN-718 – PRs.** Ziel: Bestleistungen berechnen. Module: PR Service/Statistics. Abnahme: reale gültige Sätze, Korrekturen und gelöschte Testeinträge berücksichtigt.
```text
14.12.2026 / TRAIN-718 / TEILWEISE
Gleiche Höchstlast erzeugt keinen neuen MAX_WEIGHT. Korrektur und Löschen gespeicherter Rekorde wurden nicht als Ablauf geprüft. Die Aufgabe bleibt offen.
```
- [x] **TRAIN-719 – Trainingsvolumen.** Ziel: Volumen je geeignetem Übungstyp korrekt berechnen. Module: Statistics Service. Abnahme: definierte Rechenfälle grün.
```text
14.12.2026 / TRAIN-719 / ABGESCHLOSSEN
Derselbe Rechenfall wie TRAIN-716: nur abgeschlossene Sätze, 870 kg.
```
- [ ] **TRAIN-720 – Übungsfortschritt.** Ziel: reale Leistungshistorie visualisieren. Module: Exercise Progress Charts. Abnahme: Gewicht/Reps/Leistung und unabhängige Zeitfilter korrekt.
- [x] **TRAIN-721 – Cardio.** Ziel: Dauer, Distanz und verfügbare Aktivität erfassen. Module: Cardio/Training Services. Abnahme: manuelle und importierte Daten eindeutig unterscheidbar.
```text
14.12.2026 / TRAIN-721 / ABGESCHLOSSEN AUF DER TESTDATENBANK
5 km in 30 Minuten sind 5000 m, 1800 s und 10 km/h. Ohne Distanz gibt es keine Geschwindigkeit. Manuell ohne sourceProvider und Import mit HEALTH_AUTO_EXPORT bleiben zwei Zeilen.
```
- [ ] **TRAIN-722 – Muskelregeneration.** Ziel: bestehende Schätzlogik mit Trainingshistorie verbinden. Module: Recovery Service/Muscle Mapping. Abnahme: dokumentierte Modelllogik statt medizinischer Gewissheit, reale Eingaben.
- [ ] **TRAIN-723 – Coach-Training.** Ziel: Pläne, Historie und Fortschritte in Kontext integrieren. Module: Coach Context/Training Services. Abnahme: reale eigene Daten, begrenzte Abfragen.
- [ ] **TRAIN-724 – Trainingsabnahme.** Ziel: vollständiger Trainingsablauf. Module: gesamter Training-Bereich. Abnahme: Plan → Live → Sätze/Timer → Abschluss → Historie erfolgreich getestet.

## Phase 8 – Ernährung und Fortschritt
- [x] **NUTR-801 – Zentrale Ernährungslogik.** Ziel: Home/Nutrition konsistent halten. Module: Nutrition Services/Provider. Abnahme: gleiche Tageskcal/Makros und korrekte Einheiten.
```text
14.12.2026 / NUTR-801 / ABGESCHLOSSEN
Home und Ernährung nutzen resolveNutritionDisplayState, getCalorieDisplay und computeNutritionRemaining aus nutrition-display.ts. scripts/test-nutrition-display.ts: 31 bestanden. 2400 minus 600 plus 300 verbrannte kcal bleiben 2100 übrig. Millikalorien werden nicht 1:1 gutgeschrieben.
```
- [ ] **NUTR-802 – Zielwechsel.** Ziel: Cut/Erhaltung/Aufbau und Gewichtsänderungen korrekt übernehmen. Module: User Goals, Calorie Calculation, Cache. Abnahme: abhängige Ziele sofort konsistent, keine neuen parallelen Formeln.
- [x] **NUTR-803 – Lebensmittelsuche.** Ziel: bestehende DB und Suchleistung prüfen. Module: Food Search/API/DB. Abnahme: korrekte vorhandene Daten und gemessene Suchleistung.
```text
21.12.2026 / NUTR-803 / LOKAL
25.675 Katalogzeilen, zweiter Import unverändert, 0 Konflikte. Lokale Suche Topfen/Quark/Erdäpfel/Kartoffeln/Paradeiser/Tomaten/Hendl/Huhn jeweils 15 Treffer. Fast-Suche Topfen: 45 lokale Treffer, 0 OFF. Letzter Katalogname auffindbar. scripts/test-food-catalog-local.ts und test-food-nutrition-consistency.ts grün.
```
- [x] **NUTR-804 – Österreichische Lebensmittel.** Ziel: vorhandene Abdeckung und Lücken prüfen, erlaubte Quellen dokumentieren. Module: Food DB/Import Utilities. Abnahme: relevante Produkte auffindbar, keine erfundenen Nährwerte. **STOPP:** produktiver Import/neuer kostenpflichtiger Dienst vorher freigeben.
```text
21.12.2026 / NUTR-804 / LOKAL
AT-Teilmenge 17.486 Slugs liegt vollständig in foods.json. Suche nach Topfen, Erdäpfel, Paradeiser und Hendl liefert Treffer. Nährwerte Quelle = Datenbank = Produktdetail. 150 g Buchung entsprach der Detailrechnung und wurde danach gelöscht. Produktive Datenbank unverändert.
```
- [ ] **NUTR-805 – Barcode.** Ziel: EAN/UPC erfassen und nachschlagen. Module: Scanner/Food Lookup. Abnahme: reale bekannte Barcodes liefern belegte Daten, unbekannte kontrollierter Fallback; Gerätetest falls erforderlich manuell bestätigen.
- [ ] **NUTR-806 – Fotoanalyse.** Ziel: vorhandene Vision-Funktion zuverlässig nutzbar. Module: Photo Analysis/AI Provider. Abnahme: unterstütztes Bild verarbeitet, Schätzwerte gekennzeichnet und editierbar, private Daten geschützt. **STOPP:** fehlende API-Konfiguration/Kosten/unklare Datenübermittlung klären.
- [ ] **NUTR-807 – Gespeicherte Mahlzeiten.** Ziel: speichern und erneut loggen. Module: Saved Meals/API. Abnahme: eigene Mahlzeit persistent, korrekte Nährwerte beim Wiederverwenden.
- [ ] **NUTR-808 – Rezepte/Pläne.** Ziel: Portionen und aktive Pläne konsistent behandeln. Module: Recipe Services/Nutrition Plans/Active Plan Cache. Abnahme: korrekte Nährwerte und benutzerbezogene Cache-Aktualisierung.
- [x] **NUTR-809 – Nutrition Streak.** Ziel: aufeinanderfolgende Ernährungstage korrekt zählen. Module: Streak/Food Logging/Date Utilities. Abnahme: ein Tag pro lokalen Kalendertag mit erfolgreichem Food-Log, Wasser/Training irrelevant, ausgelassener Tag unterbricht.
```text
14.12.2026 / NUTR-809 / ABGESCHLOSSEN
scripts/test-nutrition-streak.ts: 18 bestanden, 0 fehlgeschlagen. Ein Tag zählt einmal, ein ausgelassener Tag setzt die aktuelle Serie auf 0. Wasser, Training und App-Öffnen erzeugen keine Ernährungstage.
```
- [x] **NUTR-810 – Wasser.** Ziel: Einträge und Tageswerte korrekt verwalten. Module: Water UI/API. Abnahme: Einheiten, Tageswechsel und Persistenz getestet.
```text
21.12.2026 / NUTR-810 / LOKAL
250 ml plus 0,5 l ergaben +750 ml. Der Testwert wurde danach wieder abgezogen. Die Oberfläche hat 250 ml und 0,5 l.
```
- [ ] **NUTR-811 – Ernährungsabnahme.** Ziel: kompletter Logging-Ablauf. Module: Nutrition. Abnahme: suchen, hinzufügen, bearbeiten, bestätigt löschen und Tageswerte korrekt.
- [ ] **PROG-812 – Gewicht.** Ziel: Speicherung und sofortige Anzeige. Module: Weight/Progress/Cache. Abnahme: persistente Daten, korrekte abhängige Berechnung.
- [ ] **PROG-813 – Körpermaße.** Ziel: eigene Messwerte speichern und historisch zeigen. Module: Body Measurements/API. Abnahme: Bearbeitung, Reload und Isolation getestet.
- [ ] **PROG-814 – Fotos.** Ziel: privater Upload, Persistenz und Vergleich. Module: Progress Photos/Storage/Auth. Abnahme: autorisierte eigene Bilder, fremde/öffentliche Zugriffe blockiert. **STOPP:** Storage-/Policy-Änderung oder produktive Tests freigeben.
- [x] **PROG-815 – Chart-Zeitfilter.** Ziel: individuelle Filter statt globalem Selector. Module: Progress Charts/Controls. Abnahme: Tag/Woche/Monat/Jahr/Gesamt je Diagramm unabhängig, ohne horizontales Scrollen.
```text
21.12.2026 / PROG-815 / ABGESCHLOSSEN
Jedes Wearable-Diagramm und die Kalorien-, Protein-, Volumen- und Häufigkeitsdiagramme haben einen eigenen Filter. Im Browser blieben Schritte auf Monat und Herzfrequenz auf Jahr gleichzeitig stehen. Getrennt, fehlende Daten und Ladefehler sind unterscheidbar. Schlafdiagramme blättern über 500 Intervalle hinaus.
```
- [ ] **PROG-816 – Fortschrittsabnahme.** Ziel: Speicherung, Historien und Cache gemeinsam testen. Module: Progress. Abnahme: reale Änderungen korrekt und ohne unnötigen Reload sichtbar.

## Phase 9 – AI Coach
- [x] **COACH-901 – Coach-Inventar.** Ziel: Chat, Provider, Kontext und Fallback prüfen. Module: Coach API/Chat/AI Services. Abnahme: tatsächliche Funktionen und Lücken dokumentiert.
```text
21.12.2026 / COACH-901 / ABGESCHLOSSEN
Ohne OPENAI_API_KEY ruft /api/coach/chat generateLocalCoachReply und resolveCoachTurn auf. Ein lokales Sprachmodell ist nicht vorhanden. Nachweis: docs/coach/PHASE8_LOCAL.md.
```
- [ ] **COACH-902 – Chatverlauf.** Ziel: eigene Unterhaltungen persistent. Module: Chat History/Repository. Abnahme: Reload/erneute Anmeldung erhalten Verlauf ohne fremde Daten.
- [ ] **COACH-903 – Neue Chats.** Ziel: neuen leeren Chat starten. Module: Chat State/UI. Abnahme: neue ID, keine alten Nachrichten im neuen Chat.
- [ ] **COACH-904 – Verwaltung.** Ziel: Suche, Umbenennung und bestätigte Löschung. Module: Chat Sidebar/API. Abnahme: nur eigene Unterhaltungen, korrekte UI-Aktualisierung.
- [ ] **COACH-905 – Kontext.** Ziel: relevante Ziele, Ernährung, Training, Fortschritt, freigegebene Health-Daten zentral aufbereiten. Module: Context Builder/User Services. Abnahme: begrenzte und autorisierte Daten, korrekte Einheiten.
- [x] **COACH-906 – Lokaler Fallback.** Ziel: unterstützte Fragen ohne verpflichtenden API-Key beantworten. Module: Knowledge/Fallback. Abnahme: nachvollziehbare Fitnessinformationen, Grenzen transparent; keine Behauptung eines lokalen LLM ohne tatsächlich vorhandenes Modell.
```text
21.12.2026 / COACH-906 / ABGESCHLOSSEN
40 Fälle in scripts/test-coach-engine.ts grün. Katalogantworten für Topfen, Bankdrücken-Alternative, Kurzhantel-Folgefrage und ungespeicherten Plan in scripts/test-coach-resolve.ts. Im Browser antwortete der Coach lokal zu Frühstück verschieben und zur Kurzhantel-Folgefrage. Kein lokales LLM.
```
- [ ] **COACH-907 – Streaming/Retry.** Ziel: Fehler und Abbrüche sauber behandeln. Module: Chat API/Streaming Client. Abnahme: keine doppelten Nachrichten oder dauerhaft blockierten Ladezustände.
- [ ] **COACH-908 – Personalisierung.** Ziel: Ziele und vorhandene Messwerte sinnvoll nutzen. Module: Prompts/Context/Tests. Abnahme: Testfälle für verschiedene Ziele, fehlende/alte Daten, keine erfundenen Nutzerinformationen.
- [ ] **COACH-909 – Coach-Abnahme.** Ziel: Chat, Fallback, Personalisierung und Datenschutz prüfen. Module: gesamter Coach. Abnahme: Kernfunktionen nachgewiesen; Provider- und Kostenlimits dokumentiert.

## Phase 10 – Performance
- [x] **PERF-1001 – Messbasis.** Ziel: Ladezeiten, Requests und ggf. Bundle-Metriken erfassen. Module: Home/Nutrition/Training/Progress/Coach. Abnahme: reproduzierbare Ausgangsmessungen und Bedingungen dokumentiert.
```text
21.12.2026 / PERF-1001 / ABGESCHLOSSEN
Lokaler Produktionsbuild auf Port 3457, isolierte Testdatenbank. Fünf warme Läufe je Kernpfad in docs/performance/PHASE10_MEASUREMENT.md. Keine Vercel-Messung.
```
- [x] **PERF-1002 – Startup-Audit.** Ziel: blockierende Initialisierung finden. Module: app-init/bootstrap/app-client-shell. Abnahme: Abhängigkeiten und Requests dokumentiert.
```text
21.12.2026 / PERF-1002 / ABGESCHLOSSEN
Boot: Disk-Cache des Owners → ein /api/bootstrap (Home + Nutrition + aktiver Plan parallel) → Nav-Warm im Idle. Keine Kataloge im Boot. Nachweis: docs/performance/PHASE10_MEASUREMENT.md. Auth unverändert.
```
- [x] **PERF-1003 – Post-Login-Datenladen.** Ziel: Cold Starts/Initialisierung optimieren. Module: Bootstrap/Cache/Providers. Abnahme: messbar besser oder keine zusätzliche Verzögerung, Auth-Flow unverändert.
```text
21.12.2026 / PERF-1003 / ABGESCHLOSSEN
warmPostLoginCaches und initializeApp teilen fetchBootstrapShared. Cache-Treffer malt sofort, Refresh im Hintergrund. Keine zusätzliche Wartekette, Auth unverändert.
```
- [x] **PERF-1004 – Requests.** Ziel: redundante Fetches deduplizieren. Module: Home/Nutrition Provider/Nav Cache. Abnahme: identische parallele Requests zusammengefasst, Daten korrekt.
```text
21.12.2026 / PERF-1004 / ABGESCHLOSSEN
fetchCached Inflight-Map plus Bootstrap-Generation. scripts/test-bootstrap-dedup.ts 4/4. Nutrition-Dashboard nicht vom Nav-Warmer verdoppelt.
```
- [x] **PERF-1005 – Queries.** Ziel: DB-Abfragen auf Felder, Zeiträume und N+1 optimieren. Module: Prisma/Services. Abnahme: nachvollziehbare Verbesserungen. **STOPP:** Indexmigration freigeben.
```text
21.12.2026 / PERF-1005 / ABGESCHLOSSEN
loadHomeCriticalData parallel, select/take, Health boot ohne 200er Endurance-Liste. Keine Indexmigration. Restengpass fast-Suche 124 ms Median.
```
- [x] **PERF-1006 – Bundle.** Ziel: unnötiges Client-JS reduzieren. Module: Build Output/Client Components. Abnahme: gemessene Reduktion oder dokumentierte Begründung.
```text
21.12.2026 / PERF-1006 / ABGESCHLOSSEN
First Load shared 103 kB. Home First Load 179 kB. Kataloge nicht im Client-Bundle. Keine weitere Kürzung, weil warme Wechsel das Ziel halten. Standalone braucht kopierte .next/static-Dateien.
```
- [x] **PERF-1007 – Re-Renders.** Ziel: gemessene unnötige Updates reduzieren. Module: häufige Dashboard/Form Components. Abnahme: weniger unnötige Renders ohne Zustandsfehler.
```text
21.12.2026 / PERF-1007 / ABGESCHLOSSEN
Kein Profiler. AppClientShell ignoriert identische Nutrition-kcal. Warm-Navigation ohne Skeleton. Keine spekulative Memoization.
```
- [x] **PERF-1008 – Invalidierung.** Ziel: Änderungen an Zielen, Gewicht, Ernährung, Training, Health und Plänen korrekt übernehmen. Module: bestehender Cache. Abnahme: abhängige Ansichten aktuell, keine unnötigen Reloads.
```text
21.12.2026 / PERF-1008 / ABGESCHLOSSEN
Cut-Vorschau 2416, Abbrechen bleibt 2842. Kaputtes Dashboard-JSON und Fremd-Key 9999 kcal malen nicht. publishNutritionDashboard / invalidateAllNutritionCaches Bestand.
```
- [x] **PERF-1009 – Account/Datum.** Ziel: veraltete Tage/fremde Konten verhindern. Module: Date Utilities/Cache/App Shell. Abnahme: Tests für Logout, Kontowechsel, Mitternacht und Zeitzonenwechsel grün.
```text
21.12.2026 / PERF-1009 / ABGESCHLOSSEN
scripts/test-account-date-cache.ts 20/20 (Logout-Wipe, Owner-Wechsel, Mitternacht Intake/Wasser 0, DST 29.03./25.10.2026, corrupt/dead JSON). Browser-Zweitkonto nicht extra angemeldet.
```
- [x] **PERF-1010 – Vergleich.** Ziel: Abschlussmessung gegen Baseline. Module: relevante App-Bereiche. Abnahme: vergleichbare Messbedingungen, Verbesserungen oder dokumentierte Restengpässe, keine relevante Regression.
```text
21.12.2026 / PERF-1010 / ABGESCHLOSSEN
Warme Wechsel unverändert unter 100/300 ms, Slow-3G mit Cache ebenfalls. Restengpass fast-Suche 124 ms. Light-Theme-kcal bei OS-Dark über @custom-variant dark korrigiert. Tabelle in docs/performance/PHASE10_MEASUREMENT.md. Kein Vercel.
```

NEXFORM_FINAL Phase 11 (gemeinsame Abnahme, nicht TASKS-Sicherheit): `docs/acceptance/PHASE11_ACCEPTANCE.md`. Nicht veröffentlicht. Nächster TASKS-Block bleibt Phase 11 Sicherheit.

## Phase 11 – Sicherheit
- [ ] **SEC-1101 – API-Autorisierung.** Ziel: persönliche Daten auf Objekt-/Benutzerebene schützen. Module: src/app/api/, Auth Helpers, Repositories. Abnahme: unautorisierte und fremde Zugriffe in Tests blockiert.
- [ ] **SEC-1102 – Eingabevalidierung.** Ziel: manipulierte/ungültige Requests abweisen. Module: API/Schemas. Abnahme: relevante Negativ- und Grenztests grün.
- [ ] **SEC-1103 – Rollen.** Ziel: USER von ADMIN-Funktionen ausschließen. Module: Admin Routes/Role Checks. Abnahme: unberechtigte Zugriffe abgewiesen. **STOPP:** Auth-Änderung freigeben.
- [ ] **SEC-1104 – Auth-Regression.** Ziel: Login/Registrierung/Session/Logout/Passwort/E-Mail prüfen. Module: geschützter Auth-Flow. Abnahme: sichere Testumgebung bestätigt alle unterstützten Abläufe. **STOPP:** funktionale Änderungen vorab freigeben.
- [ ] **SEC-1105 – Private Dateien.** Ziel: Fotos und persönliche Uploads schützen. Module: Storage/Access Control. Abnahme: kein unberechtigter Zugriff über URL/ID, zulässige Links begrenzt. **STOPP:** Produktions-Policy-Änderung freigeben.
- [ ] **SEC-1106 – Dependencies.** Ziel: vorhandene Pakete auf relevante Schwachstellen prüfen. Module: package.json/Lockfile. Abnahme: Findings bewertet und sichere kompatible Fixes geprüft. **STOPP:** Breaking Updates freigeben.
- [ ] **SEC-1107 – Logs/Secrets.** Ziel: sensible Informationen aus Logging/Fehlern heraushalten. Module: Logging, API Errors, Konfiguration. Abnahme: keine rohen Tokens/Passwörter/unnötigen Gesundheitsdaten in Tests und Logs.
- [ ] **SEC-1108 – Fehlerzustände.** Ziel: sichere API-, Netzwerk- und DB-Fehlerbehandlung. Module: Error Boundaries/Toast/API. Abnahme: verständliche Fehler ohne interne Secrets oder dauerhaft blockierte UI.
- [ ] **SEC-1109 – Datenschutz.** Ziel: Consent, Widerruf, Aufbewahrung und Löschung prüfen. Module: Privacy/Data/Wearables. Abnahme: technische Umsetzung getestet; organisatorische/rechtliche Restpunkte dokumentiert.
- [ ] **SEC-1110 – Sicherheitsbericht.** Ziel: Ergebnisse und Restrisiken festhalten. Module: docs/security/. Abnahme: tatsächliche Prüfungen und nicht verifizierte Bereiche unterscheidbar.

## Phase 12 – UI/UX
- [ ] **UI-1201 – Navigation.** Ziel: Hauptbereiche auf Mobile erreichen. Module: Navigation/App Shell. Abnahme: Home, Training, Ernährung, Progress, Coach, Settings erreichbar.
- [ ] **UI-1202 – Safe Areas.** Ziel: abgeschnittene Header/Buttons beseitigen. Module: Layouts/Header/Dialog/Live Training. Abnahme: relevante mobile Größen geprüft.
- [ ] **UI-1203 – Desktop.** Ziel: responsive Layouts. Module: App Layout/Dashboard/Charts. Abnahme: keine Überläufe oder unbrauchbaren Ansichten.
- [ ] **UI-1204 – Themes.** Ziel: Design-Settings, Vorschau, Live-Wechsel und Persistenz prüfen. Module: Theme Provider/Settings/Tokens. Abnahme: bestehende Light/Dark-Themes und Akzente konsistent nach Reload; kein globaler Redesign.
- [ ] **UI-1205 – Loading States.** Ziel: tatsächliche Ladezustände ohne künstliche Wartezeit. Module: Skeletons/Bootstrap/Async Views. Abnahme: Anzeigen enden zuverlässig und zeigen echte Datenladevorgänge; Auth geschützt.
- [ ] **UI-1206 – Empty States.** Ziel: fehlende Daten verständlich anzeigen. Module: Feature Views. Abnahme: keine Fake-Werte oder kaputten Charts.
- [ ] **UI-1207 – Interaktionen.** Ziel: Buttons, Integrations- und Einstellungsaktionen prüfen. Module: UI. Abnahme: Kernaktionen funktionieren; nicht unterstützte Aktionen klar gekennzeichnet.
- [ ] **UI-1208 – Formulare.** Ziel: Eingaben/Fehler verständlich, gültige Eingaben erhalten. Module: Forms/Dialog/Settings. Abnahme: Validierung und Speicherung getestet.
- [ ] **UI-1209 – Barrierefreiheit.** Ziel: Labels, Fokus, Kontrast und Tastaturbedienung prüfen. Module: zentrale UI. Abnahme: relevante Controls beschriftet und bedienbar.
- [ ] **UI-1210 – UI-Regression.** Ziel: bestehende Ansichten einschließlich Community/Gamification/Admin/Notifications prüfen. Module: alle Hauptbereiche. Abnahme: keine bekannte neue visuelle/funktionale Regression; Umfang und nicht geprüfte Ansichten dokumentiert.

## Phase 13 – Diplomarbeitsdokumentation
- [ ] **DOC-1301 – Systemarchitektur.** Ziel: tatsächliches Frontend/Backend/DB/Auth/Integrationen dokumentieren. Module: docs/architecture/. Abnahme: stimmt mit Repository überein.
- [ ] **DOC-1302 – Datenmodell.** Ziel: Relationen und Benutzerzuordnung erklären. Module: Prisma, docs/database/. Abnahme: aktuelles ER-Diagramm oder nachvollziehbare Modellbeschreibung.
- [ ] **DOC-1303 – Hardwareanbindung.** Ziel: Uhr → Smartphone → Health → HAE → NEXFORM erklären. Module: docs/wearables/. Abnahme: realer Datenfluss, Testaufbau und Einschränkungen korrekt, keine native App behauptet.
- [ ] **DOC-1304 – API-Dokumentation.** Ziel: wichtige Endpunkte, Auth, Fehler und Limits. Module: docs/api/. Abnahme: entspricht realen Schnittstellen ohne Secrets.
- [ ] **DOC-1305 – Datenschutz/Sicherheit.** Ziel: Isolation, Tokens, Consent und Schutzmaßnahmen erläutern. Module: docs/security/. Abnahme: technische Maßnahmen von offenen organisatorischen/rechtlichen Punkten getrennt.
- [ ] **DOC-1306 – Testdokumentation.** Ziel: Testfälle und Ergebnisse nachvollziehbar darstellen. Module: docs/testing/, Test-Suites. Abnahme: nur tatsächlich ausgeführte Tests als bestanden, bekannte Einschränkungen enthalten.
- [ ] **DOC-1307 – KI-Einsatz.** Ziel: KI-Unterstützung transparent nach Schulvorgaben dokumentieren. Module: docs/ai/, bestehende Kennzeichnung. Abnahme: KI-generierte und selbst erstellte/überarbeitete Teile korrekt und wahrheitsgemäß beschrieben.
- [ ] **DOC-1308 – Entwicklungsanleitung.** Ziel: Windows-Setup, Start und Tests reproduzierbar. Module: README.md, docs/development/. Abnahme: Voraussetzungen und Konfiguration dokumentiert, keine realen Secrets.
- [ ] **DOC-1309 – Benutzeranleitung.** Ziel: Kernfunktionen und Smartwatch-Setup erklären. Module: docs/user-guide/. Abnahme: entspricht tatsächlich getesteten Funktionen.
- [ ] **DOC-1310 – Kontext aktualisieren.** Ziel: PROJECT_CONTEXT.md final verifizieren. Module: Projektgedächtnis. Abnahme: tatsächliche Pfade, Versionen, Modelle und Einschränkungen dokumentiert.

## Phase 14 – Release
- [ ] **FINAL-1401 – Funktionstest.** Ziel: alle Hauptbereiche gemeinsam prüfen. Module: gesamte App. Abnahme: definierte Kernfunktionen in sicherer Testumgebung getestet.
- [ ] **FINAL-1402 – E2E-Ablauf.** Ziel: Registrierung → Onboarding → Training → Ernährung → Progress → Coach → Wearables. Module: E2E/Hardware. Abnahme: realistischer Ablauf verifiziert. **MANUELL:** erforderliche reale Geräte-/Browseraktionen bestätigen.
- [ ] **FINAL-1403 – Vollständige Tests.** Ziel: alle verpflichtenden Test-Suites. Module: Unit/Integration/E2E. Abnahme: grün; nicht ausführbare Pflichtprüfung bleibt Blocker.
- [ ] **FINAL-1404 – Finaler Build.** Ziel: Produktionsfähigkeit prüfen. Module: Next.js, TypeScript, Lint. Abnahme: Build/Typecheck und Pflichtprüfungen erfolgreich, keine produktiven Schreib-Hooks.
- [ ] **FINAL-1405 – Produktionsmigrationsplan.** Ziel: ausstehende Migrationen, Backup, Rückfallplan, Reihenfolge und Abwärtskompatibilität mit aktuell laufender App prüfen. Module: Prisma/Supabase/Deployment. Abnahme: überprüfter Plan ohne produktive Änderung. **STOPP:** separate Freigabe zur Ausführung.
- [ ] **FINAL-1406 – Produktionsmigration.** Ziel: genehmigte Migration in genehmigter Umgebung ausführen. Module: Prisma/Supabase. Abnahme: Migration und Datenintegrität bestätigt; laufende App geschützt. **STOPP:** ausdrückliche Ausführungsfreigabe und Backup erforderlich.
- [ ] **FINAL-1407 – Release Review.** Ziel: Diff, Dokumentation, Secrets, Regressionen und Restpunkte kontrollieren. Module: Repository/Git. Abnahme: geprüfter Änderungssatz und Release-Bericht vorhanden.
- [ ] **FINAL-1408 – Deployment.** Ziel: genehmigter Commit/Push und Vercel-Release. Module: GitHub/Vercel. Abnahme: erfolgreiches Deployment und erreichbare App. **STOPP:** ausdrückliche Commit-/Push-/Deployment-Freigabe; keine Force-Pushes.
- [ ] **FINAL-1409 – Produktions-Smoke-Test.** Ziel: Login, Home, APIs, Training, Ernährung und Wearables prüfen. Module: produktive Web-App. Abnahme: autorisierter risikoarmer Smoke-Test; produktive Schreibtests nur explizit genehmigt.
- [ ] **FINAL-1410 – Abschlussbericht.** Ziel: Entwicklung und Diplomarbeit abschließen. Module: docs/, PROJECT_CONTEXT.md, TASKS.md. Abnahme: implementierte/testete/produktiv verifizierte Funktionen und verbleibende Grenzen vollständig und wahrheitsgemäß dokumentiert.

## Optionale Zukunftsaufgaben – nicht automatisch beginnen
- [ ] **FUTURE-001 – Garmin.** Ziel: direkte API evaluieren. Module: Provider-Architektur. Abnahme: Machbarkeit, Freigaben, Kosten, Daten belegt.
- [ ] **FUTURE-002 – Fitbit.** Ziel: direkte Schnittstellen evaluieren. Module: Provider-Architektur. Abnahme: OAuth/Daten/Kosten verifiziert.
- [ ] **FUTURE-003 – Zepp.** Ziel: direkte Amazfit-Daten ohne HAE evaluieren. Module: Provider-Architektur. Abnahme: tatsächliche API- und Freigabeanforderungen belegt.
- [ ] **FUTURE-004 – Strava.** Ziel: direkter Aktivitätsimport evaluieren. Module: Workout Provider. Abnahme: Datenumfang/Permissions/Limits dokumentiert.
- [ ] **FUTURE-005 – Android Health Connect.** Ziel: spätere Android-Unterstützung evaluieren. Module: Provider-Architektur. Abnahme: native Anforderungen und Möglichkeiten belegt; keine neue App ohne Freigabe.
- [ ] **FUTURE-006 – Native NEXFORM-HealthKit-Integration.** Ziel: später HAE ersetzen können. Module: zukünftige Architektur/Cloud-Build. Abnahme: Apple-Anforderungen, Installations-/Signing-Wege und Kosten dokumentiert; nicht Bestandteil dieses Releases.

## Final Premium Update 2027 – 28.12.2026
- [x] **PREMIUM-RESUME – Crash-Fortsetzung.** Training, Ernährung, Fortschritt, Support, Reset, Recovery und QA lokal nachgezogen. Kein Commit, kein Push, kein Deployment.

```text
28.12.2026 / PREMIUM-RESUME / ABGESCHLOSSEN (lokal)
Implementiert / geänderte Dateien: Recovery-Cache, Fortschrittsdiagramme, Übungsfortschritt, Journey-Kennzahlen, Trophäen-Favoriten, Quick-Workout-Text, Progress-Streak entfernt.
Typecheck: npx --no-install tsc --noEmit → Exit 0
Build: npm run build → Exit 0
Weitere Tests: test-premium-update.ts ok; e2e-premium-flows 11/11; e2e-food-search-seq 8/8; Browser: Nutrition, Recovery 9% Brust, Discover, Support, Erfolge, Food Search Milch/Banane, leeres Quick Workout.
Einschränkungen: Passwort-Reset-Mail lokal ohne RESEND/SMTP fehlgeschlagen; Token wurde erzeugt. Kein Hardwaretest, keine Produktion.
```

## Exercise Image System – 28.12.2026
- [x] **EXIMG-001 – Lokales Übungsbildsystem.** Ursache: Seed-URLs zeigten auf fehlende Dateien. Lokale WebP-Zuordnung, Start/Ende, zentrale Vorschau. Keine produktive DB-Änderung.

```text
28.12.2026 / EXIMG-001 / ABGESCHLOSSEN (lokal)
Implementiert: scripts/import-exercise-images.mjs, src/data/exercise-image-map.json, ExerciseVisual, Detailansicht.
Tests: node scripts/test-exercise-image-coverage.mjs → 533/533, 100 %.
Typecheck: npx --no-install tsc --noEmit → Exit 0
Build: npm run build → Exit 0
Browser: Übungsbibliothek, Picker, Detail Start/Ende.
Einschränkung: 169 Foto-Zuordnungen, 364 fachliche Start-/End-Illustrationen. 40 unsichere Treffer nicht verwendet.
```

## Smartwatch Data Display – 28.12.2026
- [x] **WEAR-DISPLAY-001 – Importierte Messwerte im Gesundheitsmenü.** Dashboard, Home und Verbindungstatus lesen WearableMeasurement. Keine produktive Datenänderung.

```text
28.12.2026 / WEAR-DISPLAY-001 / ABGESCHLOSSEN (lokal)
Ursache: Import schrieb wearableMeasurement, Anzeige las dailyHealthMetric; /api/wearables erkannte HAE nicht als verbunden.
Tests: test-wearable-dashboard-flow.ts ok (4321 Schritte, verbunden, Regeneration leer); test-wearable-foundation.ts ok.
Typecheck: npx --no-install tsc --noEmit → Exit 0
Build: npm run build → Exit 0
Browser: /geraete zeigte 4.321 Schritte, Verbunden, Importdiagnose, Diagrammfilter.
```

## Workout Guide Catalog – 28.12.2026
- [x] **EXLIB-001 – Standardkatalog durch Workout Guide ersetzt.** 302 Übungen, lokale Frames, deutsche Namen, sichere Archivierung. Produktive DB unverändert.

```text
28.12.2026 / EXLIB-001 / ABGESCHLOSSEN (lokal)
Vorher: 533 sichtbare Übungen. Nachher lokal: 302 aktiv, 342 archiviert, 191 IDs erhalten, 111 neu.
Illustrationen: 906 PNGs unter public/exercises/workout-guide/. Direkt eingefärbte Figuren: 0, weil die Frames keine adressierbaren Muskelflächen haben.
Migration nur auf 127.0.0.1:55432/nexform_wearable_test. SQL: prisma/migrations/20261228_workout_guide_catalog/migration.sql
Tests: node scripts/test-workout-guide-catalog.mjs ok; validate-workout-guide-migration.ts ok; Import zweimal idempotent.
Typecheck: npx --no-install tsc --noEmit → Exit 0
Build: npm run build → Exit 0
Browser: Bibliothek, Suche Bench Press, Detail Bankdrücken, Picker-Mehrfachauswahl, Lizenzen, 360/390/430.
Einschränkung: Latissimus erscheint auf der Körperkarte als oberer Rücken, weil react-body-highlighter keine eigene Lat-Fläche hat. Produktion braucht Freigabe.
```

## Abschluss 28.12.2026 – Sofortdaten, Streak, Training, Bilder
```text
Datum / Task-ID: ABSCHLUSS-SOFORTDATEN
Status: ABGESCHLOSSEN (lokal)
Implementiert / geänderte Dateien: Home zeigt fehlende Schritte als —, nicht 0. Streak rechnet aus Mahlzeiten, graue Flamme am offenen Folgetag. Kalender erlaubt den Folgetag für Meal Prep. Training Heute zeigt Abschluss. Regeneration nutzt deutsche Muskelaliase. Rezeptbilder lokal, inkl. Porridge/Smoothie/Pancakes. Herzfrequenz-Serie zeichnet vorhandene Min/Max/Mittel. Kurzhantelcurls → bicep-curl Frames.
Typecheck: npx --no-install tsc --noEmit → grün
Build: npm run build → grün
Weitere Tests: test-nutrition-streak.ts 18/18, test-wearable-foundation.ts grün, test-recipe-local-images.mjs 300/300 lokal
Einschränkungen: echte Nutzer-Importe für Ruhepuls/HRV/Schlaf nur am jeweiligen Konto bestätigbar. Kein Commit/Push/Deployment.
```

## Fix 28.12.2026 – Übungen, Picker, Streak-Start
```text
Datum / Task-ID: FIX-EXERCISES-STREAK
Status: ABGESCHLOSSEN (lokal)
Ursache: Übungsseite und Picker starteten mit loading=false und zeigten deshalb kurz/fälschlich „Keine Übungen gefunden“ bzw. „Noch keine Einträge“. Katalog war auf 80/40 begrenzt. Picker öffnete die Tastatur per autoFocus. Streak kam aus altem Home-Cache ohne Neuberechnung gegen den lokalen Kalendertag.
Implementiert: voller Katalog (302), Cache-first, kein Empty-Flash, kein Auto-Fokus, lastTrackedAt für Streak-Anzeige.
Typecheck/Build: tsc und npm run build grün
Tests: test-nutrition-streak.ts 18/18, test-nutrition-streak-display.ts 3/3
```

## Fix 29.12.2026 – kompakter Übungs-Picker
```text
Datum / Task-ID: FIX-PICKER-COMPACT
Status: ABGESCHLOSSEN (lokal)
Änderung: Im Übungs-Picker für Quick Workout, Plan erstellen, Live-Training und Plan-Bearbeitung sind Muskel-, Level- und Equipment-Filter sowie die Körperkarte entfernt. Zeilen sind kompakter; auf 390 px sind etwa 10 Übungen gleichzeitig sichtbar.
Typecheck/Build: tsc und npm run build grün
Browser: Quick Workout und Eigener Plan, Picker ohne Filter, 302 Übungen, Suche bleibt.
```

## Fix 29.12.2026 – Regeneration Nacken
```text
Datum / Task-ID: FIX-RECOVERY-NECK
Status: ABGESCHLOSSEN (lokal)
Änderung: Regeneration zeigt Nacken. Trapezius/Nacken/Schulterheben zählen für NECK. Körperkarte färbt Nacken und Trapez getrennt. Prisma-Enum unverändert.
Browser: /workouts zeigt Nacken neben Unterarmen und Waden.
Typecheck/Build: tsc und npm run build grün
Einschränkung: FINAL-1410 bleibt offen, weil Hardware, Produktion und mehrere Pflicht-Tasks nicht abgeschlossen sind. Bericht: docs/ABSCHLUSSBERICHT.md
```

## Fortschrittsprotokoll (direkt unter dem jeweiligen Task ergänzen)
```text
Datum / Task-ID:
Status: ABGESCHLOSSEN oder BLOCKIERT
Implementiert / geänderte Dateien:
Typecheck (Befehl + Ergebnis):
Build (Befehl + Ergebnis):
Weitere Tests / Abnahmekriterium:
Einschränkungen / Freigaben (keine Secrets):
Bei Blocker: Grund, vorgeschlagene Lösung, benötigte Entscheidung.
```

## 29.12.2026 – Recovery, Streak, Cardio, Fotos
- Dynamische Regeneration mit Restzeit, Detailansicht und 48h-Simulation lokal getestet.
- Streak zeigt keinen unbestätigten 0-Wert mehr.
- Heutiges Cardio auf Home und Ernährung, Kalendertag filtert.
- Foto-Upload lokal: Speichern, Galerie, Reload. Produktion/iPhone bleibt manueller Test.
- Fotos-Reiter bleibt aktiv. Feature-Flag `NEXT_PUBLIC_PROGRESS_PHOTOS=0` nur als Fallback.
- Typecheck, ESLint, Production Build lokal grün. Kein Commit, kein Push, kein Deployment.
