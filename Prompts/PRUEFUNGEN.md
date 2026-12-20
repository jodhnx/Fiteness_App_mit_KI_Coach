# NEXFORM · Sichere Ausführung und Nachweise

Die Regeln gelten für jedes Arbeitspaket. Der Startauftrag steht in [00_START.md](00_START.md). Bei sicherheitsrelevanten Konflikten die betroffene Änderung aussetzen, den Konflikt präzise dokumentieren und nur unabhängige Aufgaben weiterführen.

## Vor jedem Eingriff

- Arbeitsverzeichnis, betroffene Dateien und tatsächliche Versionen prüfen. Bestehende Änderungen sichern, ohne sie zu verwerfen, zu stagen oder zu committen. Keine fremden Prozesse beenden. Keine Geheimnisdateien, Backups oder Datenbankexporte als Kontext einlesen. Nur die erforderlichen Quelltexte und Projektunterlagen verwenden.
- Bestehendes Next.js-Projekt mit App Router, React, TypeScript, Tailwind, Prisma und PostgreSQL erhalten. Keine neue Companion-App oder zweites Backend. Nutze die bestehenden APIs, Provider, Typen, Validierung, Themes und den Cache. Keine pauschalen Rewrites, neuen Anbieter oder unnötigen Abhängigkeiten.
- Auth.js, Credentials, Google OAuth, Middleware, JWT, Registrierung, Session, Rollen, Account-Löschung, Passwort- und E-Mail-Flows bleiben funktional unverändert. Kein Test-Bypass. Neue Funktionen nutzen geprüfte serverseitige Identitäten. Externe IDs und Payloads bestimmen keine lokale Berechtigung.
- Keine Änderungen an .env, .env.local oder anderen Geheimnisdateien. Keine Secrets ausgeben, auch nicht im Terminal, in Fehlerobjekten, Screenshots oder Nachweisen. Keine echten Nutzerdaten in Fixtures. Kein Upload an externe KI, keine realen E-Mails, keine zusätzlichen Kosten oder produktiven Prüfungen.
- Kein Commit, Push, Deployment, keine Produktionsmigration, keine destruktiven Datenbankbefehle und keine Änderung angewandter Migrationen. Eine additive lokale Migration ist nur gemäß AGENTS.md und den konkreten Freigaben der aktuellen ID zulässig. Keine globale Lockerung von STOPP-Hinweisen.

## Lokale Testumgebung

| Merkmal | Erwarteter Wert |
| --- | --- |
| Docker-Container | `nexform-wearable-test` |
| Host | `127.0.0.1` |
| Port | `55432` |
| Datenbank | `nexform_wearable_test` |
| Daten | Ausschließlich synthetische, dem Test zugeordnete Datensätze |
| Aktivierung | `ALLOW_LOCAL_DATABASE=true` nur im isolierten Testprozess |

