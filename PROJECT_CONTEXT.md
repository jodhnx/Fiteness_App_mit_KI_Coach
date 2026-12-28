# NEXFORM – Projektgedächtnis

Stand: 29.12.2026, Übungs-Picker lädt zuverlässig, Hinzufügen-Button oben, Regeneration mit Unterarmen/Waden, Streak ohne Cache-Flash. Branch `main`. Nichts veröffentlicht. Der Entwickler schätzte den Projektstand zuletzt auf ca. 85 %. Feature-Status bleibt durch die folgenden BASE-Tasks zu verifizieren; bereits fertige Features nicht neu implementieren. TASKS.md verwaltet den Fortschritt; AGENTS.md enthält verbindliche Regeln.

## Produkt und Stack (bestätigt)
NEXFORM ist eine mobile-first Fitness-, Ernährungs- und Gesundheits-Web-App mit personalisiertem AI Coach als HTL-Diplomarbeit. Entwicklung auf Windows mit Cursor, GitHub und Vercel. Keine native App in diesem Release. `apps/companion` ist ein optionales Expo-Gerüst und nicht Teil des Release-Pfads.

Lockfile-Versionen (`package-lock.json`): Next.js **15.5.19**, React **19.1.0**, TypeScript **5.9.3**, Tailwind CSS **4.3.0**, Prisma / `@prisma/client` **7.8.0**, next-auth **5.0.0-beta.31**, Zod **4.4.3**. Weitere Abhängigkeiten aus `package.json`: `@auth/prisma-adapter`, `pg`, `bcryptjs`, `openai` ^6.41, `html5-qrcode`, `recharts`, `date-fns` 4, Radix UI, `sonner`. ESLint 9 mit `eslint.config.mjs`. Tests sind `tsx`-Scripts unter `scripts/`, kein Vitest/Jest.

## Struktur (bestätigt 14.12.2026)
```text
K:/Fitness_App_mit_KI_Coach/
  AGENTS.md  PROJECT_CONTEXT.md  TASKS.md  README.md
  package.json  package-lock.json  tsconfig.json  next.config.ts
  eslint.config.mjs  postcss.config.mjs  prisma.config.ts
  docker-compose.yml  Dockerfile
  prisma/schema.prisma
  prisma/migrations/          # inkl. 20261213_wearable_foundation (Datei, nicht angewendet)
  prisma/seed.ts  seed-foods.ts  seed-exercises.ts  seed-achievements.ts
  public/  scripts/  docs/  src/middleware.ts
  src/app/                    # layout, login, register, onboarding, reset-password, verify-email
  src/app/(app)/              # home, workouts, nutrition, progress, coach, settings, geraete, …
  src/app/api/                # route handlers
  src/components/             # UI, kein src/providers (Provider liegen unter components/providers)
  src/lib/                    # Auth, Cache, Nutrition, Coach, Health, Wearables
  src/hooks/  src/data/  src/types/  src/workers/
```
App-Routen unter `src/app/(app)/`: activities, admin, coach, dashboard, erfolge, gamification, geraete, gesundheit, goals, home, more, nutrition, profile, progress, rezepte, settings, social, wearables, workouts. API-Gruppen unter `src/app/api/`: account, auth, bootstrap, coach, food, health, home, nutrition, profile, progress, recipes, wearables, workouts und weitere.

Cache-Dateien bestätigt: `src/lib/persistent-cache.ts`, `client-cache.ts`, `app-init.ts`, `nav-cache-warmer.ts`, `post-login-cache.ts`, `nutrition-sync.ts`. Shell: `src/components/layout/app-client-shell.tsx`. Prisma-Client: `src/lib/prisma.ts`. Auth: `src/lib/auth.ts`, `src/lib/auth.config.ts`.

