/** Assigns local exercise images on the isolated test database only. */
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
  const assigned = JSON.parse(readFileSync(".tmp-catalog/exercise-image-assigned.json", "utf8")) as Record<string, string>;
  const { prisma } = await import("../src/lib/prisma");
  let updated = 0;
  for (const [slug, imageUrl] of Object.entries(assigned)) {
    const result = await prisma.exerciseLibrary.updateMany({
      where: { slug },
      data: { imageUrl },
    });
    updated += result.count;
  }
  const withImage = await prisma.exerciseLibrary.count({ where: { imageUrl: { not: null } } });
  console.log(JSON.stringify({ assigned: Object.keys(assigned).length, updated, withImage }));
  await prisma.$disconnect();
}

main();
