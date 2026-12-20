# 04 · Tagesdaten auf Home aktuell und vollständig halten

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/components/home/wearable-today-card.tsx`
- `src/app/(app)/home/page.tsx`
- `src/lib/wearables/time.ts`
- `src/lib/wearables/aggregation.ts`
- `src/lib/home-section-cache.ts`
- `src/lib/client-cache.ts`
- `src/lib/persistent-cache.ts`

## Arbeitsauftrag für Cursor

WEAR-507 ist offen, die Karte existiert bereits. Prüfe zuerst ihren Datenpfad. Sie liest beim Mount höchstens 100 Zeilen. Das kann unvollständige Tageswerte ergeben. Prüfe mit 101 und 501 nicht überlappenden synthetischen Einzelwerten. Lege eine gemeinsame serverseitige, begrenzte Auswertung für Home und Fortschritt an, soweit der vorhandene Dienst nicht genügt. Die API-Grenze bleibt bestehen. Kein Laden der vollständigen Historie im Browser.

1. Unterscheide Tagesaggregate, Stundenwerte, Samples und überlappende Quellen. Der Name sum-non-overlapping ist kein Überlappungsnachweis. Prüfe, welche Identitäts-, Quellen- und Endzeitfelder aus dem Repository verfügbar sind. Identische Daten zweier Geräte dürfen keine Verdopplung erzeugen. Unsichere Quellenkonflikte kennzeichnen, keine willkürliche Addition oder Auswahl des größten Werts.
2. Erzeuge lokale Tagesgrenzen mit den Projektfunktionen. Prüfe Europe/Vienna am 29.03.2026 und 25.10.2026 sowie einen Wechsel der Anzeigezone. Weise einen Quelloffset keiner erfundenen IANA-Zone zu. Kein fixes 24-Stunden-Fenster.
3. Nutze das Cache-System mit Konto, Metrik, Zeitraum, lokaler Zone und Freigabezustand. Aktualisiere nach bestätigtem Import beim nächsten vorgesehenen Abruf, nach Löschen, Widerruf, Trennen, Tab-Rückkehr und Tageswechsel. Veraltete Antworten dürfen gelöschte Werte nicht zurückschreiben. Keine Historie im Bootstrap oder dauerhaften Browserspeicher.
4. Zeige Schritte, aktive kcal und Schlaf mit Quelle, Bezugsdatum und Aktualität. Trenne echtes Nullergebnis, fehlende Freigabe, fehlenden Import, Netzwerkfehler und Ladezustand. Vermeide konkurrierende Schrittanzeigen. Achte auf den Unterschied zwischen Messdatum und letztem erfolgreichem Import.

## Konkreter Nachweis

Teste identisches Tagesaggregat plus Sample, zwei überlappende Tagesquellen, echte 0, fehlender Wert, 101/501 Zeilen, Kontowechsel und verspätete Antwort nach Löschung. Prüfe test-cache-isolation.ts, test-wearable-foundation.ts und test-wearable-repository.ts. Bei bestätigter Lücke zu WEAR-501/502 den alten Nachweis erhalten und Korrektur dokumentieren.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### WEAR-505 · Cache

- **Ziel** – Bestehende benutzerbezogene Cache-First-Architektur verwenden.
- **Abnahme** – Keine Rohhistorien im Local Storage/Bootstrap. Account-Wechsel und Zeitfilter korrekt.

### WEAR-506 · Sync-Invalidierung

- **Ziel** – Nach Import gezielte Aktualisierung.
- **Abnahme** – Nächster Statusabruf/Refresh zeigt neue Daten ohne Vollreload, kein Cache-Leak.

### WEAR-507 · Home Schritte

- **Ziel** – Bestehende Anzeige mit echten Daten verbinden.
- **Abnahme** – Aktueller lokaler Tag korrekt. Fehlend ≠ 0.

### WEAR-508 · Home Energie

- **Ziel** – Tatsächliche aktive Energie darstellen.
- **Abnahme** – Korrekte kcal, keine automatische doppelte Anrechnung auf Ziel.

### WEAR-509 · Home Schlaf

- **Ziel** – Letzten verfügbaren Schlaf anzeigen.
- **Abnahme** – Dauer und Datum korrekt, fehlend/veraltet sichtbar.

### WEAR-510 · Datenherkunft

- **Ziel** – Health-Werte mit Quelle/Aktualität.
- **Abnahme** – Echte, alte und fehlende Werte unterscheidbar.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [05_Diagramme](05_Diagramme.md) im selben Agentenlauf.
