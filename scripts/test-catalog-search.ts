/** Local catalog reachability. Prints counts only. */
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

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { normalizeCatalogText } = await import("../src/lib/catalog-search");
  const exercises = await prisma.exerciseLibrary.count();
  const foods = await prisma.foodItem.count({ where: { userId: null } });
  const bench = await prisma.exerciseLibrary.count({
    where: {
      OR: [
        { name: { contains: "Bankdrücken", mode: "insensitive" } },
        { catalogMeta: { searchText: { contains: normalizeCatalogText("Barbell Bench Press") } } },
      ],
    },
  });
  const last = await prisma.exerciseLibrary.findMany({
    orderBy: { name: "asc" },
    skip: 520,
    take: 20,
    select: { id: true },
  });
  const topfen = await prisma.foodItem.count({
    where: {
      userId: null,
      OR: [
        { name: { contains: "Topfen", mode: "insensitive" } },
        { catalogMeta: { searchText: { contains: "quark" } } },
      ],
    },
  });
  const sample = await prisma.foodItem.findFirst({
    where: { userId: null, slug: { not: "" } },
    orderBy: { slug: "asc" },
    select: { slug: true, calories: true, proteinG: true },
  });
  const source = JSON.parse(
    (await import("node:fs")).readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/02_FOOD/foods.json", "utf8")
  ) as { slug: string; calories: number; proteinG: number }[];
  const sourceRow = source.find((row) => row.slug === sample?.slug);
  const nutrientMatch = Boolean(
    sample && sourceRow && sample.calories === sourceRow.calories && sample.proteinG === sourceRow.proteinG
  );
  console.log(JSON.stringify({
    exercises,
    foods,
    benchHits: bench,
    tailPage: last.length,
    topfenOrQuark: topfen,
    nutrientMatch,
  }));
  await prisma.$disconnect();
  if (exercises !== 533 || foods !== 25675 || bench < 1 || last.length !== 13 || topfen < 1 || !nutrientMatch) {
    process.exit(1);
  }
}

main();