Sichere Prüf-Scripts: `npm run lint` (`eslint`), `npx --no-install tsc --noEmit`, `npm run build` (`prisma generate && next build`, kein DB-Write). `npm run db:migrate`, `db:migrate:deploy`, `db:setup`, `photos:migrate:apply` schreiben und sind ohne Freigabe verboten. ESLint ignoriert `node_modules`, `.next`, `_tmp_pdf` und `apps/companion`.

## Source of Truth (BASE-005)
| Bereich | Pfad |
|---|---|
| Auth | `src/lib/auth.ts`, `src/lib/auth.config.ts`, `src/middleware.ts` |
| Session-Logout | `src/lib/auth-logout.ts`, `src/lib/clear-user-client-state.ts` |
| Prisma | `prisma/schema.prisma`, `src/lib/prisma.ts` |
| Kalorien/Makros | `src/lib/calorie-target.ts`, `src/lib/nutrition.ts`, `src/lib/profile-calculations.ts` |
| Ernährungstag | `src/lib/nutrition-day.ts`, `src/lib/nutrition-service.ts`, `src/lib/nutrition-streak.ts` |
| Cache | `src/lib/persistent-cache.ts`, `client-cache.ts`, `app-init.ts`, `nav-cache-warmer.ts`, `post-login-cache.ts` |
| Shell | `src/components/layout/app-client-shell.tsx`, `src/components/layout/app-shell.tsx` |
| Theme | `src/lib/themes.ts` |
| Wearables Phase 1 | `src/lib/wearables/*`, `docs/wearables/PHASE_1_ARCHITECTURE.md` |
| Bestehende OAuth-Health | `src/lib/health/providers/*`, `src/lib/health/provider-availability.ts` |

## Fortsetzung (14.12.2026)
Phase 1 und 2 sowie der Health-Auto-Export-Assistent sind lokal fertig. Isolierte Datenbank: Container `nexform-wearable-test`, Host `127.0.0.1`, Port `55432`, Name `nexform_wearable_test`. `.env` und `.env.local` wurden nicht geändert. Keine produktive Migration. Phase 3 bleibt offen bis zum Hardwaretest.

WEAR-411 löscht importierte Messwerte, Schlaf und Sync-Logs nur für die eigene Verbindung und nur nach der Bestätigung `LÖSCHEN`. Trennen löscht diese Zeilen nicht. Die Verbindung bleibt. `wearables-list` und `health-dashboard` werden invalidiert. Ein neuer Import kann danach neue Zeilen anlegen. WEAR-412 braucht keine Änderung am Account-Flow: die Wearable-Relationen hängen per Cascade am User. Nachweis mit einem synthetischen User auf der Testdatenbank.

Home zeigt importierte Schritte, aktive Energie und den letzten Schlaf. Fehlende Daten bleiben leer, eine echte 0 bleibt 0. Aktive Energie zählt nicht auf das Kalorienziel. Der lokale Tag folgt der IANA-Zone, auch an den Umstellungen am 29.03. und 25.10.2026. Der Fortschritt hat ein eigenes Schrittediagramm mit Tag, Woche, Monat, Jahr und Gesamt. Leere Zeiträume bleiben leer. Gleiche Quellenwerte werden nicht verdoppelt, widersprüchliche Quellen bleiben leer.

WEAR-414 ist offen: die Geräte-Karte umbricht Aktionen (`flex-wrap`) und lange Tokens (`break-all`). Ein angemeldeter Mobile-/Desktop-Lauf wurde nicht gemacht, weil die laufende App die Produktivdatenbank liest. WEAR-415 bleibt offen, bis diese Ansicht geprüft ist.

Letzte Prüfungen: `scripts/test-wearable-foundation.ts` grün, `npx --no-install tsc --noEmit` Exit 0, `npm run build` Exit 0. Kein Git-Push. Die Geräte-, Home- und Fortschrittsseiten wurden nicht in einem angemeldeten Browser geprüft, weil diese Sitzung die Produktivdatenbank lesen würde.

