/**
 * The Master — the old assassin who teaches the archive's keeper.
 *
 * Pure functions only: given a streak, whether today already holds its first
 * log, and today's date, the line is decided. The date rotation is
 * deterministic (days since the epoch, modulo the line count), so the same
 * day always hears the same line and the next morning hears another — no
 * randomness, no storage, nothing to drift between renders.
 *
 * His lines are in Indonesian, the user's own words. They are the one place
 * in the app where the copy is not English.
 */

/** The everyday lines, rotated one per day. */
export const MASTER_DEFAULT_LINES = [
  "Bagus. Lanjutkan.",
  "Hari ini kau berdiri lagi.",
  "Catat. Besok ulangi.",
  "Tidak ada jalan pintas. Hanya hari ini.",
  "Tenang. Tajam. Terus.",
] as const;

/** The first log of a day: the hardest step is already behind you. */
export const MASTER_FIRST_LOG_LINE =
  "Langkah pertama selalu yang tersulit. Sudah kau lewati.";

/** A week without a break: the blade is starting to sharpen. */
export const MASTER_STREAK_7_LINE =
  "Tujuh hari tanpa putus. Pedangmu mulai tajam.";

/** A month without a break: the student has become a swordsman. */
export const MASTER_STREAK_30_LINE =
  "Tiga puluh hari. Seorang murid menjadi pendekar.";

export interface MasterLineInput {
  /** Consecutive written days ending today (or yesterday, if today is open). */
  streak: number;
  /** Whether today already holds its first log. */
  firstLogOfDay: boolean;
  /** Today's date, `YYYY-MM-DD`, in the user's timezone. */
  date: string;
}

/**
 * Which line the Master speaks. Milestones outrank the daily rotation: a
 * thirty-day run is rarer than a first log, and a seven-day run rarer still.
 */
export function pickMasterLine({
  streak,
  firstLogOfDay,
  date,
}: MasterLineInput): string {
  if (streak >= 30) {
    return MASTER_STREAK_30_LINE;
  }
  if (streak >= 7) {
    return MASTER_STREAK_7_LINE;
  }
  if (firstLogOfDay) {
    return MASTER_FIRST_LOG_LINE;
  }
  return MASTER_DEFAULT_LINES[dayNumber(date) % MASTER_DEFAULT_LINES.length];
}

/**
 * A date as a count of days since the epoch, in UTC so the rotation is the
 * same on every machine. Invalid input falls back to day zero rather than
 * throwing — the Master has a line for every day, including a broken one.
 */
function dayNumber(date: string): number {
  const parts = date.split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return 0;
  }
  const [year, month, day] = parts;
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}
