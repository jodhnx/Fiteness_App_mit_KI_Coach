/** Next.js waits for this before it serves the first request. */
export async function register() {
  // The nested positive check lets the bundler drop the import from the edge build.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.NEXT_PHASE === "phase-production-build") return;
    try {
      const { detectOptionalColumns } = await import("./lib/prisma");
      await detectOptionalColumns();
    } catch (error) {
      console.error("[instrumentation]", error instanceof Error ? error.message : "failed");
    }
  }
}