# 06 · Importierte Aktivitäten, Regeneration und Kalorien abgleichen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `prisma/schema.prisma`
- `src/lib/wearables/providers/hae-adapter.ts`
- `src/lib/wearables/providers/health-auto-export.ts`
- `src/lib/activity-service.ts`
- `src/lib/recovery-service.ts`
- `src/lib/recovery-shared.ts`
- `src/lib/calorie-target.ts`
- `src/lib/calorie-health-context.ts`

## Arbeitsauftrag für Cursor

1. Verfolge Workouts vom validierten Export bis zur UI. Der geprüfte Adapter liefert Messungen und Schlaf. Die bloße Annahme eines Workout-Arrays durch den Parser belegt keinen Import. Prüfe, welche Felder und Einheiten durch Herstellervertrag und bereinigtes Beispiel belegt sind. Unbekannte Formate als nicht unterstützt ausweisen. Keine ausgedachten Provider-Felder. Bei fehlendem Beleg die unabhängige Anzeige bestehender Aktivitäten, Isolation und Tests weiterführen.
2. Prüfe EnduranceActivity mit userId, sourceProvider und externalId. Die aktuelle Struktur enthält keine offensichtliche connectionId. Bevor zusätzliche Workouts gespeichert werden, kläre die eindeutige Zuordnung zur Verbindung, Deduplizierung bei fehlender externer ID, Consent für workouts sowie gezielte Löschung. Eine pauschale Löschung nach Benutzer oder Anbieter könnte fremde Verbindungen oder manuelle Einträge treffen. Keine solche Änderung. Bei ungeklärter Architektur den betroffenen Schreibpfad offenlassen.
3. Verifiziere Handtraining und Import mit identischer Uhrzeit. Beide müssen erkennbar bleiben. Ein erneut übermittelter Import darf keine zweite Aktivität, neue Rekorde oder XP erzeugen. Berücksichtige Korrekturen und die Anzeige der Quelle.
4. Übernimm für Recovery nur freigegebene, ausreichend aktuelle Daten. Erkläre Eingangsgrößen, fehlende Signale und vorhandene Modellschätzung verständlich. Bei Datenmangel keinen Score erfinden. Prüfe Ziel und Restkalorien mit und ohne Watch. Derselbe Aufwand darf über Workout und Aktivitätsenergie nicht zweimal ins Tagesziel einfließen.

## Konkreter Nachweis

Ergänze Tests mit zwei Verbindungen, manuellem Eintrag, Wiederholung, Korrektur und selektiver Löschung. Prüfe test-nutrition-targets.ts und test-training-intelligence.ts. Bei notwendiger Änderung am Kalorienmodell die Entscheidung gemäß WEAR-522 offenlassen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-518 · Externe Workouts

- **Ziel** – Importierte Aktivitäten in geeigneter Historie zeigen.
- **Abnahme** – Manuell/importiert unterscheidbar, keine Überschreibung.

### WEAR-519 · Workout-Dedupe

- **Ziel** – Mögliche doppelte manuelle/externe Einheiten erkennen.
- **Abnahme** – Externe Importe dedupliziert, keine ungefragte Zusammenführung manueller Trainings.

### WEAR-520 · Recovery-Kontext

- **Ziel** – Schlaf, Aktivität, Ruhepuls, HRV aufbereiten.
- **Abnahme** – Verfügbarkeit, Methode und Aktualität nachvollziehbar.

### WEAR-521 · Recovery UI

- **Ziel** – Reale Gesundheitsdaten ergänzen.
- **Abnahme** – Keine erfundenen Scores/medizinischen Aussagen. Bestehende Modellschätzung klar gekennzeichnet.

### WEAR-522 · Kalorien-Schutz

- **Ziel** – Keine doppelte Anrechnung von Aktivitätskalorien.
- **Abnahme** – Bestehende Zielberechnung bleibt konsistent, Tests für Energiequellen.
- **STOPP** – Grundlegende Änderung des Kalorienmodells freigeben.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [07_Coach_Freigaben](07_Coach_Freigaben.md) im selben Agentenlauf.
