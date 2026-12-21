# Health Auto Export — belegter Vertrag

Quellen, gelesen am 14.12.2026, Workout-Felder erneut am 21.12.2026:

- https://help.healthyapps.dev/en/health-auto-export/automations/rest-api/ (aktualisiert 9.12.2026)
- https://help.healthyapps.dev/en/health-auto-export/export-format/ (aktualisiert 31.10.2026)
- https://help.healthyapps.dev/en/health-auto-export/export-format/health-metrics/ (aktualisiert 31.10.2026)
- https://help.healthyapps.dev/en/health-auto-export/export-format/workouts/ (aktualisiert 21.12.2026)

Das sind Herstellerbeispiele, kein eigener Export von einem NEXFORM-Gerät. Version-2-Workouts brauchen `id`, `name`, `start`, `end` und `duration`. Ohne `id` wird nichts geraten. Version 1 ohne `id` bleibt ungespeichert. Distanz nur in `m`, `km` oder `mi`. Importierte Zeilen liegen in `EnduranceActivity` mit `connectionId`. Manuelle Aktivitäten bleiben unverändert.

## Transport

HTTP POST, JSON, `Content-Type: application/json`. Die App setzt zusätzlich:

| Header | Bedeutung |
|---|---|
| `automation-name` | Name der Automation |
| `automation-id` | Kennung der Automation |
| `automation-aggregation` | Zeitgruppierung |
| `automation-period` | Datumsbereich |
| `session-id` | Kennung dieses Requests |

Authentifizierung ist kein fester Header. Der Nutzer trägt sie selbst ein, zum Beispiel `Authorization: Bearer …`. Token gehören nicht in die URL. Eine Automation exportiert genau einen Datentyp. iOS garantiert keine Hintergrundintervalle. Das Gerät muss zum Lesen entsperrt sein.

## Hülle

```json
{
  "data": {
    "metrics": [],
    "workouts": [],
    "symptoms": [],
    "ecg": [],
    "heartRateNotifications": [],
    "stateOfMind": [],
    "cycleTracking": [],
    "medications": []
  }
}
```

Nur gewählte Arrays sind vorhanden. NEXFORM verarbeitet später `metrics` und `workouts`. Die übrigen Arrays werden nicht medizinisch ausgewertet.

Zeitstempel meist `yyyy-MM-dd HH:mm:ss Z`, Beispiel `2024-02-06 14:30:00 -0800`. Der Offset ist die Quellzone. Nicht als UTC ohne Umrechnung speichern.

## Metriken

Namen in snake_case. Übliche Punkte: `name`, `units`, `data[].qty`, `data[].date`, `data[].source`.

Sonderformen, die nicht wie `qty` aussehen:

- `heart_rate` mit `units: count/min` und `Min`, `Avg`, `Max` statt `qty`
- `sleep_analysis` mit `units: hr`; zusammengefasst als Tagesobjekt mit `totalSleep`, `core`, `deep`, `rem`, `awake`, `asleep`, `sleepStart`, `sleepEnd`; einzeln als Segmente mit `qty` in Stunden und `value` (`Awake`, `Asleep`, `Core`, `REM`, `Deep`, `Unspecified`, `In Bed`)
- `blood_pressure` mit `systolic` und `diastolic` in mmHg

`Summarize Data` entscheidet, ob ein Wert ein Sample oder ein Aggregat ist. Schritte werden summiert, Gewicht gemittelt. Das darf der Adapter nicht selbst noch einmal addieren.

## Schema

Für die üblichen `qty`-Metriken reicht `WearableMeasurement`. Schlafintervalle passen in `WearableSleepSession`. Blutdruck ist kein kanonischer Messwert und wird nicht still in Puls oder einen Ersatzwert geschrieben. `count/min` muss später explizit auf `bpm` abgebildet werden. Dafür ist keine neue Tabelle nötig. Ein Schemawechsel ist für diesen Vertrag nicht erforderlich.