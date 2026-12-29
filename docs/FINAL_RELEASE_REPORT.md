# NEXFORM – Final Release Report

Stand: 29.12.2026. Branch `main`. Nichts committed, gepusht oder deployed.

Testdatenbank: `127.0.0.1:55432/nexform_wearable_test`. Keine produktiven Testdaten.

## Behobene Fehler und Ursachen

### Fortschrittsfotos
Ursachen, die das neue Foto unsichtbar machten:
- `/api/progress` durfte 30 Sekunden gecacht werden. Nach dem Upload kam die alte Liste zurück.
- Die Galerie hat nach dem Speichern nicht zuverlässig die Datenbankliste neu gelesen.
- iPhone-Fotos ohne sicheren MIME-Typ bzw. HEIC konnten den Anzeige- und Speicherweg stören.
- Die Bildauslieferung hing an einer Weiterleitung statt an der eigenen, angemeldeten Route.

Jetzt:
- Upload schreibt Storage und Prisma, liest den Datensatz danach erneut.
- „Foto gespeichert“ nur, wenn der Datensatz in der Fotoliste steht.
- Galerie zeigt das Foto sofort, auch nach Reload.
- Gewicht, Datum und Notiz werden gespeichert.

### Muskelregeneration
Ursache der 17 % / 62 Stunden: Die alte Formel zog schon bei wenigen Sätzen mindestens etwa 18–23 Punkte ab und verlängerte die Erholung über 48 Stunden.

Neue Schätzung:
- höchstens 48 Stunden bis 100 %
- wenige Arbeitssätze = geringe Ermüdung
- mehr Sätze = stärkere Ermüdung
- Sekundärmuskeln schwächer als Primärmuskeln
- Aufwärm- und offene Sätze zählen nicht

## Fortschrittsfoto-Test

Isolierte Testumgebung, Konto der lokalen App:

| Schritt | Ergebnis |
| --- | --- |
| 5 Uploads mit Datum 29.12.2026, 78,5 kg, Notiz | 5× HTTP 201 |
| Datenbank `ProgressPhoto` | 5 Zeilen |
| Galerie Fortschritt → Fotos | 5 Bilder, 29.12. · 78.5kg |
| Reload | weiter 5 Bilder |
| Vollbild öffnen/schließen | Datum, Gewicht, Notiz sichtbar |
| Vorher/Nachher | Vergleich sichtbar |
| Logout und erneutes Login | NICHT GETESTET — Testpasswort in dieser Sitzung nicht gesetzt |
| UI-Dateidialog der Mediathek | NICHT GETESTET — Browserautomation kann den Systemdialog nicht bedienen; gleicher Speicherweg über die Upload-API geprüft |

Die 5 Testfotos wurden danach aus der Testdatenbank gelöscht. Bestehende Nutzerfotos wurden nicht angefasst.

## Regenerationsberechnung

`scripts/test-recovery-estimate.ts`: 7/7 bestanden.

Live-API der Test-App:
- Brust: 2 Sätze letzte Einheit, 55 %, noch 37,8 h (unter 48 h)
- Trizeps: 1 Satz, 86 %, noch 37,8 h
- Bizeps ohne aktuelle Last: 100 %

## Performance vorher/nachher

Vorher-Messung dieser Sitzung: NICHT GETESTET. Docker und die lokale App waren zu Beginn nicht erreichbar.

Nachher, warme lokale App, `cache: no-store`:

| Endpunkt | Status | Zeit |
| --- | --- | --- |
| `/api/home` | 200 | 494 ms |
| `/api/progress` | 200 | 79 ms |
| `/api/workouts/recovery` | 200 | 129 ms |
| `/api/progress/photos` | 200 | 1508 ms |
| `/api/exercises?...compact=1` | 200 | 189 ms |

Umgesetzt: Fortschritt lädt Diagramme ohne Idle-Wartezeit, Progress-Cache wird beim Start vorgeladen, authentifizierte Fetches nutzen `no-store`.

## Funktionsstatus

| Bereich | Bewertung | Beleg |
| --- | --- | --- |
| Home | PASS | Seite und `/api/home` geladen |
| Training / Regeneration | PASS | Trainingsseite und Recovery-API |
| Live-Workout | NICHT GETESTET | in diesem Lauf nicht gestartet |
| Trainingspläne / Übungsauswahl | NICHT GETESTET | in diesem Lauf nicht neu durchgeklickt |
| Ernährung | PASS | Ernährungsseite geladen |
| Rezepte | PASS | Rezeptseite geladen |
| Fortschritt / Diagramme | PASS | Übersicht mit Diagrammen |
| Fortschrittsfotos | PASS | Upload, DB, Galerie, Reload, Vollbild, Vergleich |
| KI-Coach | PASS | Chatliste geladen |
| Smartwatch / Gesundheit | NICHT GETESTET | kein Hardwarelauf |
| Erfolge / Level | NICHT GETESTET | |
| Einstellungen | PASS | Einstellungsseite geladen |
| Light/Dark | NICHT GETESTET | |
| Mobile Navigation | PASS | untere Navigation auf den geprüften Seiten |
| Login/Logout | NICHT GETESTET | Auth-Flow unverändert, kein Passwort in der Sitzung |
| TypeScript | PASS | `npx --no-install tsc --noEmit` |
| ESLint | PASS | 0 Fehler, bestehende Warnungen |
| Production Build | PASS | `npm run build` |

## Verbleibende Fehler und Risiken

- Die veröffentlichte App enthält diese Fixes erst nach einem freigegebenen Deployment.
- `/api/progress/photos` lag in der warmen Messung bei 1508 ms.
- HEIC wird nur gespeichert, wenn der Browser es nach JPEG wandeln kann. Sonst erscheint eine Fehlermeldung.
- Lokaler Foto-Speicher ohne Supabase-Service-Role gilt nur für die isolierte Testdatenbank.
- Hardware, Produktion und erneutes Login sind offen.

## Supabase-SQL

Keine neue Migration. Keine SQL-Befehle nötig.

Falls ältere Fotos noch unter `/uploads/` liegen, bleiben sie unsichtbar, bis die vorhandene Migration `scripts/migrate-progress-photos.ts` nach Freigabe läuft.

## Manuelle Tests

1. iPhone: Fortschritt → Fotos → Mediathek → JPEG wählen → speichern → Galerie prüfen.
2. Dieselbe Prüfung nach App-Neustart und erneutem Login.
3. Echte Smartwatch-Daten.
4. Live-Workout starten, speichern, abschließen.

## Release-Einschätzung

Lokal baubar und in den geprüften Kernbereichen funktionsfähig. Nicht release-bereit für Produktion, solange Deployment, Hardware und der iPhone-Mediathek-Upload nicht bestätigt sind.
