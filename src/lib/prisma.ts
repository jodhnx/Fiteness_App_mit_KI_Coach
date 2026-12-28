import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, type PoolConfig } from "pg";
import {
  maskDatabaseUrl,
  getRuntimeDatabaseUrl,
  getSafeDbConnectionMeta,
  flattenErrorMessage,
  parseDatabaseUrl,
} from "@/lib/database-url";
import { isDatabaseConnectionError } from "@/lib/prisma-errors";
import {
  OPTIONAL_COLUMNS,
  omitConfig,
  resolveMissingColumns,
  stripColumns,
  type MissingColumns,
} from "@/lib/optional-columns";
import {
  logDatabaseConnected,
  logDatabaseError,
  logDatabaseQueryStart,
  logDatabaseQuerySuccess,
} from "@/lib/db-log";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
  missingColumns: MissingColumns | undefined;
  columnsCheckedAt: number | undefined;
};

let pool: Pool | undefined = globalForPrisma.pool;
let client: PrismaClient | undefined = globalForPrisma.prisma;

function getConnectionString(): string {
  return getRuntimeDatabaseUrl();
}

/**
 * Prefer discrete host/user/password over connectionString.
 * Passwords with `#`/`@` break URI parsing if not perfectly encoded;
 * Supabase pooler user `postgres.<ref>` is safer as an explicit field.
 */
function poolConfig(connectionString: string): PoolConfig {
  const isSupabase = /supabase\.(co|com)/i.test(connectionString);
  const isVercel = Boolean(process.env.VERCEL);
  const serverless =
    isVercel || process.env.NODE_ENV === "production";
  const parsed = parseDatabaseUrl(connectionString);

  return {
    user: parsed.user,
    password: parsed.password,
    host: parsed.host,
    port: Number(parsed.port) || 5432,
    database: parsed.database,
    // Fail fast in serverless instead of hanging the login request.
    // max 3 stays under Supabase transaction-pooler pressure per instance.
    connectionTimeoutMillis: serverless ? 8_000 : 15_000,
    idleTimeoutMillis: serverless ? 10_000 : 20_000,
    max: serverless ? 3 : 5,
    keepAlive: true,
    allowExitOnIdle: !isVercel,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
  };
}

function createPool(): Pool {
  const connectionString = getConnectionString();
  const meta = getSafeDbConnectionMeta();
  console.error(
    JSON.stringify({
      tag: "[db]",
      phase: "pool_create",
      ...meta,
      connectionStringMasked: maskDatabaseUrl(connectionString),
    })
  );

  const p = new Pool(poolConfig(connectionString));

  p.on("error", (err) => {
    logDatabaseError(err);
    void resetPrismaClient();
  });

  return p;
}

function buildPrismaClient(): PrismaClient {
  pool = pool ?? globalForPrisma.pool ?? createPool();
  const adapter = new PrismaPg(pool);
  const log: ("error" | "warn")[] =
    process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];
  const missing = globalForPrisma.missingColumns ?? {};
  const absent = new Set(Object.values(missing).flat());
  // Without the additive migration every default read would request absent columns.
  const prismaClient =
    absent.size === 0
      ? new PrismaClient({ adapter, log })
      : (new PrismaClient({ adapter, log, omit: omitConfig(missing) }).$extends({
          query: {
            $allModels: {
              $allOperations: ({ args, query }) => query(stripColumns(args, absent)),
            },
          },
        }) as unknown as PrismaClient);

  // Always reuse on warm serverless instances / HMR
  globalForPrisma.pool = pool;
  globalForPrisma.prisma = prismaClient;

  return prismaClient;
}

export async function resetPrismaClient(): Promise<void> {
  if (client) {
    await client.$disconnect().catch((e) => logDatabaseError(e));
    client = undefined;
    globalForPrisma.prisma = undefined;
  }
  if (pool) {
    await pool.end().catch((e) => logDatabaseError(e));
    pool = undefined;
    globalForPrisma.pool = undefined;
  }
}

