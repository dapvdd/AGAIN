import { describe, expect, it } from "vitest";
import { signInErrorMessage } from "@/lib/auth-messages";
import { formatHumanDay, formatLoggedOn, formatMoment } from "@/lib/format";
import {
  hasEnoughInsightData,
  weekdaySummary,
  type InsightTotals,
  type WeekdayInsight,
} from "@/lib/insights";
import { buildConsistency } from "@/lib/consistency";
import { isDateOnly, todayIso } from "@/lib/log-input";

function totals(daysLogged: number): InsightTotals {
  return {
    window: { start: "2026-01-01", end: "2026-01-07" },
    days: 7,
    daysLogged,
    entries: daysLogged,
    entriesPerDay: 1,
    spanDays: 7,
    firstLog: null,
    lastLog: null,
  };
}

function weekday(entries: number, daysLogged: number): WeekdayInsight {
  return { index: 2, label: "Wed", entries, daysLogged };
}

describe("signInErrorMessage", () => {
  it("names wrong credentials instead of showing the SDK string", () => {
    expect(signInErrorMessage({ message: "Invalid login credentials" })).toBe(
      "Wrong email or password.",
    );
  });

  it("asks for confirmation when the address is unconfirmed", () => {
    expect(
      signInErrorMessage({ code: "email_not_confirmed", message: "Email not confirmed" }),
    ).toContain("Confirm your email");
  });

  it("explains rate limiting", () => {
    expect(signInErrorMessage({ status: 429 })).toContain("Too many attempts");
  });

  it("reports a network failure as such", () => {
    expect(signInErrorMessage(new TypeError("Failed to fetch"))).toContain(
      "Could not reach the server",
    );
  });

  it("falls back to a neutral sentence for an unknown error", () => {
    expect(signInErrorMessage({ message: "something internal" })).toBe(
      "Sign-in failed. Try again.",
    );
  });

  it("handles a missing error", () => {
    expect(signInErrorMessage(null)).toBe("Sign-in failed. Try again.");
  });
});

describe("display formatting", () => {
  it("names a stored day as written, without a zone shift", () => {
    expect(formatLoggedOn("2026-12-09")).toBe("Wed, Dec 9, 2026");
  });

  it("labels a date field in the user's own language", () => {
    expect(formatHumanDay("2026-12-09")).toBe("9 Des 2026");
  });

  it("shows a timestamp in WIB, not UTC", () => {
    expect(formatMoment("2026-12-09T17:04:00.000Z")).toBe(
      "Dec 10, 2026, 00:04 WIB",
    );
  });

  it("returns a dash for an unreadable timestamp", () => {
    expect(formatMoment("not a date")).toBe("—");
  });
});

describe("todayIso", () => {
  it("uses the user's calendar day, which is a valid date literal", () => {
    const today = todayIso();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(isDateOnly(today)).toBe(true);
  });
});

describe("insight thresholds", () => {
  it("withholds conclusions below seven written days", () => {
    expect(hasEnoughInsightData(totals(6))).toBe(false);
  });

  it("allows conclusions at seven written days", () => {
    expect(hasEnoughInsightData(totals(7))).toBe(true);
  });
});

describe("weekdaySummary", () => {
  it("says none in words rather than printing 0 · 0d", () => {
    expect(weekdaySummary(weekday(0, 0))).toBe("none");
  });

  it("keeps singular and plural honest", () => {
    expect(weekdaySummary(weekday(1, 1))).toBe("1 log · 1 day");
    expect(weekdaySummary(weekday(3, 2))).toBe("3 logs · 2 days");
  });
});

describe("consistency future days", () => {
  it("marks days after today as future and counts them as zero", () => {
    const today = "2026-12-09";
    const consistency = buildConsistency(new Map([[today, 2]]), today);
    const days = consistency.weeks.flatMap((week) => week.days);
    const future = days.filter((day) => day.future);

    expect(future.length).toBeGreaterThan(0);
    expect(future.every((day) => day.count === 0)).toBe(true);
    expect(days.find((day) => day.date === today)?.isToday).toBe(true);
  });
});
