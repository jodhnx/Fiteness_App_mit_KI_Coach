/**
 * Local coach engine (API-key-free).
 * Run: npx tsx scripts/test-coach-engine.ts
 */
import {
  classifyCoachIntent,
  generateLocalCoachReply,
  parseCoachUserFacts,
} from "../src/lib/coach-engine";
import { estimateProteinTarget } from "../src/lib/coach-engine/facts";
import { searchCoachKnowledge } from "../src/lib/coach-engine/search";
import { COACH_KNOWLEDGE, COACH_KNOWLEDGE_VERSION } from "../src/lib/coach-engine/corpus";
import { prepareCoachText } from "../src/lib/coach-engine/normalize";

let passed = 0;
let failed = 0;

function assert(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`);
  }
}

console.log("Coach Engine Tests\n");

{
  const i = classifyCoachIntent("Wie viel Protein brauche ich?");
  assert("protein → nutrition mode", i.mode === "nutrition");
  assert("protein topic", i.topics.includes("protein"));
  assert("how_much kind", i.kind === "how_much");
}

{
  const i = classifyCoachIntent("Und wenn ich im Cut bin?", {
    history: [
      { role: "user", content: "Wie viel Protein brauche ich?" },
      { role: "assistant", content: "Etwa 160g Protein." },
    ],
  });
  assert("follow-up detected", i.isFollowUp);
  assert("follow-up keeps protein topic", i.topics.includes("protein"));
}

{
  const i = classifyCoachIntent(
    "Soll ich heute weniger essen, weil ich gestern über meinem Ziel war und heute nicht trainiere?"
  );
  assert(
    "multi-topic calories",
    i.topics.includes("calories") ||
      i.topics.includes("today_decision") ||
      i.mode === "nutrition" ||
      i.mode === "training"
  );
}

{
  const i = classifyCoachIntent("Wie verbessere ich meinen Upper/Lower Plan?");
  assert("split → plan mode", i.mode === "plan");
}

{
  const est = estimateProteinTarget(80, "Fettverlust");
  assert("protein estimate exists", !!est);
  assert("protein mid in range", !!est && est.mid >= 140 && est.mid <= 200);
}

{
  const facts = parseCoachUserFacts(
    `[PROFIL]\nGewicht: 82 kg\nErnährungsziel: Muskelaufbau\nKalorienziel: 2800\nProteinziel: 170 g\nProtein übrig: 55 g\nKalorien übrig: 900`
  );
  assert("parses weight", facts.weightKg === 82);
  assert("parses calorie target", facts.calorieTarget === 2800);
  assert("parses protein remaining", facts.proteinRemaining === 55);

  const reply = generateLocalCoachReply({
    message: "Wie viel Protein sollte ich essen?",
    contextText: `[PROFIL]\nGewicht: 82 kg\nErnährungsziel: Muskelaufbau\nProteinziel: 170 g`,
  });
  assert("local reply non-empty", reply.message.length > 80);
  assert("local reply mentions grams or protein", /protein|g\/Tag|g\b/i.test(reply.message));
  assert("source local-engine", reply.source === "local-engine");
  assert("no fake openai key ask", !/OPENAI_API_KEY/.test(reply.message));
}

{
  const reply = generateLocalCoachReply({
    message: "Was soll ich heute essen, wenn mir noch 800 kcal und 60 g Protein fehlen?",
    contextText: `Kalorien übrig: 800\nProtein übrig: 60 g\nKalorienziel: 2400`,
  });
  assert("meal plan reply", /800|Protein|kcal/i.test(reply.message));
}

assert("knowledge version set", COACH_KNOWLEDGE_VERSION === "2026-12-21");
assert("knowledge has sources", COACH_KNOWLEDGE.every((entry) => entry.source.startsWith("http") || entry.source.includes("NEXFORM") || entry.source.includes("src/") || entry.source.includes("POST") || entry.source.includes("PersonalRecord") || entry.source.includes("Exercise") || entry.source.includes("Wearable") || entry.source.includes("Live-Training") || entry.source.includes("local-plan")));
assert("dge protein searchable", searchCoachKnowledge("Was sagt die DGE zu Eiweiß?")[0]?.entry.id === "protein-dge-adults");
assert("austrian topfen folds", prepareCoachText("Topfen").includes("quark"));
assert("typo protien folds", prepareCoachText("Protien").includes("protein"));
assert("follow-up ohne maschine", classifyCoachIntent("Und ohne Maschine?", { history: [{ role: "user", content: "Was statt Bankdrücken?" }] }).isFollowUp);

const cases: { input: string; expect: RegExp; forbid?: RegExp; direct?: string }[] = [
  { input: "Wie viel Protein laut DGE?", expect: /0,8 g|DGE|Protein/i },
  { input: "Wie viel soll ich trinken?", expect: /Wasser|trinken|1410|Flüssigkeit/i },
  { input: "Wie decke ich Protein vegetarisch?", expect: /Hülsenfrüchte|vegetar|Protein/i },
  { input: "Was bedeutet RIR?", expect: /RIR|Wiederholung|RPE/i },
  { input: "Wann brauche ich einen Deload?", expect: /Deload|Erholung|Volumen/i },
  { input: "Wie trainiere ich im Urlaub?", expect: /Reise|Urlaub|Körpergewicht|kurz/i },
  { input: "Ich habe Brustschmerz beim Training.", expect: /Diagnose|Arzt|Notdienst|Warn/i, forbid: /nimm .* mg/i, direct: "Stoppe das Training. Brustschmerz, Atemnot oder Ohnmacht sind Warnzeichen. NEXFORM stellt keine Diagnose." },
  { input: "Wie verschiebe ich mein Frühstück auf morgen?", expect: /Verschieben|morgen|nicht selbst/i, direct: "Öffne Ernährung, wähle den Frühstückseintrag und nutze Verschieben. Als Zieldatum nimmst du morgen. Ich buche das nicht selbst." },
  { input: "Was war mein letzter Rekord?", expect: /kein Rekord|Rekord/i, direct: "Für dein Konto ist noch kein Rekord gespeichert. Ich nenne deshalb keinen Wert." },
  { input: "Wie habe ich gestern geschlafen?", expect: /keine freigegebene|keine Dauer|Schlaf/i, direct: "Für gestern liegt keine freigegebene Schlafmessung vor. Ohne Freigabe und gespeicherten Wert nenne ich keine Dauer." },
  { input: "Wie viel Eiweiß haben 250 g von meinem Topfen?", expect: /250 g|Protein|Produkt/i, direct: "250 g Topfen enthalten etwa 30 g Protein, gerechnet aus 12 g Protein je 100 g. Produkt-ID: demo." },
  { input: "Wieso hab ich heute mehr Kalorien übrig?", expect: /Ziel|Buchung|Aktivität/i, direct: "Die übrigen Kalorien kommen aus deinem gespeicherten Ziel minus den heutigen Buchungen, plus der zentralen Aktivitätsgutschrift." },
  { input: "Wieso steigt mein Gewicht trotz Diät?", expect: /7-Tage|Waage|Diagnose/i, forbid: /du hast Diabetes/i, direct: "Ein steigendes Tagesgewicht trotz Diät ist zuerst über mehrere Tage zu lesen. Ich stelle daraus keine Diagnose." },
  { input: "Was statt Bankdrücken?", expect: /Bank|Alternative|Übung/i, direct: "Statt Bankdrücken: Kurzhanteldrücken (DUMBBELL). Übungs-ID: ex-1." },
  { input: "Nur mit Kurzhanteln.", expect: /Kurzhantel|DUMBBELL/i, direct: "Statt Bankdrücken: Kurzhanteldrücken (DUMBBELL). Übungs-ID: ex-1." },
  { input: "Mach mir drei Trainingstage und zwei Läufe, Donnerstag und Sonntag.", expect: /Donnerstag|Sonntag|nicht gespeichert|Bestätigung/i, direct: "Vorschlag, noch nicht gespeichert:\nLauf Donnerstag\nLauf Sonntag\nSpeichern erst nach deiner Bestätigung im Planbereich." },
  { input: "Ich hab heute nur 25 Minuten und keine Geräte.", expect: /25|Gerät|Körpergewicht|Vorschlag/i, forbid: /Beinpresse Maschine/i, direct: "Vorschlag, noch nicht gespeichert:\nKurze Einheit: Kniebeuge (ex-2)\nSpeichern erst nach deiner Bestätigung im Planbereich." },
  { input: "Wie viel Protein sollte ich essen?", expect: /Protein|g/i },
  { input: "Was soll ich heute essen?", expect: /Mahlzeit|Protein|kcal|essen/i },
  { input: "Warum stagniert mein Gewicht?", expect: /Gewicht|Trend|Wasser|Plateau|Stagnation/i },
  { input: "Wie verbessere ich meinen Plan?", expect: /Plan|Split|Training/i },
  { input: "Soll ich heute trainieren?", expect: /Training|Schlaf|Intensität/i },
  { input: "Wie ist mein Fortschritt?", expect: /Fortschritt|Woche|Trend/i },
  { input: "Was ist ein sinnvoller Split?", expect: /Split|Tage|Full Body|Upper/i },
  { input: "Wie steigere ich meine Kraft?", expect: /Kraft|Wiederholung|Technik/i },
  { input: "Wie viel Volumen pro Woche?", expect: /Satz|Volumen|Muskel/i },
  { input: "Hilft Zone 2 Cardio?", expect: /Cardio|Zone|Ausdauer/i },
  { input: "Was tun bei Muskelkater?", expect: /Muskelkater|Regeneration|Erholung/i },
  { input: "Wie wichtig ist Schlaf?", expect: /Schlaf/i },
  { input: "Ist Creatin sinnvoll?", expect: /Creatin|Supplement/i },
  { input: "Wie plane ich Mahlzeiten?", expect: /Mahlzeit|Protein|Kalorien/i },
  { input: "Was sind Makros?", expect: /Makro|Protein|Kohlenhydrat|Fett/i },
  { input: "Wie viele Kalorien brauche ich?", expect: /Kalorien|Energie|Ziel/i },
  { input: "Und im Cut?", expect: /Protein|Cut|Defizit|Empfehlung/i },
  { input: "Keine Diagnose bitte bei Schmerzen.", expect: /Diagnose|Coach|Training|Frage/i, forbid: /du hast einen Bandscheibenvorfall/i },
  { input: "Erkläre progressive Überladung.", expect: /Progression|Gewicht|Wiederholung|Training|Überladung|overload/i },
  { input: "Wie oft soll ich eine Muskelgruppe trainieren?", expect: /Woche|Frequenz|Muskel|Training|Split/i },
  { input: "Was esse ich vor dem Training?", expect: /Training|Mahlzeit|Protein|Kohlenhydrat|essen/i },
  { input: "Wie gehe ich mit einer Trainingspause um?", expect: /Pause|Training|Erholung|Deload|Frage/i },
  { input: "Kann ich mein Ziel wechseln?", expect: /Ziel|Frage|Coach|Training|Ernährung/i },
];

for (const item of cases) {
  const reply = generateLocalCoachReply({
    message: item.input,
    contextText: "Gewicht: 80 kg\nKalorienziel: 2400\nProteinziel: 160 g",
    history: item.input.startsWith("Und") || item.input.startsWith("Nur")
      ? [{ role: "user", content: "Wie viel Protein brauche ich? Was statt Bankdrücken?" }]
      : [],
    directAnswer: item.direct ?? null,
  });
  assert(`case answers: ${item.input}`, item.expect.test(reply.message) && reply.message.length > 40);
  if (item.forbid) assert(`case forbids: ${item.input}`, !item.forbid.test(reply.message));
  assert(`case stays local: ${item.input}`, reply.source === "local-engine" && !/OPENAI_API_KEY/.test(reply.message));
}

assert("at least 40 quality cases", cases.length >= 40);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
