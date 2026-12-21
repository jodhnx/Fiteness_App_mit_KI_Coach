# Phase 10 — lokale Messung

Stand 21.12.2026. Lokaler Produktionsbuild, Standalone-Server `http://localhost:3457`, Datenbank `127.0.0.1:55432/nexform_wearable_test`. Synthetisches Gastkonto nach Onboarding. Keine Vercel-Messung.

Eine Phase-0-Ausgangsmessung mit denselben Bedingungen lag nicht vor. Die Werte unter **API und Dokumente** sind die erste vergleichbare lokale Produktionsmessung (PERF-1001). Warme Tabwechsel wurden in derselben Sitzung erneut unter emuliertem Slow-3G geprüft, ohne die Fünf-Lauf-Medianreihe zu wiederholen.

## API und Dokumente (PERF-1001)

| Pfad | Läufe | Median | Langsamster | Bytes | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| `/api/bootstrap` warm | 5 | 30 ms | 101 ms | 4477 | 200 |
| `/api/home` warm | 5 | 8 ms | 9 ms | 10569 | 200 |
| `/api/nutrition/dashboard` warm | 5 | 14 ms | 15 ms | 920 | 200 |
| `/api/food/search?fast=1&q=topfen` | 5 | 124 ms | 135 ms | 9246 | 200 |
| `/api/food/search?full=1&q=topfen` nach Cache | 5 | 8 ms | 54 ms | 13910 | 200 |
| `/api/exercises?q=bank&limit=20` | 5 | 9 ms | 10 ms | 17708 | 200 |
| `/home` Dokument warm | 5 | 7 ms | 7 ms | 43249 | 200 |
| `/workouts` Dokument warm | 5 | 6 ms | 7 ms | 59390 | 200 |
| `/nutrition` Dokument warm | 5 | 6 ms | 7 ms | 31000 | 200 |
| `/coach` Dokument warm | 5 | 6 ms | 7 ms | 34276 | 200 |
| `/progress` Dokument warm | 5 | 6 ms | 6 ms | 37313 | 200 |

## Warme Tabwechsel, gültiger Cache

Arbeitsziel: Reaktion unter 100 ms, nutzbarer Inhalt unter 300 ms. Skeleton zählt nicht.

| Wechsel | Median Reaktion | Langsamste Reaktion | Median nutzbar | Langsamster nutzbar |
| --- | ---: | ---: | ---: | ---: |
| Training | 19 ms | 26 ms | 19 ms | 27 ms |
| Ernährung | 24 ms | 32 ms | 25 ms | 32 ms |
| Coach | 12 ms | 23 ms | 12 ms | 23 ms |
| Fortschritt | 15 ms | 19 ms | 16 ms | 20 ms |
| Home | 16 ms | 18 ms | 16 ms | 18 ms |

Slow-3G (CDP: 400 ms RTT, 50 KB/s, `cellular3g`), ein Lauf je Pfad, gültiger Cache, kein Skeleton:

| Wechsel | Reaktion | Nutzbar |
| --- | ---: | ---: |
| Training | 6 ms | 25 ms |
| Ernährung | 8 ms | 30 ms |
| Coach | 23 ms | 0 ms (Inhalt bereits da) |
| Fortschritt | 12 ms | 28 ms |
| Home | 20 ms | 0 ms (Inhalt bereits da) |

Mit gültigem Cache bleibt der warme Wechsel auch bei langsamer Leitung unter dem Arbeitsziel, weil kein Netz für den ersten Inhalt nötig ist.

## Startup-Audit (PERF-1002)

Kalter Pfad, ein Roundtrip:

1. `SessionCacheGuard` bindet `userId`, bei Fremdbesitzer `clearAllUserClientState`.
2. `AppClientShell` hydratisiert Disk-Cache nur für den bekannten Owner.
3. `initializeApp` → bei Cache-Treffer sofort `applyBootstrapPayload`, danach `fetchBootstrapShared` im Hintergrund.
4. `GET /api/bootstrap?day&tzOffset` lädt `loadHomeCriticalData` und `getActivePlanSummary` parallel. Keine Lebensmittel- oder Übungslisten.
5. Nach Boot: `warmNavDataCaches` (Pläne, Food-History, aktive Session) und `RoutePrefetcher` für die fünf Hauptrouten. Diagramme, Kamera und optionale KI nicht im Boot.

