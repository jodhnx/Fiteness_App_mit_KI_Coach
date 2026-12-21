# Produktionsmigrationsplan — nicht ausgeführt

Stand 21.12.2026. Nur lokale Dateien. Keine Verbindung zu Supabase oder Vercel. Kein Backup, kein Deploy.

## Zweck

Vorbereitung für eine spätere, ausdrücklich freigegebene Produktion. Unbekannter Produktionsstand wird nicht geraten. Vor der Ausführung `_prisma_migrations` in der genehmigten Umgebung lesen.

## Lokal vorhandene Migrationen (Reihenfolge im Ordner)

| Ordner | Inhalt kurz | Hinweis |
| --- | --- | --- |
| `0_baseline` | Ausgangsschema | vermutlich historisch in Produktion, nicht annehmen |
| `1_repair_schema_drift` | Drift-Reparatur | nur nach Abgleich |
| `20260917_nutrition_meal_plans` | Ernährungspläne | nur nach Abgleich |
| `20261213_wearable_foundation` | Wearable-Grundlage | auf der Testdatenbank angewendet |
| `20261214_wearable_credentials` | Credential-Hash | Testdatenbank |
| `20261214_wearable_consent_fields` | Consent-Felder | Testdatenbank |
| `20261221_catalog_meta` | ExerciseCatalogMeta, FoodCatalogMeta | Testdatenbank, additiv |
| `20261221_wearable_workout_link` | `EnduranceActivity.connectionId` | Testdatenbank, additiv, ON DELETE SET NULL |

SQL von `20261221_wearable_workout_link`: neue spalte, Unique `(connectionId, externalId)`, Index, FK auf `WearableConnection`. Manuelle Trainings bleiben `connectionId` null. Kein DROP, kein Rewrite bestehender IDs.

## Vorgeschlagene Reihenfolge nach Freigabe

1. Wartungsfenster und Lesereplikat/Backup der Produktionsdatenbank durch die verantwortliche Person.
2. `SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY finished_at` — nur in der genehmigten Umgebung.
3. Fehlende additive Wearable- und Catalog-Migrationen einzeln, nie `migrate reset`, nie `db push --force-reset`.
4. App-Release erst, wenn die laufende Version die neuen Spalten optional lesen kann (`connectionId` null-fähig).
5. Rauchtest Login, Home, Ernährung, ein Wearable-GET ohne Schreibtest, sofern nicht extra genehmigt.
6. Abbruch: unerwartete data-loss-Warnung, abweichender Host, fehlendes Backup.

## Wiederherstellung

Prisma-Down-Migrationen für diese Schritte sind nicht hinterlegt. Rückfall ist Restore des Backups plus vorheriges App-Release. Catalog-Meta-Tabellen können leer bleiben, die App sucht dann ohne Aliase.

## Verträglichkeit

Alte Clients ohne `connectionId` bleiben gültig (null). Catalog-Meta ist Zusatz; `ExerciseLibrary` / `FoodItem` bleiben.

## Nicht Teil dieses Plans

Git-Push, Vercel-Deploy, Env-Änderungen, Indexe außerhalb der genannten Dateien, destruktives SQL.