Wearable-Aktivitätskalorien werden nicht zusätzlich zu Schritten, Ausdauer und Krafttraining auf das Tagesrestziel addiert. Die Zielkalorienformel ist unverändert. Der lokale Coach erhält eine freigegebene Kurzfassung mit Zeitraum und Aktualität. Externe Modellaufrufe erhalten diesen Text nicht. Eine lokale App läuft mit Prozessvariablen gegen `127.0.0.1:55432/nexform_wearable_test`. `.env` wurde nicht geändert. Der Health-Check meldet Host `127.0.0.1`, Port `55432`, Modus `local`. Synthetisches Konto: `browser-test@example.test`. Trainingspläne, Sätze, Abschluss und Cardio sind auf der isolierten Testdatenbank geprüft. Zwei parallele Abschlüsse erzeugen eine XP-Zeile und einen Streak-Tag. Eine Planlöschung lässt die abgeschlossene Session und ihre Sätze stehen und leert die Plan- und Tagesverknüpfung. Die Löschroute ist unverändert. Offen im Training: TRAIN-706, TRAIN-708, TRAIN-709, TRAIN-717, TRAIN-718, TRAIN-720, TRAIN-722 bis TRAIN-724. TRAIN-704 bleibt gesperrt.

21.12.2026: Der freigegebene Katalog aus NEXFORM_DATABASE_EXPORT.zip liegt in der isolierten Testdatenbank: 533 Übungen und 25.675 Lebensmittel, jeweils mit Metadaten. Importweg: `scripts/import-nexform-catalog.ts`, Standard ist der Probelauf. Schreiben nur mit `--apply --local-test` gegen `127.0.0.1:55432/nexform_wearable_test`. Die Übungssuche blättert weiter und findet Aliasnamen. Die Lebensmittelsuche nutzt Synonyme und Katalogaliase. Produktive Datenbank unverändert. Browserabnahme des Katalogs steht aus.

21.12.2026: Phase 6 lokal. Geräteassistent auf `/geraete`. Health-Auto-Export-Workouts v2 landen in `EnduranceActivity.connectionId`. Migration `20261221_wearable_workout_link` nur auf der Testdatenbank. Google Health API und Health Connect bleiben ohne belegten Abruf geschlossen. Nachweis: `docs/wearables/PHASE6_EVIDENCE.md`. Kein Hardwaretest.

21.12.2026: Jede Katalogübung hat ein lokales Bild unter `public/exercises`. Die Übungsdetails erscheinen an der geklickten Zeile. Der persönliche Planvorschlag läuft ohne API-Schlüssel über `src/lib/local-plan-builder.ts` und `/api/workouts/plan-preview`. Speichern erfolgt erst nach Bestätigung.

21.12.2026: „Eigener Plan“ war unsichtbar, weil das Vollbild im Tab-Wischbereich abgeschnitten wurde. `FullscreenPage` rendert jetzt über `document.body`. Im Live-Training gibt es RPE, Satznotiz und Übungstausch. Cardio zeigt Tempo nur bei bekannter Distanz. Quick Workout und die Zusammenfassung können als Vorlage gespeichert werden.

21.12.2026: Phase 4 lokal. 25.675 Lebensmittel mit Metadaten in der Testdatenbank. Suche, Barcode mit führender Null und Nährwertkette bis zur Tagesbuchung geprüft. Barcodeabruf liefert nur eigene oder Katalogzeilen. Produktiver Import bleibt gesperrt.

21.12.2026: Phase 5 lokal. Tagebuch kann Einträge auf den nächsten Tag kopieren und verschieben. Mengenänderung liefert den richtigen Tag. 150 g bei 200 kcal/100 g werden 300 kcal, 75 g bleiben 150 kcal und 7,5 g Protein. 1,5 Portionen eines 1.200-kcal-Rezepts mit 4 Portionen ergeben 450 kcal. Wasser 250 ml + 0,5 l = 750 ml.

