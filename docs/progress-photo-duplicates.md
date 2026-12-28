# Fortschrittsfotos – Duplikate

Ursache: Die Galerie- und Kamera-Inputs hatten `multiple` und haben nach der Dateiauswahl sofort hochgeladen. Zusätzliche Dateien aus dem Systemdialog, doppelte `onChange`-Ereignisse oder ein zweiter Klick konnten mehrere Uploads erzeugen. Es gab keine Idempotenz.

Sichere Bereinigung, nur nach Freigabe und nur auf der isolierten Testdatenbank:

1. Pro Nutzer Fotos mit gleichem `takenAt`, gleicher Caption und nahezu gleicher Erstellzeit gruppieren.
2. Den ältesten Datensatz behalten.
3. Die übrigen Datensätze erst nach Sichtprüfung löschen, inklusive zugehörigem Storage-Objekt.

Keine automatische Löschung bestehender Fotos.