1. Prüfe Docker und das exakte Loopback-Portmapping. Prüfe vor jedem Datenbankbefehl und jeder App-Instanz mit Datenzugriff den Zielhost, Port und Datenbanknamen aller effektiven Verbindungen. Prisma CLI bevorzugt laut prisma.config.ts DIRECT_URL. Der Laufzeitpfad nutzt src/lib/database-url.ts und src/lib/prisma.ts. Prüfe daher sowohl DATABASE_URL als auch DIRECT_URL samt tatsächlich aufgelöstem Ziel. Ein bloßer Teilstringvergleich oder ein gesetztes Testflag genügt nicht. Keine URLs, Zugangsdaten oder Umgebungslisten ausgeben.
2. Nutze nur geprüfte prozesslokale Testwerte. Prüfe, ob dotenv, Next.js oder Skripte beim Start andere Einstellungen nachladen oder überschreiben. Fehlende Konfiguration darf nicht auf Produktion zurückfallen. Bei unklarer Isolation keinerlei DB-, Browser- oder Integrationstest mit diesem Prozess starten. Stattdessen unabhängige Unit-Tests, statische Prüfung und andere zulässige Aufgaben bearbeiten.
3. Verwende nur ein isoliertes lokales Browserprofil mit synthetischen Konten und ein separates, nachweislich lokales App-Ziel. Verhindere reale Drittanbieteraufrufe und verwende vorhandene lokale Test-Doubles. Prüfe beim Start auch mögliche E-Mail-, Storage-, Modell- und Hintergrundzugriffe. Der vorhandene Startbefehl kann eine Umgebungsdatei laden. Die bereits laufende App ist kein nachgewiesenes Testziel.
4. Isoliere Testdaten über eindeutige Testkennungen. Bereinige ausschließlich die selbst angelegten Testobjekte im erlaubten Umfang. Prüfe vorab alle importierten Hilfsmodule und Skripte. Keine pauschalen Seeds, Reset-, Setup-, Backfill- oder Foto-Migrationsbefehle. Keine produktiven Supabase-Zugriffe, auch nicht zum Lesen. Kein öffentlicher Tunnel oder offener Datenbankport.
5. Prüfe, ob eine laufende Next-Instanz das gleiche Build-Verzeichnis nutzt. Vermeide konkurrierende Schreibzugriffe auf .next und generierte Clients. Beende nur selbst gestartete Testprozesse eindeutig über ihre eigene Prozesskennung. Melde tatsächliche technische Blocker.

## Pflichtprüfungen pro Task

Lies package.json, relevante Hooks und das konkrete Testskript, bevor du es startest. Führe für jede ID die passenden fachlichen Tests sowie die in AGENTS.md verlangten Checks aus. Die folgenden Befehle gelten für den geprüften Stand. Verwende das lokal installierte Tooling. Kein automatischer Download durch npx.

```powershell
npx --no-install tsc --noEmit
npm run lint
npm run build
```

So lässt sich nach Prüfung der Voraussetzungen ein einzelner Test ausführen.

```powershell
npx --no-install tsx scripts/test-wearable-foundation.ts
```

- Der Build führt laut geprüftem package.json Prisma Generate und Next Build aus. Vor jedem Lauf erneut auf Nebenwirkungen prüfen. Bei blockierten Pflichtchecks die ID offenlassen. Fehler nicht durch Ignore-Regeln, unterdrückte Typen, entfernte Assertions oder verkürzte Anforderungen verdecken.
- Vergleiche bei Regressionen mit dem Arbeitsstand vor der Änderung. Unterscheide neue Fehler, bestehende Warnungen und blockierte Prüfungen. Reproduziere, korrigiere und wiederhole. Wenn mehrere sinnvolle Ansätze scheitern, Grund und nächste Handlung dokumentieren. Keine blinden Wiederholungen.
- Die im jeweiligen Paket genannten Testnamen liegen im Regelfall unter scripts/. Jeder Test muss die passende Ebene abdecken. Ein Adaptertest belegt keinen Geräteimport. Ein Service-Test belegt keine Bedienelemente im Browser. Ein gemockter Provider belegt keine externe Funktion. Ein Build belegt keine Ende-zu-Ende-Funktion.

## Nachweis direkt unter der ID in TASKS.md

Ergänze das vorhandene Format. Historische Nachweise erhalten. Ein ausstehendes Kriterium bleibt offen. Verwende keine Platzhalter als Ergebnis.

| Feld | Inhalt |
| --- | --- |
| Datum und ID | Lokales Datum, konkrete ID und Teilumfang |
| Befund | Ausgangszustand und reproduzierbarer Prüffall |
| Änderung | Betroffene relative Pfade und tatsächliche Korrektur oder belegter Bestand |
| Nachweise | Exakte Befehle, Exitcodes, erwartetes und beobachtetes Verhalten, Warnungen |
| Reichweite | Lokal, isolierte Datenbank, Browser, Gerät oder Produktion getrennt ausweisen |
| Restpunkt | Ursache, Risiko, kleinste nächste Aktion, erforderliche Freigabe und nächste unabhängige ID |

Keine alten grünen Ergebnisse als eigene aktuelle Testläufe ausgeben. Die für diese Prompts vorgenommene statische Prüfung ist kein Testlauf der Anwendung.
