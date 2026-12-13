# Wearables — Phase 1 architecture

Health Auto Export is an external iPhone app. It reads data the user shared in Apple Health and can later POST JSON to NEXFORM. NEXFORM does not talk to HealthKit. Background delivery depends on iOS and the Health Auto Export schedule. The exact JSON shape is verified in Phase 2 against the vendor docs and a real export, not guessed here.

## Flow (later)

Amazfit Balance → Zepp → Apple Health → Health Auto Export → NEXFORM API → PostgreSQL.

Apple Watch uses the same path from Apple Health onward.

Transport and origin stay separate:

- Transport: `HEALTH_AUTO_EXPORT`
- Platform: `APPLE_HEALTH`
- Origin device: stored on the row (`deviceName`, e.g. Amazfit Balance)

Enum values for Garmin, Fitbit, Strava, Zepp, and Health Connect exist so a later adapter can plug in. They are not connected.

## What already existed

| Piece | Role |
|---|---|
| `WearableConnection` | One row per user and OAuth/bridge provider, tokens, `lastSyncAt`, `isActive` |
| `DailyHealthMetric` | One merged day per user (steps, sleep hours, HR). Not a sample store |
| `EnduranceActivity` | In-app and previously imported cardio. Unique on user + provider + external id. Left unchanged so imports cannot overwrite manual sessions |
| `HealthSyncRecord` | Coarse dedup keys for the current OAuth sync |
| `HealthSyncPreference` | Which categories a user wants |
| `src/lib/health/*` | Fitbit, Garmin, Google Fit, Polar, COROS, Suunto OAuth when credentials exist. Apple Health / Health Connect only via a companion ingest |
| `nutrition-day.ts` | Local calendar day and UTC storage. Wearable day windows call `localDayRangeUtc` |

OAuth providers are implemented in code and stay disconnected until their client id and secret are set. None of them was retested against a live watch in this phase. Native Apple Health and Health Connect stay `pending_companion` until a real ingest. Strava, Zepp, and Health Auto Export have no client in this phase.

## New tables

`WearableMeasurement` stores one sample or one aggregate. A repeated day total uses the same `deduplicationKey` and updates the row. Samples and a daily total for the same window are not added (`prefer-daily`).

`WearableSleepSession` stores one interval. Duration is `end - start`. The local wake day is the attribution day, so a night that crosses midnight is one session.

`WearableSyncLog` stores counts and an error code. It does not store payloads or tokens. Delete logs older than 90 days in a later job.

Composite foreign keys `(connectionId, userId) → WearableConnection(id, userId)` stop a measurement from naming user B while pointing at user A's connection. Account delete already cascades from `User`.

Disconnect and delete differ:

- Disconnect: set `status = DISCONNECTED`, `disconnectedAt`, `isActive = false`. Rows stay.
- Delete connection: removing the connection row cascades measurements, sleep, and logs.
- Delete account: existing user cascade removes the connection and children.

`healthConsentAt` and `coachConsentAt` are null until a later screen records consent. The coach must not read these rows while `coachConsentAt` is null. This phase sends nothing to an AI provider.

## Units and metrics

Canonical units live in `src/lib/wearables/constants.ts`. `HRV_SDNN` and `HRV_RMSSD` are different metrics. Unknown units throw. Odd but finite physiology (very high HR) is not rejected as "fake"; non-finite and negative values are.

## Time

Instants are UTC. `calendarDayInTimeZone` uses `Intl` (IANA, including Europe/Vienna DST). Local ranges reuse `localDayRangeUtc`.

## Cache

Do not put raw histories in localStorage or the home bootstrap. Later cache keys should be `userId + metric + from + to`, short TTL, dropped on logout, account switch, import, and delete. No cache code was changed in this phase.

## Migration

File: `prisma/migrations/20261213_wearable_foundation/migration.sql`.

Not applied in this phase. When you approve it:

```bash
npx prisma migrate deploy
```

Do not use `migrate reset` or `db push --accept-data-loss`.

## Phase 2 needs

- Official Health Auto Export JSON samples
- A verified ingest route that uses `normalizeMeasurement` and `upsertMeasurementForUser`
- A per-connection secret, stored server-side, never logged
- Consent UI before the first import
