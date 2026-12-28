# Workout-Guide-Katalog – Migration

Stand: 28.12.2026. Produktive Datenbank unverändert.

## Ziel

Aktive Standardbibliothek: 302 Workout-Guide-Übungen.
Historische Zeilen bleiben erhalten und werden archiviert.
Keine CASCADE-Löschung.

## Lokaler Test

Nur `127.0.0.1:55432/nexform_wearable_test`:

```
node scripts/with-local-test-db.mjs npx --no-install prisma migrate deploy
node scripts/with-local-test-db.mjs npx --no-install tsx scripts/migrate-workout-guide-catalog.ts
node scripts/with-local-test-db.mjs npx --no-install tsx scripts/migrate-workout-guide-catalog.ts --apply --local-test
```

Rollback:

```
node scripts/with-local-test-db.mjs npx --no-install tsx scripts/migrate-workout-guide-catalog.ts --rollback --local-test
```

## Produktion (nur nach Freigabe)

1. SQL aus `prisma/migrations/20261228_workout_guide_catalog/migration.sql` anwenden.
2. Matching-Bericht erzeugen, ohne Schreiben.
3. Import erst nach Prüfung des Berichts.

Kein `migrate reset`, kein Force-Reset, keine Datenlöschung.
