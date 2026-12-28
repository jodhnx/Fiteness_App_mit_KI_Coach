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

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  const visible = await prisma.exerciseLibrary.count({ where: { isArchived: false } });
  const archived = await prisma.exerciseLibrary.count({ where: { isArchived: true } });
  const guide = await prisma.exerciseLibrary.count({
    where: { catalogSource: "workout-guide", isArchived: false },
  });
  const oldVisible = await prisma.exerciseLibrary.count({
    where: { isArchived: false, catalogSource: { not: "workout-guide" }, NOT: { slug: { startsWith: "custom-" } } },
  });
  const danglingSets = await prisma.workoutSet.count({
    where: { exerciseLibraryId: { not: null }, exercise: null },
  });
  const sets = await prisma.workoutSet.count();
  const plans = await prisma.workoutExercise.count();
  const records = await prisma.personalRecord.count();
  const favs = await prisma.favoriteExercise.count();
  const bench = await prisma.exerciseLibrary.findFirst({
    where: { slug: "bench-press", isArchived: false },
    select: { name: true, imageUrl: true },
  });
  console.log(
    JSON.stringify({
      visible,
      archived,
      guide,
      oldVisible,
      danglingSets,
      sets,
      plans,
      records,
      favs,
      bench,
    })
  );
  await prisma.$disconnect();
  if (visible !== 302 || guide !== 302 || oldVisible !== 0 || danglingSets !== 0 || bench?.name !== "Bankdrücken") {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
