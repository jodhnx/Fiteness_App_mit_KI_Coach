# Phase 6 — Nachweisstand

Stand 21.12.2026. Lokale Tests auf `127.0.0.1:55432/nexform_wearable_test`. Kein Hardwaretest. Keine Anbieterregistrierung.

| Plattform | Verbindungsweg | Kategorie | Lokal geprüft | Real bestätigt | Einschränkung | Nächster Schritt |
| --- | --- | --- | --- | --- | --- | --- |
| Amazfit am iPhone | Zepp → Apple Health → Health Auto Export | Workouts v2, soweit freigegeben | Parser, Import, Korrektur, Widerruf, Löschen | Nein | Welche Kategorien Zepp wirklich nach Apple Health schreibt, ist unbestätigt | Freigegebener HTTPS-Test mit Testperson |
| Apple Watch | Apple Health → Health Auto Export | wie oben | gleicher Importvertrag | Nein | iOS garantiert keine Hintergrundintervalle | Gleicher Hardwaretest, eigene Quelle |
| Pixel Watch | Google Health API `https://health.googleapis.com/v4` | noch keine | Adapter bleibt ohne Client geschlossen | Nein | Restricted Scopes, privates Google-Konto, eigene OAuth-App | Freigabe für Client und Testkonto |
| Galaxy Watch | Samsung Health → Health Connect | Schritte, Training, Puls, Schlaf laut Samsung-FAQ | Kein Browser-Lesen, kein Fake-Connect | Nein | Kein belegter Exporter und kein dokumentiertes Dateiformat | Architektur für Android-Vermittler freigeben |
| Amazfit am Android | nicht angeboten | keine | Assistent bietet keinen Weg | Nein | Zepp-Version und Export unbelegt | Erst nach Nachweis der konkreten Version |

Google Fit und die alte Fitbit Web API gelten nicht als Pixel-Watch-Weg. Die Fitbit Web API ist laut Google seit 2.11.2026 abgeschaltet.

Der lokale PC-Port ist kein iPhone-Endpunkt. Ein realer Test braucht HTTPS, isolierte Datenbank und einen Aufräumplan.