21.12.2026: Phase 7 lokal. Fortschrittsdiagramme behalten eigene Filter. Schlafserien werden seitenweise geladen. Home zeigt unter den bisherigen Karten den Wochenvergleich und einen Geräte- oder Erholungshinweis. Die obere Home-Ansicht bleibt. Kein Hardwaretest.

21.12.2026: Phase 8 lokal. Der Coach antwortet ohne API-Schlüssel über die lokale Engine. Wissensstand `src/lib/coach-engine/corpus.ts`. Katalogfragen lösen Lebensmittel, Übungen, Rekorde und Pläne auf, ohne ungefragt zu speichern. Kein lokales Sprachmodell.

21.12.2026: Phase 9 lokal. Die Profilbearbeitung zeigt Ziel, kcal und Makros vor dem Speichern. Bei manuellem Makro und Zielwechsel muss zwischen Behalten und Neuberechnen gewählt werden. Fehlgeschlagenes Speichern ändert die angezeigten Sollwerte nicht. Passwort-Reset per Mail bleibt offen, Auth unverändert.

21.12.2026: Phase 10 lokal gemessen. Warme Tabwechsel lagen unter 100 ms Reaktion und unter 300 ms nutzbarem Inhalt. Keine Codeänderung, weil das Arbeitsziel in der lokalen Produktionsmessung gehalten wurde. Nachweis: `docs/performance/PHASE10_MEASUREMENT.md`.

21.12.2026: PERF-1002–1010 abgeschlossen. Startup bleibt ein Bootstrap plus Disk-Cache. Slow-3G mit gültigem Cache hält das Wechselziel. Fast-Suche 124 ms bleibt der Restengpass, ohne Indexmigration. First Load shared 103 kB. Light-Theme-kcal-Zahl war bei OS-Dark weiß; `@custom-variant dark` folgt jetzt `html.dark` / `data-color-mode`. Standalone-Start kopiert `.next/static`. Tests: `scripts/test-account-date-cache.ts` 20/20.

21.12.2026: NEXFORM_FINAL Phase 11 lokal abgenommen, nicht veröffentlicht. Katalog 25.675 Lebensmittel / 533 Übungen. Coach lokal zu RIR. Zielvorschau Cut ohne Speichern. Geräte ohne CONNECTED, kein Hardwaretest. Nachweis: `docs/acceptance/PHASE11_ACCEPTANCE.md`, Migrationsplan `docs/release/PRODUCTION_MIGRATION_PLAN.md`, KI `docs/ai/KI_UNTERSTUETZUNG.md`. TASKS Phase 11 Sicherheit bleibt der nächste Pflichtblock.

23.12.2026: Krafttraining lokal ergänzt. Live-Sätze haben Letztes Mal, kg/lb, Satzart und einen Abschluss-Haken. Aufwärmsätze zählen nicht für Volumen und PRs. Migration `20261223_workout_set_kind` liegt als Datei vor und wurde nicht angewendet, weil die Testdatenbank nicht erreichbar war. Kein Browserlauf.

21.12.2026: Externer Coach hängt an der bestehenden Route `POST /api/coach/chat`, keine zweite Seite. Mit `AI_API_KEY` (sonst `OPENAI_API_KEY`), `AI_BASE_URL` und `AI_MODEL` (Fallback `llama-3.3-70b-versatile`) läuft Tool-Calling über `src/lib/ai/coach-client.ts`. Tools lesen nur Profil, heutige Mahlzeiten, Lebensmittel- und Übungssuche plus deterministische Makrorechnung. Wearable-Text geht nicht an den Provider. Ohne Schlüssel bleibt die lokale Engine. Tageslimit 25 Nachrichten, Wien. Schema unverändert.

