export type AlertKind = "halfway" | "ten-seconds" | "finished";

export const MIN_DURATION_SECONDS = 15;
export const MAX_DURATION_SECONDS = 30 * 60;

export function formatTime(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getProgress(remainingMs: number, durationMs: number) {
  if (durationMs <= 0) return 0;
  return Math.min(100, Math.max(0, ((durationMs - remainingMs) / durationMs) * 100));
}

export function getCrossedAlert(
  previousMs: number,
  nextMs: number,
  durationMs: number,
): AlertKind | null {
  if (previousMs > 0 && nextMs <= 0) return "finished";
  if (previousMs > 10_000 && nextMs <= 10_000) return "ten-seconds";

  const halfwayMs = durationMs / 2;
  if (previousMs > halfwayMs && nextMs <= halfwayMs) return "halfway";

  return null;
}

export function normalizeDuration(minutes: number, seconds: number) {
  const safeMinutes = Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0;
  const safeSeconds = Number.isFinite(seconds) ? Math.min(59, Math.max(0, Math.floor(seconds))) : 0;
  const total = safeMinutes * 60 + safeSeconds;

  return Math.min(MAX_DURATION_SECONDS, Math.max(MIN_DURATION_SECONDS, total));
}
