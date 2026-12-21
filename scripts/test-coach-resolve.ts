/**
 * Catalog-backed coach answers. Isolated test database only.
 */
export {};

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { resolveCoachTurn } = await import("../src/lib/coach-engine/resolve");
  let failed = 0;
  function assert(name: string, cond: boolean, detail?: unknown) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name, detail ?? "");
      return;
    }
    console.log("OK  ", name);
  }

  const user = await prisma.user.findFirst({ select: { id: true } });
  if (!user) {
    console.error("REFUSED: no local user");
    process.exit(1);
  }

  const food = await resolveCoachTurn({
    userId: user.id,
    message: "Wie viel Eiweiß haben 250 g von meinem Topfen?",
    history: [],
    contextText: "",
  });
  assert("topfen answer names protein", Boolean(food.directAnswer && /Protein/.test(food.directAnswer)), food.directAnswer);

  const alt = await resolveCoachTurn({
    userId: user.id,
    message: "Was statt Bankdrücken?",
    history: [],
    contextText: "",
  });
  assert("bench alternative names an exercise id", Boolean(alt.directAnswer && /Übungs-ID/.test(alt.directAnswer)), alt.directAnswer);

  const follow = await resolveCoachTurn({
    userId: user.id,
    message: "Nur mit Kurzhanteln.",
    history: [{ role: "user", content: "Was statt Bankdrücken?" }],
    contextText: "",
  });
  assert("dumbbell follow-up keeps bench context", Boolean(follow.directAnswer && /Kurzhantel|DUMBBELL|Bank/i.test(follow.directAnswer)), follow.directAnswer);

  const plan = await resolveCoachTurn({
    userId: user.id,
    message: "Mach mir drei Trainingstage und zwei Läufe, Donnerstag und Sonntag.",
    history: [],
    contextText: "",
  });
  assert("plan stays unsaved", Boolean(plan.directAnswer && /nicht gespeichert|Bestätigung/.test(plan.directAnswer)), plan.directAnswer);
  assert("plan keeps run days", Boolean(plan.directAnswer && /Donnerstag/.test(plan.directAnswer) && /Sonntag/.test(plan.directAnswer)), plan.directAnswer);

  const short = await resolveCoachTurn({
    userId: user.id,
    message: "Ich hab heute nur 25 Minuten und keine Geräte.",
    history: [],
    contextText: "",
  });
  assert("short session avoids machines", Boolean(short.directAnswer && !/MACHINE/.test(short.directAnswer)), short.directAnswer);

  if (failed) process.exit(1);
  console.log("\ncoach resolve tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
