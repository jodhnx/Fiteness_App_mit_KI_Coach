/** Creates one synthetic login on the isolated test database. Does not print the password. */
export {};

const url = process.env.DATABASE_URL ?? "";
const password = process.env.NEXFORM_BROWSER_PASSWORD ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase|amazonaws|pooler/i.test(url) ||
  password.length < 12
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const bcrypt = await import("bcryptjs");
  const { prisma } = await import("../src/lib/prisma");
  const suffix = process.argv[2] === "b" ? "-b" : "";
  const email = `browser-test${suffix}@example.test`;
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash,       emailVerified: new Date(),
      name: "Browser Test",
      onboardingCompletedAt: new Date(),
    },
    create: {
      email,
      name: "Browser Test",
      passwordHash,
      emailVerified: new Date(),
      onboardingCompletedAt: new Date(),
    },
  });
  console.log("seeded", email);
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.name : "seed failed");
  process.exit(1);
});
