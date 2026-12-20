import { intervalsOverlap } from "@/lib/wearables/deduplication";
import { sleepInterval } from "@/lib/wearables/time";

export type SleepPiece = {
  startAt: Date;
  endAt: Date;
  durationSec: number;
  awakeSec: number | null;
  lightSec: number | null;
  deepSec: number | null;
  remSec: number | null;
  unspecifiedSec: number | null;
  kind: "summary" | "segment";
  timeZone: string;
};

export type SleepNight = {
  wakeDay: string;
  durationSec: number | null;
  awakeSec: number | null;
  lightSec: number | null;
  deepSec: number | null;
  remSec: number | null;
  unspecifiedSec: number | null;
  crossesMidnight: boolean;
  limitation: string | null;
};

export function inferSleepKind(row: {
  durationSec: number;
  awakeSec: number | null;
  lightSec: number | null;
  deepSec: number | null;
  remSec: number | null;
  unspecifiedSec: number | null;
}): "summary" | "segment" {
  const phases = [
    row.awakeSec,
    row.lightSec,
    row.deepSec,
    row.remSec,
    row.unspecifiedSec,
  ].filter((value) => value != null);
  if (phases.length === 1 && phases[0] === row.durationSec) return "segment";
  return "summary";
}

function isAwakeOnly(piece: SleepPiece): boolean {
  return (
    piece.kind === "segment" &&
    piece.awakeSec === piece.durationSec &&
    piece.lightSec == null &&
    piece.deepSec == null &&
    piece.remSec == null &&
    piece.unspecifiedSec == null
  );
}

function sumKnown(values: (number | null)[]): number | null {
  const present = values.filter((value): value is number => value != null);
  if (present.length === 0) return null;
  return present.reduce((sum, value) => sum + value, 0);
}

function unionSeconds(pieces: SleepPiece[]): number {
  const sorted = pieces
    .map((piece) => ({ start: piece.startAt.getTime(), end: piece.endAt.getTime() }))
    .sort((a, b) => a.start - b.start);
  if (sorted.length === 0) return 0;
  let total = 0;
  let start = sorted[0]?.start ?? 0;
  let end = sorted[0]?.end ?? 0;
  for (const next of sorted.slice(1)) {
    if (next.start < end) end = Math.max(end, next.end);
    else {
      total += end - start;
      start = next.start;
      end = next.end;
    }
  }
  total += end - start;
  return Math.round(total / 1000);
}

function overlapsAny(piece: SleepPiece, others: SleepPiece[]): boolean {
  return others.some((other) =>
    intervalsOverlap(piece.startAt, piece.endAt, other.startAt, other.endAt)
  );
}

function anyOverlap(pieces: SleepPiece[]): boolean {
  for (let i = 0; i < pieces.length; i += 1) {
    for (let j = i + 1; j < pieces.length; j += 1) {
      const left = pieces[i];
      const right = pieces[j];
      if (
        left &&
        right &&
        intervalsOverlap(left.startAt, left.endAt, right.startAt, right.endAt)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Sleep is attributed to the local wake day.
 * A summary is not added to its segments. Awake-only and in-bed time are not sleep.
 * Overlapping intervals are merged once. Missing phases stay missing.
 */
export function summarizeSleepNights(pieces: SleepPiece[]): SleepNight[] {
  const groups = new Map<string, SleepPiece[]>();
  const crossed = new Set<string>();
  for (const piece of pieces) {
    const interval = sleepInterval({
      startAt: piece.startAt,
      endAt: piece.endAt,
      timeZone: piece.timeZone,
    });
    const list = groups.get(interval.wakeDay) ?? [];
    list.push(piece);
    groups.set(interval.wakeDay, list);
    if (interval.crossesMidnight) crossed.add(interval.wakeDay);
  }

  const nights: SleepNight[] = [];
  for (const [wakeDay, list] of groups) {
    const summaries = list.filter((piece) => piece.kind === "summary");
    const segments = list.filter(
      (piece) => piece.kind === "segment" && !overlapsAny(piece, summaries)
    );
    const used = [...summaries, ...segments];
    const asleep = used.filter((piece) => !isAwakeOnly(piece));
    const summaryOverlap = anyOverlap(summaries);
    const segmentOverlap = anyOverlap(asleep.filter((piece) => piece.kind === "segment"));
    const dropped = list.length !== used.length;
    nights.push({
      wakeDay,
      durationSec: summaryOverlap
        ? null
        : segmentOverlap
          ? summaries.reduce((sum, piece) => sum + piece.durationSec, 0) +
            unionSeconds(asleep.filter((piece) => piece.kind === "segment"))
          : asleep.reduce((sum, piece) => sum + piece.durationSec, 0),
      awakeSec: summaryOverlap ? null : sumKnown(used.map((piece) => piece.awakeSec)),
      lightSec:
        summaryOverlap || segmentOverlap ? null : sumKnown(used.map((piece) => piece.lightSec)),
      deepSec:
        summaryOverlap || segmentOverlap ? null : sumKnown(used.map((piece) => piece.deepSec)),
      remSec: summaryOverlap || segmentOverlap ? null : sumKnown(used.map((piece) => piece.remSec)),
      unspecifiedSec:
        summaryOverlap || segmentOverlap
          ? null
          : sumKnown(used.map((piece) => piece.unspecifiedSec)),
      crossesMidnight: crossed.has(wakeDay),
      limitation: summaryOverlap
        ? "Überlappende Zusammenfassungen werden nicht kombiniert."
        : segmentOverlap
          ? "Überlappende Intervalle werden nicht addiert."
          : dropped
            ? "Segmente einer Zusammenfassung wurden nicht addiert."
            : null,
    });
  }
  return nights.sort((a, b) => a.wakeDay.localeCompare(b.wakeDay));
}
