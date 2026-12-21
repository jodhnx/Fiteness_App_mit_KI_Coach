# Phase 9 — Zielwechsel

Stand 21.12.2026.

Die Vorschau in der Profilbearbeitung zeigt Ziel, kcal, Protein, Kohlenhydrate und Fett aus `previewTargetsFromForm`. Gespeichert wird erst nach Bestätigung über `PATCH /api/profile`. Dieselbe Rechnung nutzt `computeProfileTargets`.

Wenn das Ziel wechselt und Makros manuell gesetzt sind, muss die Person zwischen „Manuell behalten“ und „Neu berechnen“ wählen. Eine fehlgeschlagene Speicherung ändert die angezeigten Sollwerte nicht. Eine ältere Antwort überschreibt keinen neueren Speicherstand.

Bestehende Trainingspläne, Mahlzeiten und Trainingseinheiten bleiben. Es gibt keine eigene Historientabelle für frühere Sollwerte. Vergangene Buchungen behalten ihre damaligen Mengen.

Passwort-Reset: Die Auth-Strecke wurde nicht geändert. Ein lokaler Mail-Posteingang fehlt. In der Entwicklung kann die Reset-API einen Link zurückgeben. Diese Strecke bleibt offen, weil kein sicherer Mail-Testweg ohne Token-Ausgabe geprüft wurde. Keine echten E-Mails.
