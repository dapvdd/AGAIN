import Image from "next/image";
import { getLogDatesBetween, getLogsByDate } from "@/lib/logs";
import { buildConsistency, consistencyWindow } from "@/lib/consistency";
import { todayIso } from "@/lib/log-input";
import { pickMasterLine } from "@/lib/master";

/**
 * The Master speaks — one short stoic line in Indonesian, beside his ink
 * portrait, when the day already holds writing.
 *
 * A server component that reads its own data, so any page can drop it in
 * with a single line. It never breaks the page it sits on: no logs today
 * means no card, and a read that fails means no card either — the Master
 * keeps his counsel rather than crashing the archive.
 *
 * Where he appears:
 * - the Logs list and the Consistency page, whenever today is written;
 * - a log's detail page, when the log is from today — which is where a save
 *   lands, so he is the first thing read after writing.
 */
export async function MasterNote({
  forDate,
  isFirstToday,
}: {
  /**
   * When given, the card only renders if this date is today. A log's detail
   * page passes its own date, so the Master only speaks on today's logs.
   */
  forDate?: string;
  /**
   * Whether the log on show is the first one written today. When omitted,
   * it is derived from how many logs today holds.
   */
  isFirstToday?: boolean;
}) {
  const today = todayIso();

  if (forDate !== undefined && forDate !== today) {
    return null;
  }

  let todayCount: number;
  let streak: number;
  try {
    const [todayLogs, computedStreak] = await Promise.all([
      getLogsByDate(today),
      currentStreak(today),
    ]);
    todayCount = todayLogs.length;
    streak = computedStreak;
  } catch {
    // The archive could not be read. Say nothing rather than fail the page.
    return null;
  }

  if (todayCount === 0) {
    return null;
  }

  const line = pickMasterLine({
    streak,
    firstLogOfDay: isFirstToday ?? todayCount === 1,
    date: today,
  });

  return (
    <aside
      aria-label="A word from the Master"
      className="anim-master mb-8 flex items-start gap-4 rounded-[2px] border border-zinc-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <Image
        src="/images/master.jpg"
        alt="The Master — an old hooded assassin, the keeper's teacher"
        width={1600}
        height={1600}
        className="h-16 w-16 shrink-0 rounded-[2px] object-cover"
      />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
          The Master
        </p>
        <p className="mt-1.5 text-sm leading-6 text-zinc-900 dark:text-zinc-50">
          {line}
        </p>
      </div>
    </aside>
  );
}

/**
 * The current streak, measured the same way the Consistency page measures
 * it: consecutive written days ending today, or yesterday when today is
 * still open. A day that has not happened yet cannot break anything.
 */
async function currentStreak(today: string): Promise<number> {
  const window = consistencyWindow(today);
  if (window === null) {
    return 0;
  }
  const dates = await getLogDatesBetween(window.start, window.endExclusive);
  const counts = new Map<string, number>();
  for (const date of dates) {
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return buildConsistency(counts, today).currentStreak;
}