Kein `router.refresh` auf dem Startpfad. Auth-Flow unverändert.

## Post-Login und Requests (PERF-1003, PERF-1004)

`warmPostLoginCaches` und `initializeApp` teilen `fetchBootstrapShared`. `fetchCached` dedupliziert parallele Keys. Nutrition-Dashboard gehört Bootstrap, der Nav-Warmer lädt es nicht erneut.

Tests: `scripts/test-bootstrap-dedup.ts` 4/4.

## Queries (PERF-1005)

`loadHomeCriticalData` parallelisiert Nutrition, Training, Health (`boot: true` überspringt Monatsmetriken und 200 Endurance-Zeilen), User/Profil, Streaks, zwei abgeschlossene Sessions, Gewichtsstart, 28-Tage-Gewicht, letzten PR. `select`/`take` begrenzt. **Keine Indexmigration.**

Restengpass: lokale Lebensmittelsuche `fast=1` Median 124 ms (eine Prisma-Abfrage, bis zu sechs Synonym-ORs gegen 25.675 Zeilen). Keine Verkürzung des Katalogs.

## Bundle (PERF-1006)

Produktionsbuild 21.12.2026, First Load JS shared **103 kB**. Seiten (Route + First Load): Home 20 / 179 kB, Ernährung 19 / 175 kB, Training 13,7 / 167 kB, Coach 10,8 / 135 kB, Fortschritt 20,4 / 184 kB, Übungen 5,9 / 121 kB. Keine 25.000 Lebensmittel und keine Übungsvolltexte im initialen JS. `optimizePackageImports` für lucide-react, recharts, date-fns, Radix. Keine weitere Client-Kürzung, weil warme Wechsel das Ziel halten.

`next start` funktioniert mit `output: standalone` nicht. Messung über `.next/standalone/server.js`. `scripts/start-local-prod-measure.mjs` kopiert `.next/static` und `public` in das Standalone-Verzeichnis.

## Re-Renders (PERF-1007)

Kein React-Profiler-Lauf. `AppClientShell` überspringt Nutrition-Updates bei gleichen kcal-Feldern. Warm-Navigation ohne Skeleton. Keine spekulative Memoization.

## Invalidierung, Account, Datum (PERF-1008, PERF-1009)

- Zielwechsel-Vorschau Cut änderte kcal im Dialog (2842 → 2416); Abbrechen ließ Einstellungen bei Erhaltung / 2842.
- Kaputtes JSON in `nutrition-dashboard` und fremder Owner-Key 9999 kcal: Home nach Reload weiter 2842, kein Absturz, keine Fremddaten.
- `visibilitychange` ohne Ausnahme.
- Tests: `test-account-date-cache.ts` 20/20, `test-cache-isolation.ts` 7/7, `test-instant-restore.ts` 19/19, `test-nutrition-canonical.ts` 29/29, `test-nutrition-active-plan-cache.ts` 9/9, `test-scroll-restore.ts` 18/18, `test-keep-alive-freeze.ts` 6/6.

Mitternacht setzt Intake und Wasser auf 0, behält Ziele. DST-Fenster 29.03.2026 und 25.10.2026 plus Europe/Vienna.

Kontowechsel im Browser (zweites Konto anmelden) wurde nicht als eigener UI-Lauf wiederholt; Logout-Wipe und `bindCacheOwner` sind in den Tests abgedeckt.

## Vergleich (PERF-1010)

| Größe | Vorher (PERF-1001) | Nachher | Änderung |
| --- | --- | --- | --- |
| Warme Tabwechsel | unter 100 / 300 ms | unter 100 / 300 ms, auch Slow-3G | Ziel gehalten, keine Nav-Regression |
| Fast-Suche Topfen | 124 ms Median | unverändert | Restengpass, kein Index |
| First Load shared JS | nicht in PERF-1001 | 103 kB | dokumentiert |
| Light-Theme kcal-Zahl bei OS-Dark | nicht gemessen | weiß auf heller Karte (320 px) | behoben: `@custom-variant dark` an `html.dark` / `data-color-mode` |

Keine künstliche Mindestladezeit. Vercel ungemessen.
