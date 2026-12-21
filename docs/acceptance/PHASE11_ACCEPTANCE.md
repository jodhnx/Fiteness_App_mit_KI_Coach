# NEXFORM_FINAL Phase 11 — Abnahme

Stand 21.12.2026. Isolierte Testdatenbank `127.0.0.1:55432/nexform_wearable_test`. Lokaler Produktionsbuild auf `http://localhost:3457`. Nichts veröffentlicht. Kein Hardwaretest. Keine produktive Migration.

TASKS.md Phase 11 (Sicherheit SEC-1101ff.) ist ein anderer Block und bleibt offen.

## Kataloge

| Größe | Zahl | Beleg |
| --- | ---: | --- |
| Lebensmittel (userId null) | 25.675 | `scripts/test-food-catalog-local.ts`, `test-catalog-search.ts` |
| FoodCatalogMeta | 25.675 | derselbe Lauf |
| Übungen | 533 | `scripts/count-exercises.ts` |
| Übungsbilder lokal | 533 / 533 | `scripts/count-exercise-images.ts` |
| Konflikte zweiter Import | 0 | Phase-4-Lauf, nicht wiederholt |

Suche Topfen in der Ernährungsmaske: Bio-Schaf-Topfen und weitere Katalogzeilen mit kcal/Makros, UI ~165 ms. `/api/exercises?q=bank&limit=20` Status 200, 20 Treffer, IDs erhalten (Bankdrücken-Varianten).

## Training

Training-Hub: leerer Plan ehrlich, Quick Workout, lokaler KI-Plan, Cardio, History, Records. Regeneration 100 % ohne Sätze. Live-Abschluss, Satz-Timer und Rekordkorrektur in dieser Sitzung nicht neu durchgespielt; belegt in früheren TRAIN-Tests und `scripts/test-workout-metrics.ts` (51/51).

`/workouts/exercises` zeigte einmal die Fehlergrenze, weil ein älterer Standalone-Build ohne kopierte `/_next/static`-Chunks lief. Nach Rebuild plus Kopie in `start-local-prod-measure.mjs` ist das ein Umgebungsfehler, kein fachlicher Katalogfehler.

## Schnelltraining und Cardio

UI-Einstiege vorhanden. Cardio-Tempo nur bei Distanz: Test in `test-workout-metrics.ts`. Vollständiges Quick-Workout-Speichern in dieser Sitzung nicht wiederholt.

## Ernährung

Dashboard: 2.842 kcal übrig, 0 gegessen, Mahlzeiten leer, Wasser 0 / 2,5 L, Buttons 250 ml und 0,5 L. Suche Topfen liefert Katalogprodukte. Home und Ernährung zeigten dieselben 2.842 kcal. Tagebuch-Kopie, Mengenkorrektur und Rezeptportionen sind in Phase 5 belegt, hier nicht neu gebucht.

## Geräte

`/geraete`: Assistent Amazfit/Apple Watch über Health Auto Export. Auswahl allein verbindet nicht. Google Pixel Watch Schritt 1 nennt Google Health API und Workspace-Grenze, Status nicht CONNECTED. Übrige Hersteller „Nicht verfügbar“. Kein realer Import.

## Coach

Neuer Chat, Frage „Was bedeutet RIR?“, Antwort in ~202 ms aus der lokalen Engine, Kennzeichnung „lokalen NEXFORM-Coach-Engine“. Kein OpenAI-Key-Hinweis. `scripts/test-coach-engine.ts` 108/108.

## Einstellungen

Profil Erhaltung 2.842 kcal. Ziel auf Cut im Dialog → Vorschau 2416 kcal. Abbrechen: weiterhin Erhaltung / 2.842. Passwort-Reset per Mail nicht geprüft (kein lokaler Posteingang, Auth unverändert). Abmelden-Button vorhanden, zweites Konto im Browser nicht angemeldet.

## Oberfläche

320, 390 und 768 px: untere Navigation, Guest-Banner, 2.842 kcal lesbar, kein horizontaler Überlauf. 1440 px: Sidebar. Vor dem Dark-Variant-Fix war die große kcal-Zahl bei OS-Dark und App-Light weiß auf weißer Karte; danach `oklch(0.21 …)` auf Light. Übungen nach Rebuild: Bankdrücken inkl. `/exercises/photos/barbell-bench-press.jpg`. Fortschritt: eigene Filter je Diagramm, leere Wearable-Serien. Midnight-Dark auf Fortschritt gesetzt, Flächen dunkel. `scripts/test-themes.ts` 72/72.

## Geschwindigkeit

Siehe `docs/performance/PHASE10_MEASUREMENT.md`. Warme Wechsel halten 100/300 ms, auch Slow-3G mit gültigem Cache.

## Technik

| Prüfung | Ergebnis |
| --- | --- |
| `npx --no-install tsc --noEmit` | Exit 0 |
| `npm run lint` | Exit 0, 33 bestehende Warnings, 0 Errors |
| `npm run build` | Exit 0, First Load shared 103 kB |
| Account/Date-Tests | 20/20 |
| Coach / Nutrition / Workout / Theme | grün, siehe TASKS |

## Offen

- Echte Uhr / Health Auto Export HTTPS
- Produktionsmigrationen nur nach Freigabe
- Passwort-Reset-Mail
- WHO-Zitat nicht neu geladen
- TASKS Phase 11 Sicherheit
- Vercel ungemessen