## Integrationsstatus (BASE-004, nicht live mit Hardware geprüft)
| Anbieter | Stand |
|---|---|
| Apple Health | Vorbereitet: Bridge-Vertrag und `POST /api/health/ingest`. Keine native App, nicht als verbunden anzeigen ohne Ingest. |
| Health Connect, Samsung Health, Huawei Health, Wear OS | Wie Apple Health: UI/Bridge, Companion fehlt. |
| Fitbit, Garmin, Google Fit, Polar, COROS, Suunto | OAuth-Code vorhanden. Verbindbar nur mit gesetzten Client-Credentials. In dieser Session nicht gegen Anbieter getestet. |
| Health Auto Export | Architektur und Normalisierung. Kein Import-Endpunkt. |
| Zepp, Strava | Nur Enum-Werte. Kein Client. |

## Kernfunktionen und verbindliche fachliche Entscheidungen
| Bereich | Bisher vorhandene oder begonnene Funktionen / Soll-Zustand |
|---|---|
| Auth | Credentials, Google Login, Registrierung, E-Mail-Bestätigung, Passwort-Reset/-Änderung, Logout, JWT, Rollen, Benutzername und Avatar. Geschützter Flow: keine funktionalen Änderungen ohne Freigabe. |
| Onboarding/Profil | Grunddaten, Gewicht, Größe, Alter, Aktivität, Ziel, Trainingstage, Kalorien/Makros. Änderungen sofort in abhängigen Ansichten übernehmen. Registrierung ggf. echter Initialisierungsfortschritt, keine künstliche Wartezeit. |
| Home | Verbleibende kcal bzw. über Ziel, Makros, Gewicht, Schritte, geplantes Training, Tagesplan, Streaks, Coach-Briefing, zentrierter Avatar ohne Duplikat. Zentrale Nutrition-Logik. |
| Training | Pläne, Übungsbibliothek, Trainingstage, Live-Training, Sätze/Gewicht/Wiederholungen, RPE/RIR falls vorhanden, Rest-Timer, PRs, Historie, Cardio, Muskelregeneration. Wichtigstes offenes Feature neben Wearables. |
| Ernährung | Lebensmitteldatenbank zuletzt ca. 21.000 Einträge, Österreich-Produkte, Barcode, Fotoanalyse, Mahlzeiten, Wasser, Rezepte, gespeicherte Mahlzeiten, Ernährungspläne. Vision-Schätzungen kenntlich und editierbar, keine erfundenen Nährwerte. |
| Streak | Mindestens ein erfolgreich geloggtes Lebensmittel pro lokalem Kalendertag zählt einmal; ausgelassener Tag unterbricht, Wasser/Training/App-Öffnung zählen nicht. |
| Fortschritt | Gewicht, Maße, Charts, private Fortschrittsfotos/Vergleich, Trainings-/Ernährungstrends; jedes Diagramm eigener kompakter Filter Tag/Woche/Monat/Jahr/Gesamt ohne horizontales Scrollen. |
| AI Coach | Personalisierter Kontext, Modi, Chat-Historie, neue leere Chats, Suche/Umbenennung/Löschung, Streaming/Retry falls vorhanden, lokale Wissenslogik bei fehlendem API-Key. Lokales Regelsystem nicht als LLM bezeichnen. |
| Einstellungen | Profil, Ziele, Design, Themes/Akzente mit Vorschau und Persistenz, Passwort, Datenschutz, Geräte, Support. |
| Weitere Bereiche | XP, Achievements, Challenges, Community, Benachrichtigungen, Administration. Bestand schützen und reale Funktion prüfen. |

## Design und Performance
Premium Light zuletzt Standard, Dark-Themes und Akzentoptionen; kompakte Premium-Karten, dezente Rahmen, konsistente Typografie, mobile Safe Areas, responsive Desktop-Ansichten. Bestehende UI-/Theme-Architektur erhalten.

Vorhandene Cache-Bausteine laut Projektverlauf: persistent-cache, client-cache, bootstrap, app-init, nav-cache-warmer, app-client-shell, Home Provider, Nutrition Provider; Pfade prüfen. Cache-first mit sofortiger Anzeige gültiger Daten, gezielter Hintergrundaktualisierung und Request-Deduplizierung. Benutzerisolation, Tageswechsel/Zeitzone, Account-Wechsel, Logout und korrekte Invalidierung sind kritisch. Historische Probleme: veraltete Tageswerte, Einheiten mcal/kcal, Cold Starts und Datenladen nach Login, Active-Plan-Cache. Keine parallele Cache-Architektur. Keine vollständige Wearable-Historie im Bootstrap oder Local Storage. Kalorien-/Makrologik zentral, Wearable-Energie nicht doppelt anrechnen.

