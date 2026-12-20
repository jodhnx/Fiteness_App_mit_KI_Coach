# NEXFORM · Startauftrag für Cursor Agent

Arbeite im bestehenden Projekt `K:\Fitness_App_mit_KI_Coach`. Beginne jetzt mit der tatsächlichen Umsetzung. Prüfe, implementiere, teste und dokumentiere die ausführbaren Pflichtaufgaben bis einschließlich Phase 14. Arbeite innerhalb der verfügbaren Sitzung ohne neue Aufforderung weiter. Ein Statusbericht, ein grüner Build und ein Paketwechsel sind Zwischenstände.

## Erster Durchlauf

1. Prüfe den Projektstamm mit `git rev-parse --show-toplevel` und den Ausgangszustand mit `git status --short --branch`. Bewahre alle vorhandenen Änderungen, auch unversionierte Dateien. Bei paralleler Arbeit nie fremde Änderungen überschreiben. Lies zuerst [AGENTS.md](../AGENTS.md), [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md) und [TASKS.md](../TASKS.md). Lies dann [PRUEFUNGEN.md](PRUEFUNGEN.md) und die Dateizuordnung in [PLAN.json](PLAN.json).
2. Gleiche die aktuellen Checkboxen, Nachweise und Sperren mit der Zuordnung ab. Am 14.12.2026 waren 60 von 208 Pflichtaufgaben abgehakt, 148 offen und 6 zusätzliche FUTURE-Aufgaben optional. Das ist eine Momentaufnahme. Verwende nie diese Zahlen als neuen Fortschrittsstand. Öffne nur das jeweils benötigte Fachpaket und dessen betroffene Dateien.
3. Der Kopf von TASKS.md verweist im geprüften Stand noch auf WEAR-205. Dieser Punkt ist weiter unten abgehakt. Korrigiere solche veralteten Wegweiser erst nach aktuellem Abgleich. Ersetze einen veralteten Hinweis am besten durch die Regel zur Auswahl der nächsten offenen Aufgabe. Die Integrationsübersicht in PROJECT_CONTEXT.md und der HAE-Vertrag enthalten ebenfalls veraltete Statusangaben. Erhalte historische Nachweise mit ihrem Datum.
4. Beginne beim ersten tatsächlich offenen Pflichtpunkt. Bei unverändertem Stand ist das WEAR-301. Übernimm bekannte Hardwareblocker nur einmal und nutze Paket 01 zur Vorbereitung. Fehlen die Freigaben weiterhin, prüfe WEAR-414 lokal über Paket 02. Ist auch der angemeldete Browserlauf blockiert, beginne sofort mit Paket 03 und WEAR-503. Prüfe dabei die Anzeigefreigabe vor weiteren Auswertungen. Warte nicht nach der Bestandsaufnahme auf eine Antwort.
5. Leite den Stand aus den aktuellen Dateien und Tests ab. Bereits vorhandene Features erhalten. Die Prüfhinweise sind Beobachtungen aus einer statischen Durchsicht, keine bestätigten Laufzeitfehler. Bei einem belegten Widerspruch zu einem Häkchen den alten Nachweis erhalten und einen verknüpften Korrekturtask samt reproduzierbarem Test anlegen. Neue Pflichtaufgaben ebenfalls berücksichtigen, auch wenn sie in PLAN.json fehlen.

## Arbeitsweise bis zum Ende der Sitzung

- Bearbeite genau eine Pflicht-ID gleichzeitig in der Reihenfolge von TASKS.md. Lies Ziel, betroffene Module, Abhängigkeiten, Prüfkriterien und den jeweiligen Abschnitt. Wähle die kleinste vollständige Lösung. Bei einem Fehler möglichst zuerst einen reproduzierbaren Test erstellen. Implementiere die Korrektur und überprüfe den ursprünglichen Fehler sowie benachbarte Funktionen.
- Wenn ein Teil blockiert ist, erledige die unabhängigen Teile. Lasse die Checkbox offen, dokumentiere Ursache und kleinsten nächsten Schritt. Wähle danach sofort die nächste ausführbare ID, auch aus einer späteren Phase. Verändere dafür weder Reihenfolge noch Abnahmekriterien. Starte keine Endlosschleife bei gleichbleibendem Blocker.
- Prüfe bei jeder ID die Befehle aus PRUEFUNGEN.md. Nur vollständig nachgewiesene Aufgaben abhaken. Aktualisiere TASKS.md direkt beim Task und PROJECT_CONTEXT.md für geänderte Fakten. Pflege keinen zweiten konkurrierenden Erledigungsstand in diesem Ordner.
- Sende knappe Zwischenmeldungen, wenn sich der Stand wesentlich ändert. Fahre im selben Lauf mit dem nächsten Arbeitsschritt fort. Stelle Rückfragen gesammelt, sobald eine Nutzerentscheidung die verbleibende Arbeit wirklich blockiert. Eine Freigabe für eine Einzelaktion gilt nur für diese Aktion.
- Vor dem Ende erneut alle offenen Pflicht-IDs prüfen. Wenn eine inzwischen ausführbar ist, nimm sie auf. Höre auf bei ausdrücklicher Pause, erschöpfter Sitzung oder wenn keine weitere sichere und erlaubte Arbeit möglich ist. Keine verdeckten Hintergrundprozesse, automatischen Neustarts oder kostenpflichtigen Verlängerungen.

