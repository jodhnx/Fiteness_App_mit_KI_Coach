# 19 · Navigation und Bedienung auf kleinen und großen Bildschirmen prüfen

[00_START](00_START.md) · [PRUEFUNGEN](PRUEFUNGEN.md) · [Aufgaben im Projekt](../TASKS.md)

Bearbeite jeweils die erste offene, zulässige ID in diesem Paket. Die Anweisungen zum Start und die Projektregeln gelten auch beim direkten Öffnen. Prüfe den aktuellen Code vor jedem Eingriff. Die genannten Prüfstellen stammen vom 14.12.2026.

## Einstieg im Repository

- `src/components/layout/`
- `src/lib/nav-items.ts`
- `src/lib/nav-active.ts`
- `src/lib/scroll-restore.ts`
- `src/lib/mobile-input-scroll.ts`
- `src/lib/themes.ts`
- `src/app/(app)/`

## Arbeitsauftrag für Cursor

1. Prüfe Home, Training, Ernährung, Fortschritt, Coach, Geräte und Einstellungen angemeldet mit synthetischem Konto. Nimm Profil, Ziele, Rezepte, Erfolge, Benachrichtigungen, Community und Administration im vorhandenen Rollenumfang in die Regression auf. Erhalte die bestehende Navigation und das Theme-System.
2. Prüfe schmal (320×568), typisches Telefon (390×844), Tablet (768×1024) und Desktop (1440×900). Kontrolliere insbesondere Live-Training, Dialoge, lange Namen, lange Einheiten, Chartfilter und die unterste Eingabe bei offener Tastatur. Prüfe aktive Navigation, Zurück, Scrollposition, Fokus nach dem Schließen und Safe Areas. Emulation und realer Gerätetest getrennt berichten.
3. Überprüfe Light, Dark, Akzentwechsel, Vorschau, Abbrechen und Persistenz nach Reload. Achte auf unlesbare Statusfarben, abgeschnittene Beschriftungen, doppelte Avatare und nicht erreichbare Buttons. Prüfe Tastaturbedienung, sichtbaren Fokus, Labels, Fehlermeldungen, Zoom und reduzierte Bewegung.
4. Erzwinge in der lokalen Testumgebung leere Daten, einen verzögerten Abruf, Fehler und erfolgreiche Wiederholung. Keine künstliche Fortschrittsanzeige, keine dauerhaft blockierten Controls. Prüfe Formulare auf echte Speicherung und verständliche Eingabefehler. Die geschützte Anmeldung bleibt unverändert.
5. Ändere nur belegte Problemstellen. Nutze vorhandene Komponenten und Tokens. Prüfe nach Korrektur benachbarte Seiten und mindestens eine kleine sowie eine große Ansicht erneut.

## Konkreter Nachweis

Nutze test-themes.ts, test-settings-profile-edit.ts und test-scroll-restore.ts, soweit sicher ausführbar. Halte die Matrix aus Seite, Größe, Zustand, Theme und Ergebnis kompakt. Keine Sichtprüfung aus CSS allein ableiten. Keine vertraulichen Screenshots ablegen.

## Ziele und Abnahme nach ID

Die folgenden Angaben stammen aus dem damaligen Aufgabenstand. Bei Änderungen gelten die aktuellen Kriterien in `TASKS.md`. Hinweise auf STOPP oder MANUELL gelten für den betroffenen Schritt. Dokumentiere die Grenze und bearbeite unabhängige Aufgaben weiter.

### UI-1201 · Navigation

- **Ziel** – Hauptbereiche auf Mobile erreichen.
- **Abnahme** – Home, Training, Ernährung, Progress, Coach, Settings erreichbar.

### UI-1202 · Safe Areas

- **Ziel** – Abgeschnittene Header/Buttons beseitigen.
- **Abnahme** – Relevante mobile Größen geprüft.

### UI-1203 · Desktop

- **Ziel** – Responsive Layouts.
- **Abnahme** – Keine Überläufe oder unbrauchbaren Ansichten.

### UI-1204 · Themes

- **Ziel** – Design-Settings, Vorschau, Live-Wechsel und Persistenz prüfen.
- **Abnahme** – Bestehende Light/Dark-Themes und Akzente konsistent nach Reload. Kein globaler Redesign.

### UI-1205 · Loading States

- **Ziel** – Tatsächliche Ladezustände ohne künstliche Wartezeit.
- **Abnahme** – Anzeigen enden zuverlässig und zeigen echte Datenladevorgänge. Auth geschützt.

### UI-1206 · Empty States

- **Ziel** – Fehlende Daten verständlich anzeigen.
- **Abnahme** – Keine Fake-Werte oder kaputten Charts.

### UI-1207 · Interaktionen

- **Ziel** – Buttons, Integrations- und Einstellungsaktionen prüfen.
- **Abnahme** – Kernaktionen funktionieren. Nicht unterstützte Aktionen klar gekennzeichnet.

### UI-1208 · Formulare

- **Ziel** – Eingaben/Fehler verständlich, gültige Eingaben erhalten.
- **Abnahme** – Validierung und Speicherung getestet.

### UI-1209 · Barrierefreiheit

- **Ziel** – Labels, Fokus, Kontrast und Tastaturbedienung prüfen.
- **Abnahme** – Relevante Controls beschriftet und bedienbar.

### UI-1210 · UI-Regression

- **Ziel** – Bestehende Ansichten einschließlich Community/Gamification/Admin/Notifications prüfen.
- **Abnahme** – Keine bekannte neue visuelle/funktionale Regression. Umfang und nicht geprüfte Ansichten dokumentiert.

## Weiterarbeiten

Dokumentiere Ergebnisse oder Blocker je ID direkt in `TASKS.md`. Prüfe vor jedem Häkchen die Pflichtchecks aus `AGENTS.md`. Arbeite sofort die nächste zulässige ID ab. Sobald dieses Paket keine ausführbare Aufgabe mehr enthält, öffne [20_Diplomarbeit](20_Diplomarbeit.md) im selben Agentenlauf.