## Datenmodell und Infrastruktur
Bestehendes Prisma-Schema ist Source of Truth. Fachbereiche: User/Profile/Goals, Foods/Meals/Water, TrainingPlan/Exercise/Workout/Set, Weight/Measurements/Photos, Chats/Settings/Streaks/Achievements/Integrations. Modellnamen sind nicht verifiziert. Alle persönlichen Daten serverseitig autorisiert und einem User zugeordnet. Private Storage-Buckets/Policies für Fotos prüfen. Historisch gab es P1001/DNS-Probleme mit dem direkten Supabase-Host; falls erneut vorhanden, Fehler melden, vorhandene sichere Verbindungsoptionen prüfen, keine Env-Datei oder Connection Strings ändern. Migrationsfreigaben getrennt nach Erstellung, Test und Produktion.

## Smartwatch: genehmigte Architektur
```text
Amazfit Balance → Zepp ─┐
Apple Watch ────────────┴→ Apple Health → Health Auto Export
                                    → NEXFORM HTTPS REST API (Vercel)
                                    → PostgreSQL/Supabase
                                    → Home / Progress / Training / Recovery / Coach
```
Kein Mac, kein Xcode, kein Expo/React Native, keine native NEXFORM-App und kein weiteres Backend. Health Auto Export muss extern installiert und konfiguriert werden. Hintergrundexport kann Premium benötigen und iOS kann ihn verzögern. Nur tatsächlich in Apple Health vorhandene und freigegebene Daten sind exportierbar. Der Browser hat keinen direkten HealthKit-Zugriff. Der externe API-Vertrag, Header und Exportvarianten müssen anhand offizieller Dokumentation und redigierter realer Beispiele verifiziert werden. Direkte Garmin/Fitbit/Strava/Zepp/Health Connect/Samsung-Integrationen sind spätere Optionen, keine Release-Pflicht und keine bestätigte Verfügbarkeit.

### Vorgeschlagene Modelle (vorhandene geeignete Modelle bevorzugen)
| Modell | Inhalt |
|---|---|
| WearableConnection | userId, provider/Transport, Plattform, Status, enabled, displayName, lastSyncAt, lastSyncAttemptAt, Fehlercode, disconnectedAt, Zeitstempel |
| WearableCredential | connectionId, tokenHash, öffentliche Credential-ID, created/expires/revoked/lastUsedAt; keine rohen Tokens |
| WearableMeasurement | userId/connectionId, metricType, value/unit, start/endAt, Quelle/Gerät, externalSampleId, deduplicationKey, Aggregationsart/Granularität, sourceTimezone/Offset, importedAt |
| WearableWorkout | userId/connectionId, externe ID/Identität, Sportart, Beginn/Ende, Dauer s, Distanz m, Energie kcal, Ø/Max-Puls, Quelle/Gerät |
| WearableSleepSession | userId/connectionId, Identität, Schlafintervalle, Wach/Core/Leicht/Tief/REM/unbekannt, Quelle/Gerät |
| WearableSyncLog | userId/connectionId, Beginn/Ende, Status, received/inserted/updated/skipped/invalid, bereinigter Fehlercode, begrenzte Aufbewahrung |
| WearableConsent | userId/connectionId, Kategorien, Zweck, Version, granted/revokedAt, separate KI-Freigabe |
Benutzerisolation auch über geeignete Constraints und zusammengesetzte Relationen, sofern sinnvoll. Indizes für userId + metricType + Zeitraum, Workouts/Schlaf nach Benutzer+Zeit, Verbindung+Identität und Logs. Keine ungeprüfte Migration. Kein unnötiges Rohdatenarchiv.

