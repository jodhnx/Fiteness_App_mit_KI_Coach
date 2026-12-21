export function computeAvgSpeedKmh(distanceM: number | undefined, durationSec: number): number | null {
  if (!distanceM || distanceM <= 0 || durationSec <= 0) return null;
  const hours = durationSec / 3600;
  return Math.round((distanceM / 1000 / hours) * 10) / 10;
}

/** Pace only when both distance and duration are known. */
export function formatCardioPace(distanceM: number | null | undefined, durationSec: number): string | null {
  if (!distanceM || distanceM <= 0 || durationSec <= 0) return null;
  const km = distanceM / 1000;
  const speed = computeAvgSpeedKmh(distanceM, durationSec);
  const paceMin = durationSec / 60 / km;
  let minutes = Math.floor(paceMin);
  let seconds = Math.round((paceMin - minutes) * 60);
  if (seconds === 60) {
    minutes += 1;
    seconds = 0;
  }
  return `${speed?.toLocaleString("de-DE")} km/h · ${minutes}:${String(seconds).padStart(2, "0")} min/km`;
}
