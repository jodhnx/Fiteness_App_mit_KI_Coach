/**
 * Local catalog search and nutrient identity. No external requests.
 * Prints counts only.
 */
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
  const { readFileSync } = await import("node:fs");
  const { prisma } = await import("../src/lib/prisma");
  const { searchLocalFoods, importOffProductByCode } = await import("../src/lib/food/food-database-service");
  const { searchFoodProductsLocalOnly } = await import("../src/lib/food/nutrition-search-service");
  const { confirmedMacrosForQuantity } = await import("../src/lib/food/confirmed-macros");

  const foods = await prisma.foodItem.count({ where: { userId: null } });
  const meta = await prisma.foodCatalogMeta.count();
  const user = await prisma.user.findFirst({ select: { id: true } });
  if (!user) throw new Error("no user");

  const probes = ["Topfen", "Quark", "Erdäpfel", "Kartoffeln", "Paradeiser", "Tomaten", "Hendl", "Huhn"];
  const hits: Record<string, number> = {};
  for (const probe of probes) {
    const rows = await searchLocalFoods(user.id, probe, 15);
    hits[probe] = rows.length;
  }

  const fast = await searchFoodProductsLocalOnly(user.id, "Topfen", "AT");
  const leading = await prisma.foodItem.findFirst({
    where: { userId: null, barcode: { startsWith: "0" } },
    select: { barcode: true, calories: true, proteinG: true },
  });
  const barcodeHit = leading?.barcode
    ? await importOffProductByCode(leading.barcode, user.id)
    : { product: null };

  const last = await prisma.foodItem.findFirst({
    where: { userId: null },
    orderBy: { slug: "desc" },
    select: { name: true, slug: true, calories: true, proteinG: true, fiberG: true, servingG: true },
  });
  const lastHits = last ? await searchLocalFoods(user.id, last.name, 20) : [];
  const lastFound = Boolean(last && lastHits.some((row) => row.name === last.name));

  const source = JSON.parse(
    readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/02_FOOD/foods.json", "utf8")
  ) as { slug: string; calories: number; proteinG: number; fiberG: number | null }[];
  const sample = last ? source.find((row) => row.slug === last.slug) : undefined;
  const detailMatch = Boolean(
    last && sample && last.calories === sample.calories && last.proteinG === sample.proteinG
  );
  const booked = last
    ? confirmedMacrosForQuantity(
        {
          calories: last.calories,
          proteinG: last.proteinG,
          carbsG: 0,
          fatG: 0,
          servingG: last.servingG,
        },
        150
      )
    : null;
  const serving = last && last.servingG > 0 ? last.servingG : 100;
  const bookedMatch = Boolean(
    last && booked && booked.calories === Math.round(last.calories * (150 / serving))
  );

  const fiberSearch = await searchLocalFoods(user.id, last?.name ?? "Topfen", 5);
  const fiberKept = fiberSearch.some((row) => row.fiberG != null) || last?.fiberG == null;

  const portions = await prisma.foodCatalogMeta.count({
    where: { referenceUnit: "100g" },
  });

  const result = {
    foods,
    meta,
    hits,
    fastTopfen: fast.products.length,
    leadingZeroFound: Boolean(barcodeHit.product),
    leadingZeroCaloriesMatch: Boolean(
      leading && barcodeHit.product && barcodeHit.product.calories === leading.calories
    ),
    lastFound,
    detailMatch,
    bookedMatch,
    fiberKept,
    portions,
  };
  console.log(JSON.stringify(result));
  await prisma.$disconnect();

  const probesOk = probes.every((probe) => hits[probe] > 0);
  if (
    foods !== 25675 ||
    meta !== 25675 ||
    !probesOk ||
    fast.products.length < 1 ||
    !result.leadingZeroFound ||
    !result.leadingZeroCaloriesMatch ||
    !lastFound ||
    !detailMatch ||
    !bookedMatch ||
    !fiberKept ||
    portions !== 25675
  ) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "failed");
  process.exit(1);
});
