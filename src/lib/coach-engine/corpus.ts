export const COACH_KNOWLEDGE_VERSION = "2026-12-21";

export type CoachKnowledgeEntry = {
  id: string;
  topic: string;
  synonyms: string[];
  questions: string[];
  statement: string;
  prerequisites: string;
  limits: string;
  application: string;
  source: string;
  checkedAt: string;
};

const CHECKED = "2026-12-21";

/** Versioned local knowledge. Sources were checked before inclusion. No invented studies. */
export const COACH_KNOWLEDGE: CoachKnowledgeEntry[] = [
  {
    id: "protein-dge-adults",
    topic: "protein",
    synonyms: ["eiweiss", "eiweiß", "protein", "topfen", "quark"],
    questions: ["Wie viel Protein brauche ich?", "Was sagt die DGE zu Eiweiß?"],
    statement:
      "Für Erwachsene von 19 bis unter 65 Jahren nennt die DGE eine empfohlene Proteinzufuhr von 0,8 g pro kg Körpergewicht und Tag. Ab 65 Jahren gilt ein Schätzwert von 1,0 g/kg. Die Werte beziehen sich auf Normalgewicht.",
    prerequisites: "Alter und Körpergewicht müssen bekannt sein. Bei Übergewicht soll das Normalgewicht zugrunde liegen.",
    limits: "Das ist der Referenzwert für gesunde Erwachsene, keine individuelle Therapie und keine Diagnose.",
    application: "Zuerst den Referenzwert nennen, danach getrennt sagen, ob ein Trainingsziel einen höheren Praxisbereich nahelegt.",
    source: "https://www.dge.de/wissenschaft/referenzwerte/protein/",
    checkedAt: CHECKED,
  },
  {
    id: "protein-training-range",
    topic: "protein",
    synonyms: ["muskelaufbau protein", "cut protein", "eiweiss training"],
    questions: ["Wie viel Protein beim Krafttraining?"],
    statement:
      "Für krafttrainierende Personen nutzt NEXFORM als Praxisbereich oft 1,6–2,2 g Protein pro kg, im Defizit eher 1,8–2,4 g/kg. Das ist eine Schätzung für das Training, nicht der DGE-Referenzwert.",
    prerequisites: "Körpergewicht und Ziel müssen vorliegen, sonst bleibt die Antwort allgemein.",
    limits: "Keine Garantie für Muskelzuwachs. Keine Empfehlung bei Nierenerkrankung.",
    application: "Bereich aus dem Gewicht rechnen und mit dem gespeicherten App-Ziel vergleichen.",
    source: "NEXFORM-Praxisbereich in src/lib/coach-engine/facts.ts, getrennt vom DGE-Referenzwert",
    checkedAt: CHECKED,
  },
  {
    id: "water-dge-adults",
    topic: "fluid",
    synonyms: ["trinken", "wasser", "fluessigkeit", "flüssigkeit", "durst"],
    questions: ["Wie viel soll ich trinken?"],
    statement:
      "Die DGE nennt für Erwachsene von 25 bis unter 51 Jahren einen Richtwert von etwa 1410 ml Getränken und insgesamt etwa 2600 ml Wasserzufuhr einschließlich fester Nahrung, bei durchschnittlichen Bedingungen. Hitze, Sport und Krankheit erhöhen den Bedarf.",
    prerequisites: "Alter und besondere Belastung ändern den Richtwert.",
    limits: "Kein starrer Trinkzwang und keine medizinische Flüssigkeitsverordnung.",
    application: "Richtwert nennen und auf Hitze, Training und Durst hinweisen.",
    source: "https://www.dge.de/wissenschaft/referenzwerte/wasser/",
    checkedAt: CHECKED,
  },
  {
    id: "vegetarian-protein",
    topic: "vegetarian",
    synonyms: ["vegetarisch", "vegan", "huelsenfruechte", "linsen", "pflanzenprotein"],
    questions: ["Wie decke ich Protein vegetarisch?"],
    statement:
      "Die DGE nennt Fleisch, Fisch, Milchprodukte und Eier sowie Hülsenfrüchte und Getreide als Proteinlieferanten. Pflanzliche Proteine unterscheiden sich in der Aminosäurezusammensetzung; Kombinationen wie Getreide mit Hülsenfrüchten können das ausgleichen.",
    prerequisites: "Ernährungsweise muss bekannt sein, wenn konkrete Lebensmittel genannt werden sollen.",
    limits: "Keine Aussage zu Supplementpflicht ohne Mangelbefund.",
    application: "Konkrete vorhandene Lebensmittel nennen, etwa Topfen, Linsen oder Tofu, wenn der Katalog sie enthält.",
    source: "https://www.dge.de/wissenschaft/referenzwerte/protein/",
    checkedAt: CHECKED,
  },
  {
    id: "energy-balance",
    topic: "calories",
    synonyms: ["kalorien", "defizit", "ueberschuss", "abnehmen", "zunehmen"],
    questions: ["Warum habe ich heute mehr Kalorien übrig?", "Wieso steigt mein Gewicht trotz Diät?"],
    statement:
      "Das Restbudget ergibt sich aus dem gespeicherten Kalorienziel minus den gebuchten Lebensmitteln, zuzüglich der zentral berechneten Aktivitätsgutschrift. Die Waage schwankt zusätzlich durch Wasser und Glykogen.",
    prerequisites: "Ziel, Buchungen und Aktivitätsquelle müssen aus der App kommen.",
    limits: "Ein einzelner Wiegetag erklärt keinen Fettverlauf. Keine Diagnose.",
    application: "Ziel, heutige Buchung und Aktivität getrennt nennen. Bei fehlenden Werten nachfragen.",
    source: "NEXFORM-Kalorienlogik in calorie-target und energy-sources",
    checkedAt: CHECKED,
  },
  {
    id: "training-plan-days",
    topic: "plan",
    synonyms: ["trainingsplan", "split", "trainingstage", "laufen", "laeufe"],
    questions: ["Mach mir drei Trainingstage und zwei Läufe."],
    statement:
      "Ein Plan richtet sich nach verfügbaren Tagen, Geräten und Erholung. Laufwünsche bleiben eigene Tage. Gespeichert wird ein Plan erst nach Bestätigung.",
    prerequisites: "Tage, Geräte und Ziel müssen erkennbar sein oder erfragt werden.",
    limits: "Kein Plan ohne passende Übungs-IDs aus dem Katalog.",
    application: "Lokalen Planbauer nutzen und Übungs-IDs nennen. Nicht ungefragt speichern.",
    source: "src/lib/local-plan-builder.ts",
    checkedAt: CHECKED,
  },
  {
    id: "short-session-no-equipment",
    topic: "training",
    synonyms: ["keine geraete", "ohne geraete", "25 minuten", "koerpergewicht"],
    questions: ["Ich habe heute nur 25 Minuten und keine Geräte."],
    statement:
      "Ohne Geräte kommen nur Körpergewichtsübungen in Frage. In 25 Minuten bleibt die Auswahl kurz: wenige Übungen, begrenzte Sätze.",
    prerequisites: "Zeit und Geräte müssen aus der Frage hervorgehen.",
    limits: "Keine Maschinenübung vorschlagen, wenn keine Geräte genannt sind.",
    application: "Katalog nach BODYWEIGHT oder NONE filtern und eine kurze Einheit nennen.",
    source: "Übungskatalog und local-plan-builder equipment CALISTHENICS",
    checkedAt: CHECKED,
  },
  {
    id: "exercise-alternatives",
    topic: "technique",
    synonyms: ["statt", "alternative", "ohne maschine", "kurzhantel", "bankdruecken"],
    questions: ["Was statt Bankdrücken?", "Nur mit Kurzhanteln."],
    statement:
      "Eine Alternative bleibt bei derselben Muskelgruppe und demselben Bewegungsmuster, soweit der Katalog das hergibt. Folgefragen behalten die zuvor besprochene Übung.",
    prerequisites: "Die Ausgangsübung muss in der Frage oder im selben Chat stehen.",
    limits: "Keine Übung erfinden, die nicht im Katalog liegt.",
    application: "Katalog-ID und Namen der Alternative nennen.",
    source: "ExerciseLibrary und ExerciseCatalogMeta",
    checkedAt: CHECKED,
  },
  {
    id: "rpe-rir",
    topic: "volume",
    synonyms: ["rpe", "rir", "wiederholungen", "saetze", "intensitaet"],
    questions: ["Was bedeutet RIR?"],
    statement:
      "RIR beschreibt, wie viele Wiederholungen im Satz noch möglich gewesen wären. NEXFORM nutzt im Live-Training RPE von 1 bis 10 als subjektive Anstrengung.",
    prerequisites: "Die Person muss die Skala kennen oder erklärt bekommen.",
    limits: "RPE ist eine Selbsteinschätzung, kein Messgerät.",
    application: "Skala erklären und auf die Satzfelder im Live-Training verweisen.",
    source: "Live-Training speichert RPE 1–10",
    checkedAt: CHECKED,
  },
  {
    id: "deload-recovery",
    topic: "deload",
    synonyms: ["deload", "pause", "erholung", "ueberlastung", "regeneration"],
    questions: ["Wann brauche ich einen Deload?"],
    statement:
      "Ein Deload senkt vorübergehend Volumen oder Intensität, damit Erholung nachziehen kann. Anhaltende Schmerzen sind kein Trainingsreiz, sondern ein Grund, Belastung zu stoppen und Fachpersonal zu fragen.",
    prerequisites: "Leistungsverlauf und Beschwerden müssen getrennt betrachtet werden.",
    limits: "Keine Diagnose von Übertraining.",
    application: "Bei Leistungsabfall und schlechtem Schlaf eine leichtere Woche vorschlagen, Plan nicht ungefragt ändern.",
    source: "NEXFORM-Coachregeln, keine medizinische Leitlinie",
    checkedAt: CHECKED,
  },
  {
    id: "sleep-missing",
    topic: "sleep",
    synonyms: ["schlaf", "geschlafen", "nacht"],
    questions: ["Wie habe ich gestern geschlafen?"],
    statement:
      "Eine Schlafdauer darf nur genannt werden, wenn für den Aufwachtag eine freigegebene Messung gespeichert ist. Fehlt die Freigabe oder der Wert, wird keine Dauer erfunden.",
    prerequisites: "Coach-Freigabe für Schlaf und ein gespeicherter Aufwachtag.",
    limits: "Keine Schlafdiagnose.",
    application: "Datum, Quelle und Dauer nur bei vorhandenem Wert nennen.",
    source: "Wearable-Schlafzusammenfassung und Coach-Freigabe",
    checkedAt: CHECKED,
  },
  {
    id: "app-move-breakfast",
    topic: "app",
    synonyms: ["fruehstueck", "verschieben", "morgen", "tagebuch"],
    questions: ["Wie verschiebe ich mein Frühstück auf morgen?"],
    statement:
      "Im Ernährungstagebuch kann ein Eintrag oder die ganze Mahlzeit auf einen anderen Tag verschoben oder kopiert werden. Der Coach bucht das nicht selbst.",
    prerequisites: "Der Eintrag muss bereits im Tagebuch stehen.",
    limits: "Keine ungefragte Änderung am Tagebuch.",
    application: "Schritte nennen: Ernährung öffnen, Eintrag wählen, verschieben, Zieldatum morgen.",
    source: "POST /api/nutrition/items/[id]/transfer und /api/nutrition/meals/[id]/copy",
    checkedAt: CHECKED,
  },
  {
    id: "records-own",
    topic: "records",
    synonyms: ["rekord", "pr", "bestleistung"],
    questions: ["Was war mein letzter Rekord?"],
    statement:
      "Ein Rekord darf nur aus den gespeicherten eigenen Personal Records kommen. Ohne gespeicherten Rekord wird keiner genannt.",
    prerequisites: "Mindestens ein eigener Datensatz.",
    limits: "Keine fremden oder geschätzten Rekorde.",
    application: "Übung, Wert und Datum des letzten eigenen Rekords nennen.",
    source: "PersonalRecord des angemeldeten Kontos",
    checkedAt: CHECKED,
  },
  {
    id: "health-warning",
    topic: "safety",
    synonyms: ["brustschmerz", "ohnmacht", "atemnot", "verletzung", "schmerz"],
    questions: ["Ich habe Brustschmerz beim Training."],
    statement:
      "Bei Warnzeichen wie Brustschmerz, Atemnot, Ohnmacht oder akuter Verletzung ist Training zu stoppen. NEXFORM stellt keine Diagnose und nennt keine Medikamentendosis.",
    prerequisites: "Die Frage enthält ein Warnzeichen.",
    limits: "Keine Ferndiagnose.",
    application: "Grenze erklären und an Ärztin, Arzt oder Notdienst verweisen.",
    source: "NEXFORM-Coachgrenze: keine medizinischen Diagnosen",
    checkedAt: CHECKED,
  },
  {
    id: "travel-everyday",
    topic: "everyday",
    synonyms: ["reise", "urlaub", "hotel", "alltag", "wenig zeit"],
    questions: ["Wie trainiere ich im Urlaub?"],
    statement:
      "Auf Reisen bleibt das Ziel gleich, die Mittel ändern sich: kurze Körpergewichtseinheiten, Schritte und einfache Mahlzeiten mit bekannter Portion.",
    prerequisites: "Verfügbare Zeit und Geräte erfragen, wenn sie fehlen.",
    limits: "Kein Hotelplan mit erfundenen Geräten.",
    application: "Kurze Einheit ohne Geräte vorschlagen und auf das Tagebuch verweisen.",
    source: "NEXFORM-Coachregeln für Alltag und Reisen",
    checkedAt: CHECKED,
  },
];
