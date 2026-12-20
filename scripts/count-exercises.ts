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
  const n = await prisma.exerciseLibrary.count();
  console.log("exercises", n);
  await prisma.$disconnect();
}
main();
