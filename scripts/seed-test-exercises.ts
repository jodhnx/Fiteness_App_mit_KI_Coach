/** Minimal synthetic exercise library so catalog plans can be created on the test database. */
export {};

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase|amazonaws|pooler/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

const rows = [
  ["barbell-back-squat", "Kniebeuge", "LEGS", "BARBELL"],
  ["barbell-bench-press", "Bankdrücken", "CHEST", "BARBELL"],
  ["bent-over-barbell-row", "Langhantelrudern", "BACK", "BARBELL"],
  ["overhead-press", "Schulterdrücken", "SHOULDERS", "BARBELL"],
  ["plank", "Unterarmstütz", "ABS", "BODYWEIGHT"],
  ["barbell-deadlift", "Kreuzheben", "BACK", "BARBELL"],
  ["incline-dumbbell-press", "Schrägbankdrücken", "CHEST", "DUMBBELL"],
  ["lat-pulldown", "Latzug", "BACK", "CABLE"],
  ["walking-lunge", "Ausfallschritte", "LEGS", "BODYWEIGHT"],
  ["barbell-curl", "Langhantelcurl", "BICEPS", "BARBELL"],
  ["leg-press", "Beinpresse", "LEGS", "MACHINE"],
  ["pull-up", "Klimmzug", "BACK", "BODYWEIGHT"],
  ["lateral-raise", "Seitheben", "SHOULDERS", "DUMBBELL"],
  ["romanian-deadlift", "Rumänisches Kreuzheben", "LEGS", "BARBELL"],
  ["tricep-pushdown", "Trizepsdrücken", "TRICEPS", "CABLE"],
] as const;

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  for (const [slug, name, muscleGroup, equipment] of rows) {
    await prisma.exerciseLibrary.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name,
        muscleGroup,
        equipment,
        difficulty: "BEGINNER",
        description: "Synthetische Übung für die lokale Testdatenbank.",
        instructions: "Nur für Tests.",
        primaryMuscles: [muscleGroup],
        secondaryMuscles: [],
      },
    });
  }
  console.log("seeded", rows.length);
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "seed failed");
  process.exit(1);
});