### Kanonische Messgrößen
| Typ | Einheit |
|---|---|
| STEPS, FLOORS_CLIMBED | count |
| ACTIVE_ENERGY, RESTING_ENERGY | kcal |
| HEART_RATE, RESTING_HEART_RATE | bpm |
| HRV_SDNN, HRV_RMSSD | ms (getrennt) |
| SLEEP_DURATION, EXERCISE_DURATION | s |
| DISTANCE | m |
| BLOOD_OXYGEN, BODY_FAT_PERCENTAGE | % |
| RESPIRATORY_RATE | breaths/min |
| BODY_WEIGHT | kg |
| VO2_MAX | ml/kg/min |
Konvertierungen zentral: km/mi/cm→m, min/h→s, kJ→kcal, lb/g→kg; Verhältnis→% nur bei eindeutiger Einheit. Unbekannte Einheiten, NaN, Infinity, ungültige Intervalle und unzulässige negative Werte ablehnen. Physiologisch auffällige Werte nicht ohne Grund als ungültig einstufen. UTC speichern, bekannte Quellzeitzone erhalten, lokale Tage DST-sicher; keine willkürliche Zeitzonenzuordnung. Kein Summieren von Herzfrequenz; aggregierte/überlappende Daten und einzelne Samples nicht blind addieren. Identität korrigierbarer Aggregate ohne veränderlichen Messwert. Quelle, Gerät, Messmethode und Granularität berücksichtigen.

### Vorgeschlagene Module
`src/lib/wearables/{types,constants,units,validation,normalization,deduplication,aggregation,status,repository,credentials,consent,sync}.ts`, `providers/{provider-interface,health-auto-export}.ts`, `src/app/api/wearables/{connections,credentials,consent,import/health-auto-export,status,metrics,workouts,sleep}/`. Bestehende geeignete Module verwenden; kein Overengineering. Status NOT_CONFIGURED/PENDING/CONNECTED/SYNCING/ERROR/DISCONNECTED bzw. kompatible vorhandene Zustände. CONNECTED erst nach verifiziertem Import. API: Auth/Consent, Limits, Validierung, Normalisierung, idempotente Transaktion, Logs, Cache-Invalidierung. Fehlende Daten nicht als 0 anzeigen. Token gehasht, revokierbar, rotierbar, kein URL-Query. Disconnect, Widerruf und Löschung getrennt; externe KI-Daten nur mit separater Freigabe.

## Roadmap
1. Bestandsaufnahme, Baseline, Phase 1: Architektur/DB/Normalisierung/Tests.
2. Phase 2: tatsächlicher Payload-Vertrag, sichere REST-API und Importpipeline.
3. Phase 3: kontrollierte erste Hardwareübertragung mit genehmigtem Test-Endpunkt und Test-DB.
4. Phase 4: Geräteverwaltung/Einrichtung/Consent/Token/Status/Disconnect/Löschung.
5. Phase 5: Auswertungen, Home, Fortschritt, Training/Recovery, AI Coach und Cache.
6. Phase 6: Hardware-, Sicherheits-, Datenschutz- und Performance-Abnahme.
7. Trainingsmenü fertigstellen; Ernährung/Fortschritt/Coach prüfen; globale Performance, Sicherheit, UI, Dokumentation und Release.

23.12.2026: Eigene Planerstellung läuft als lokaler Entwurf. Übungen können vor dem ersten Speichern per Mehrfachauswahl hinzugefügt werden. `POST /api/workouts/plans` speichert Tage und Übungen transaktional. Trainingsunterseiten haben oben links einen Zurück-Pfeil. Planmenüs rendern per Portal. Coach-Antworten sind standardmäßig kürzer. Fortschrittsfotos brauchen Vorschau und Speichern; Upload-Idempotenz nutzt `clientUploadId`. Sprache und Einheiten liegen in `Profile.locale` und `Profile.unitPrefs`. Migration `20261223_locale_units_photo_idempotency` ist nur angelegt, nicht angewendet. Docker und die Testdatenbank `127.0.0.1:55432` waren nicht erreichbar. `npx --no-install tsc --noEmit` und `npm run build` waren grün.

