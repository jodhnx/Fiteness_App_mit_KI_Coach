# Phase 8 — lokaler Coach

Stand 21.12.2026.

Ohne `OPENAI_API_KEY` antwortet `/api/coach/chat` sofort über `generateLocalCoachReply`. Es gibt keinen Cloud-Versuch und keinen stillen Wechsel zu einer fremden API.

Ein lokales Sprachmodell ist auf dem Zielgerät nicht eingerichtet. Es wird nichts heruntergeladen. Die Antworten sind regel- und wissensbasiert und werden nicht als generatives Modell ausgegeben.

Wissensstand: `src/lib/coach-engine/corpus.ts`, Version `2026-12-21`. Geprüfte Quellen in dieser Fassung: DGE-Referenzwerte für Protein und Wasser. Trainingsbereiche der App sind als Praxiswerte gekennzeichnet.

Katalogfragen zu Topfen, Übungsalternativen, Plänen und Rekorden löst `resolveCoachTurn` gegen die lokale Datenbank. Pläne und Mahlzeiten werden nicht ungefragt gespeichert.

Grenzen: WHO-Bewegungszahlen wurden in dieser Sitzung nicht erneut von der WHO-Seite geladen und deshalb nicht neu zitiert. Ohne Katalogtreffer fragt der Coach nach dem Produkt oder der Übung.
