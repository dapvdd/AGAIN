import { describe, expect, it } from "vitest";
import {
  MASTER_DEFAULT_LINES,
  MASTER_FIRST_LOG_LINE,
  MASTER_STREAK_30_LINE,
  MASTER_STREAK_7_LINE,
  pickMasterLine,
} from "@/lib/master";

describe("pickMasterLine", () => {
  it("a thirty-day streak outranks everything", () => {
    expect(
      pickMasterLine({ streak: 30, firstLogOfDay: true, date: "2026-12-09" }),
    ).toBe(MASTER_STREAK_30_LINE);
    expect(
      pickMasterLine({ streak: 45, firstLogOfDay: false, date: "2026-12-09" }),
    ).toBe(MASTER_STREAK_30_LINE);
  });

  it("a seven-day streak outranks the first log of the day", () => {
    expect(
      pickMasterLine({ streak: 7, firstLogOfDay: true, date: "2026-12-09" }),
    ).toBe(MASTER_STREAK_7_LINE);
    expect(
      pickMasterLine({ streak: 12, firstLogOfDay: false, date: "2026-12-09" }),
    ).toBe(MASTER_STREAK_7_LINE);
  });

  it("the first log of the day gets its own line", () => {
    expect(
      pickMasterLine({ streak: 3, firstLogOfDay: true, date: "2026-12-09" }),
    ).toBe(MASTER_FIRST_LOG_LINE);
  });

  it("otherwise the line rotates deterministically by date", () => {
    const line = pickMasterLine({
      streak: 0,
      firstLogOfDay: false,
      date: "2026-12-09",
    });
    expect(MASTER_DEFAULT_LINES).toContain(line);
    // Same day, same line — no randomness between renders.
    expect(
      pickMasterLine({ streak: 0, firstLogOfDay: false, date: "2026-12-09" }),
    ).toBe(line);
    // Neighbouring days walk the list one step at a time.
    const next = pickMasterLine({
      streak: 0,
      firstLogOfDay: false,
      date: "2026-12-10",
    });
    expect(next).toBe(
      MASTER_DEFAULT_LINES[
        (MASTER_DEFAULT_LINES.indexOf(
          line as (typeof MASTER_DEFAULT_LINES)[number],
        ) +
          1) %
          MASTER_DEFAULT_LINES.length
      ],
    );
  });

  it("a broken date still gets a line instead of throwing", () => {
    expect(
      pickMasterLine({ streak: 0, firstLogOfDay: false, date: "not-a-date" }),
    ).toBe(MASTER_DEFAULT_LINES[0]);
  });
});