23.12.2026: Bestehende Kalorienziele bleiben erhalten, auch wenn neue Profilspalten in der Datenbank noch fehlen. Profil-Lesen und Zielwechsel fallen auf die bisherigen Spalten zurück. Schemafehler erscheinen nicht mehr als Ernährungsplan-Fehler. SQL zum Nachziehen der Spalten: `docs/release/supabase-profile-calorie-columns.sql`. Nicht selbst auf Produktion angewendet.

23.12.2026: Zielwechsel und „Neu berechnen“ schreiben bestehende Profile per Update statt Upsert und nur in vorhandene Spalten. Dadurch schlägt das Speichern nicht mehr fehl, wenn Prisma beim Upsert fehlende Default-Spalten einfügen würde. Cache-Sync behält konsumierte Kalorien.

28.12.2026: Gesundheitsdashboard liest importierte Wearable-Messwerte, nicht nur `dailyHealthMetric`. HEALTH_AUTO_EXPORT mit Status CONNECTED gilt als verbundene Smartwatch. Regeneration bleibt leer ohne Schlaf- oder Ruhepulsdaten.

28.12.2026: Übungsbilder liegen lokal unter `public/exercises/images/{slug}/`. Die Seed-Pfade `/exercises/{slug}.jpg` existierten nicht; die API löst Bilder über `src/data/exercise-image-map.json` auf, ohne Datenbankmigration. 533 Übungen, 100 % lokale Vorschaubilder.

28.12.2026: Aktive Standardbibliothek lokal auf 302 Workout-Guide-Übungen umgestellt. Frames liegen unter `public/exercises/workout-guide/`. Alte Standardübungen sind archiviert, IDs bei Treffern erhalten. Migration nur auf `127.0.0.1:55432/nexform_wearable_test`. Produktion unverändert.

28.12.2026: Final Premium Update lokal fortgesetzt. Quick Workout startet ohne Übungen. Recovery zählt nur abgeschlossene Arbeitssätze. Ernährung hat Wochenleiste, keine Plan-CTA. Fortschritt zeigt eigene Diagrammfilter und Übungsfortschritt, ohne Streak-Kachel. Support-Adresse `streitriegl.benjamin@gmail.com`. Passwort-Reset erzeugt Token; Mailversand braucht `RESEND_API_KEY` oder SMTP. Tests nur gegen `127.0.0.1:55432` / `nexform_wearable_test`. Hardware und Produktion nicht verifiziert.

23.12.2026: Nach einem Zielwechsel aktualisiert der Profil-Cache auch `nutritionGoal` und die gespeicherten Kalorien. Einstellungen laden das Profil beim Öffnen neu. Theme und Akzent werden ohne Abhängigkeit von optionalen Locale-Spalten in der Datenbank gespeichert.

## Workflow und Modelle
Manuelle Veröffentlichung nach ausdrücklicher Freigabe: `git status`, gezielt freigegebene Dateien stagen, `git commit -m "..."`, `git push origin main`; Vercel-Integration prüfen. Kein automatischer Push oder Deployment. Empfehlungen basieren auf den zuletzt gezeigten Modelloptionen, nicht Benchmarks: ChatGPT GPT-6.2 High/Extra High für komplexe Prompts; Cursor Agent mit Grok 4.7 High (Alternative Grok 4.6 Extra High Fast). Claude Opus 5.5 war laut Nutzer-Screenshot nicht im Wochenkontingent enthalten. Context möglichst sinnvoll groß, Auto aus bei expliziter Auswahl. Kein automatischer Credit-Kauf. Agent-Sessions sind begrenzt; TASKS.md ermöglicht Wiederaufnahme.
