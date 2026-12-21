export {};
const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test")
) {
  console.error("REFUSED");
  process.exit(1);
}
async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const total = await prisma.exerciseLibrary.count();
  const withImage = await prisma.exerciseLibrary.count({ where: { imageUrl: { not: null } } });
  const remote = await prisma.exerciseLibrary.count({
    where: { imageUrl: { startsWith: "https://" } },
  });
  const local = await prisma.exerciseLibrary.count({
    where: { imageUrl: { startsWith: "/" } },
  });
  console.log(JSON.stringify({ total, withImage, remote, local, missing: total - withImage }));
  await prisma.$disconnect();
}
main();