## Reihenfolge und Abdeckung

| Paket | Bereich | Offene IDs beim Erstellen |
| --- | --- | ---: |
| [01_Hardware](01_Hardware.md) | Die reale Übertragung nachvollziehbar testen | 12 |
| [02_Geraete](02_Geraete.md) | Geräteverwaltung im angemeldeten Zustand prüfen | 2 |
| [03_Messwerte](03_Messwerte.md) | Anzeigefreigaben, Puls und Schlaf korrekt auswerten | 2 |
| [04_Cache_Home](04_Cache_Home.md) | Tagesdaten auf Home aktuell und vollständig halten | 6 |
| [05_Diagramme](05_Diagramme.md) | Zeitreihen ohne abgeschnittene Historie anzeigen | 6 |
| [06_Workouts_Recovery](06_Workouts_Recovery.md) | Importierte Aktivitäten, Regeneration und Kalorien abgleichen | 5 |
| [07_Coach_Freigaben](07_Coach_Freigaben.md) | Gesundheitsdaten im Coach zweckgebunden halten | 5 |
| [08_Wearable_Abnahme](08_Wearable_Abnahme.md) | Wearable-Import und Datenlebenszyklus belastbar prüfen | 11 |
| [09_Trainingsplaene](09_Trainingsplaene.md) | Vom eigenen Plan zum richtigen Trainingstag | 7 |
| [10_Live_Training](10_Live_Training.md) | Sätze, Timer und laufende Einheiten zuverlässig wiederherstellen | 6 |
| [11_Abschluss_Statistik](11_Abschluss_Statistik.md) | Training genau einmal abschließen und auswerten | 7 |
| [12_Cardio_Trainingstest](12_Cardio_Trainingstest.md) | Cardio und Regeneration in den Trainingsablauf einbinden | 4 |
| [13_Ernaehrung](13_Ernaehrung.md) | Kalorien, Lebensmittelsuche, Barcode und Fotoanalyse prüfen | 6 |
| [14_Mahlzeiten_Streak](14_Mahlzeiten_Streak.md) | Mahlzeiten, Pläne, Streak und Wasser durchgängig testen | 5 |
| [15_Fortschritt](15_Fortschritt.md) | Körperdaten, Fotos und Diagramme konsistent anzeigen | 5 |
| [16_Coach](16_Coach.md) | Chatverlauf, Kontext und Fehlerfälle absichern | 9 |
| [17_Performance](17_Performance.md) | Langsame Pfade messen und gezielt verbessern | 10 |
| [18_Sicherheit](18_Sicherheit.md) | Berechtigungen, private Daten und Fehlerbehandlung prüfen | 10 |
| [19_Bedienung](19_Bedienung.md) | Navigation und Bedienung auf kleinen und großen Bildschirmen prüfen | 10 |
| [20_Diplomarbeit](20_Diplomarbeit.md) | Die Implementierung für die HTL-Diplomarbeit belegen | 10 |
| [21_Abnahme](21_Abnahme.md) | Durchgängige Funktionsprüfung und lokaler Release-Plan | 5 |
| [22_Freigaben](22_Freigaben.md) | Änderungen prüfen und den tatsächlichen Abschluss melden | 5 |

## Grenzen des Auftrags

Die Sicherheits- und Stoppregeln von AGENTS.md und die konkreten Freigabegrenzen in TASKS.md bleiben bestehen. Diese Prompts ersetzen keine Zustimmung. Login, Registrierung, Rollen, Account, Sessions und Logout unverändert lassen. Keine Änderung von Umgebungsdateien, kein Zugriff auf Produktivdaten, kein Commit, Push, Deployment oder externer Datentransfer. Kein Kauf. Keine optionalen FUTURE-Integrationen. Details und Testumgebung stehen in [PRUEFUNGEN.md](PRUEFUNGEN.md).

## Pause und Wiederaufnahme

Bei PAUSE oder STOPP keinen neuen Task beginnen. Halte den aktuellen Bearbeitungsstand, offene Änderungen, letzten erfolgreichen Check und die nächste Aktion in den Projektdateien fest. Bei einer neuen Sitzung Regeln und Status erneut einlesen. Folgender kurzer Auftrag genügt, wenn dieser Ordner im Projekt liegt.

```text
RESUME. Lies Prompts/00_START.md und arbeite die nächste offene, ausführbare Pflichtaufgabe nach dem aktuellen TASKS.md ab. Setze danach die Folge bis zum nächsten echten Stopp fort.
```

Der Abschlussbericht nennt erledigte IDs, überprüfte Funktionen, Tests mit Ergebnis, Restblocker und nächsten ausführbaren Schritt. Trenne lokal, am realen Gerät und produktiv verifiziert.

## Modellwahl für Benni

Empfohlene bisherige Konfiguration, sofern verfügbar: ChatGPT GPT-6.2 High für Prompts, bei Architekturfragen Extra High. Cursor Agent mit Grok 4.7 High, Auto aus. Alternative aus dem Projektverlauf ist Grok 4.6 Extra High Fast. Keine automatischen Modellkäufe oder zusätzlichen Credits.