const LEGACY_RECHECK_MS = 60_000;

/** One small query per process start. Runs from instrumentation before the first request. */
export async function detectOptionalColumns(): Promise<MissingColumns> {
  globalForPrisma.columnsCheckedAt = Date.now();
  const before = JSON.stringify(globalForPrisma.missingColumns ?? {});
  if (!pool) getPrismaClient();
  const tables = Object.values(OPTIONAL_COLUMNS).map((entry) => entry.table);
  try {
    const result = await pool!.query<{ table_name: string; column_name: string }>(
      `SELECT table_name, column_name FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = ANY($1)`,
      [tables]
    );
    // No rows means the tables are not visible, not that columns are missing.
    if (result.rows.length === 0) return globalForPrisma.missingColumns ?? {};
    const missing = resolveMissingColumns(result.rows);
    globalForPrisma.missingColumns = missing;
    if (JSON.stringify(missing) !== before) {
      // Rebuild the client on the same pool so running queries can finish.
      client = undefined;
      globalForPrisma.prisma = undefined;
      if (Object.keys(missing).length) {
        console.warn("[db] additive migration missing, running compatible", missing);
      }
    }
    return missing;
  } catch (error) {
    logDatabaseError(error);
    return globalForPrisma.missingColumns ?? {};
  }
}

export function getPrismaClient(): PrismaClient {
  const missing = globalForPrisma.missingColumns;
  if (
    missing &&
    Object.keys(missing).length > 0 &&
    Date.now() - (globalForPrisma.columnsCheckedAt ?? 0) > LEGACY_RECHECK_MS
  ) {
    void detectOptionalColumns();
  }
  if (!client) {
    client = globalForPrisma.prisma ?? buildPrismaClient();
  }
  return client;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const db = getPrismaClient();
    const value = Reflect.get(db, prop, receiver) as unknown;
    if (typeof value === "function") {
      return (value as (...args: unknown[]) => unknown).bind(db);
    }
    return value;
  },
});

async function tryPgPing(connectionString: string): Promise<{ ok: boolean; error?: string }> {
  const probe = new Pool({
    ...poolConfig(connectionString),
    max: 1,
  });
  try {
    await probe.query("SELECT 1");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: flattenErrorMessage(e) };
  } finally {
    await probe.end().catch((e) => logDatabaseError(e));
  }
}

export async function pingDatabase(): Promise<boolean> {
  const verboseDb =
    process.env.NODE_ENV === "development" && process.env.DEBUG_DB === "1";
  if (verboseDb) logDatabaseQueryStart("ping");

  let connectionString: string;
  try {
    connectionString = getConnectionString();
  } catch (e) {
    logDatabaseError(e);
    return false;
  }

  const ping = await tryPgPing(connectionString);
  if (!ping.ok) {
    logDatabaseError(
      `Supabase ping failed (${maskDatabaseUrl(connectionString)}): ${ping.error ?? "unknown"}`
    );
    await resetPrismaClient();
    return false;
  }

  try {
    await getPrismaClient().$queryRaw`SELECT 1`;
    if (verboseDb) {
      logDatabaseConnected();
      logDatabaseQuerySuccess("ping");
    }
    return true;
  } catch (error) {
    logDatabaseError(error);
    await resetPrismaClient();
    return false;
  }
}

const RETRY_DELAY_MS = [300, 600, 1200];

export async function dbQuery<T>(
  label: string,
  fn: (db: PrismaClient) => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  const verboseDb =
    process.env.NODE_ENV === "development" && process.env.DEBUG_DB === "1";
  if (verboseDb) logDatabaseQueryStart(label);
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn(getPrismaClient());
      if (verboseDb) logDatabaseQuerySuccess(label);
      return result;
    } catch (error) {
      lastError = error;
      logDatabaseError(error);

      if (isDatabaseConnectionError(error) && attempt < maxAttempts) {
        await resetPrismaClient();
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS[attempt - 1] ?? 1200));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}
