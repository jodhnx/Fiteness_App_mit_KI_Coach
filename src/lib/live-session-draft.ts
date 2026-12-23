export type LiveDraftSet = {
  id: string;
  exerciseLibraryId: string | null;
  exerciseName: string;
  setNumber: number;
  reps: number | null;
  weightKg: number | null;
  rpe: number | null;
  restSeconds: number | null;
  completed: boolean;
  notes: string | null;
  setKind?: string | null;
  saveState?: "ok" | "pending" | "error";
};

export type LiveDraftSession = {
  id: string;
  name: string;
  startedAt: string;
  status?: string;
  sets: LiveDraftSet[];
  workoutDayId?: string | null;
  workoutPlanId?: string | null;
};

export const liveDraftStorageKey = (sessionId: string) =>
  `nexform:live-draft:${sessionId}`;

export function mergeLiveSession(
  local: LiveDraftSession | null,
  remote: LiveDraftSession
): LiveDraftSession {
  if (!local || local.id !== remote.id) return remote;

  const localById = new Map(local.sets.map((s) => [s.id, s]));
  const merged = remote.sets.map((remoteSet) => {
    const loc = localById.get(remoteSet.id);
    if (!loc) return remoteSet;
    // Prefer local values while a patch is in flight OR local differs from remote
    // (covers debounce window before saveState flips to pending).
    const localDirty =
      loc.saveState === "pending" ||
      loc.saveState === "error" ||
      loc.weightKg !== remoteSet.weightKg ||
      loc.reps !== remoteSet.reps ||
      loc.rpe !== remoteSet.rpe ||
      loc.completed !== remoteSet.completed;
    if (localDirty) {
      return {
        ...remoteSet,
        weightKg: loc.weightKg,
        reps: loc.reps,
        rpe: loc.rpe,
        completed: loc.completed,
        saveState: loc.saveState ?? "pending",
      };
    }
    return { ...remoteSet, saveState: loc.saveState ?? "ok" };
  });

  const remoteIds = new Set(remote.sets.map((s) => s.id));
  const temps = local.sets.filter(
    (s) => s.id.startsWith("temp-set-") && !remoteIds.has(s.id)
  );

  const order = new Map(local.sets.map((set, index) => [set.id, index]));
  const ordered = [...merged, ...temps].sort((a, b) => {
    const left = order.get(a.id);
    const right = order.get(b.id);
    if (left == null || right == null) return 0;
    return left - right;
  });

  return { ...remote, sets: ordered };
}

export function nextSetNumber(sets: { setNumber: number }[]): number {
  return sets.reduce((max, s) => Math.max(max, s.setNumber), 0) + 1;
}

export function readLiveDraft(sessionId: string): LiveDraftSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(liveDraftStorageKey(sessionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveDraftSession;
    if (!parsed?.id || parsed.id !== sessionId || !Array.isArray(parsed.sets)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeLiveDraft(session: LiveDraftSession) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(liveDraftStorageKey(session.id), JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

export function clearLiveDraft(sessionId: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(liveDraftStorageKey(sessionId));
  } catch {
    /* ignore */
  }
}
