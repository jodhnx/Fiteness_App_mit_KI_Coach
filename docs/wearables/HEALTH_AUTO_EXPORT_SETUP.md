# Health Auto Export einrichten

Diese Anleitung folgt der Herstellerdoku vom 9.12.2026: https://help.healthyapps.dev/en/health-auto-export/automations/rest-api/

NEXFORM liest Apple Health nicht selbst. Die iPhone-App Health Auto Export sendet freigegebene Daten per HTTPS POST. iOS garantiert keine Hintergrundintervalle. Das Gerät muss beim Lesen entsperrt sein. Automatische Exporte können eine kostenpflichtige Funktion der Hersteller-App sein. Die wird hier nicht aktiviert.

## Endpunkt

`POST /api/wearables/import/health-auto-export`

Header:

| Header | Wert |
|---|---|
| `Authorization` | `Bearer <einmalig angezeigtes Token>` |
| `Content-Type` | `application/json` |
| `automation-aggregation` | `minutes`, `hours` oder `day` |

Das Token darf nicht in der URL stehen. Ohne gültige Einwilligung speichert NEXFORM nichts. Ein Widerruf stoppt weitere Importe. `CONNECTED` entsteht erst nach einem tatsächlich gespeicherten Import.

## In der Hersteller-App

1. Export → Automated → New Automation.
2. Ziel REST API, Format JSON, Export Version 2.
3. URL des erreichbaren NEXFORM-Servers, nicht `localhost`, wenn das Telefon ein anderer Rechner ist.
4. Header `Authorization` mit dem Bearer-Token.
5. Datentyp Health Metrics. Pro Automation nur ein Datentyp. Workouts brauchen eine eigene Automation.
6. Summarize Data und die Zeitgruppierung müssen zum Header `automation-aggregation` passen.
7. Mit Run Now prüfen. Danach kann Enabled für den gewünschten Takt gesetzt werden. Das ist kein garantierter Zeitplan.

Die JSON-Form steht in `HEALTH_AUTO_EXPORT_CONTRACT.md`. Ein echter Lauf von der Uhr ist noch nicht erfolgt.

## Prüfprotokoll Hardware

Stand 14.12.2026. Nicht ausgeführt. Testperson, Konto, Kategorien, HTTPS-Ziel und Aufräumplan sind nicht freigegeben.

| Stufe | Ergebnis | Abweichung | Softwarestand |
|---|---|---|---|
| Amazfit/Zepp oder Apple Watch | | | |
| Apple Health | | | |
| Health Auto Export | | | |
| Erster Import | | | |
| Wiederholung | | | |
| Korrektur | | | |
| Hintergrund | | | |