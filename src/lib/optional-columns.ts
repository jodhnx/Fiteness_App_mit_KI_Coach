/**
 * Additive columns that may be missing until the SQL migration was applied.
 * Property names are unique to their model, so they can be stripped at any depth.
 */
export const OPTIONAL_COLUMNS = {
  workoutSet: { table: "WorkoutSet", columns: ["setKind"] },
  progressPhoto: { table: "ProgressPhoto", columns: ["clientUploadId"] },
  exerciseLibrary: {
    table: "ExerciseLibrary",
    columns: ["nameEn", "aliases", "externalId", "catalogSource", "isArchived"],
  },
  profile: {
    table: "Profile",
    columns: [
      "locale",
      "unitPrefs",
      "calorieMode",
      "caloriePace",
      "weeklyWeightChangeKg",
      "fiberTargetG",
      "adaptiveCalories",
      "manualCalorieTarget",
    ],
  },
} as const;

export type OptionalModel = keyof typeof OPTIONAL_COLUMNS;
export type MissingColumns = Partial<Record<OptionalModel, string[]>>;

export function resolveMissingColumns(
  rows: { table_name: string; column_name: string }[]
): MissingColumns {
  const present = new Set(rows.map((row) => `${row.table_name}.${row.column_name}`));
  const missing: MissingColumns = {};
  for (const [model, { table, columns }] of Object.entries(OPTIONAL_COLUMNS)) {
    const absent = columns.filter((column) => !present.has(`${table}.${column}`));
    if (absent.length) missing[model as OptionalModel] = [...absent];
  }
  return missing;
}

export function omitConfig(missing: MissingColumns) {
  return Object.fromEntries(
    Object.entries(missing).map(([model, columns]) => [
      model,
      Object.fromEntries((columns ?? []).map((column) => [column, true])),
    ])
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/** Removes absent columns from select, where, data and nested writes. JSON payloads stay untouched. */
export function stripColumns<T>(args: T, names: ReadonlySet<string>): T {
  if (Array.isArray(args)) return args.map((item) => stripColumns(item, names)) as T;
  if (!isPlainObject(args)) return args;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(args)) {
    if (names.has(key)) continue;
    out[key] = key === "payload" ? value : stripColumns(value, names);
  }
  return out as T;
}
