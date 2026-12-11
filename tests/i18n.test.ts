/**
 * Tests for the EN/ID language support (src/lib/i18n.ts, the language
 * provider/toggle, and the locale-aware formatters).
 *
 * Everything here runs without network and without a browser: the dictionary
 * itself, locale detection, the persistence helper, and the date formatters.
 * What these tests cannot prove is a click on the toggle moving a real page —
 * that belongs to the live browser check with a signed-in session.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import {
  DICT_KEYS,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  detectLocale,
  parseLocale,
  t,
  writeLocaleChoice,
  type Locale,
} from "@/lib/i18n";
import {
  formatHumanDay,
  formatLoggedOn,
  formatMoment,
} from "@/lib/format";
import { monthLabel, weekdayLabels } from "@/lib/calendar";

// The provider reads the router to refresh the page after a switch; in a
// unit test there is no App Router, so the hook is stubbed to a no-op
// refresh instead of navigating. (A static-markup test cannot click the
// toggle; the click path is covered by the live browser check.)
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
}));

import { LanguageProvider, useLanguage } from "@/components/language-provider";
import { LanguageToggle } from "@/components/language-toggle";

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe("dictionary completeness", () => {
  it("every key has a non-empty English and Indonesian string", () => {
    expect(DICT_KEYS.length).toBeGreaterThan(0);
    for (const key of DICT_KEYS) {
      const en = t("en", key);
      const id = t("id", key);
      expect(en, `${key} (en)`).not.toBe("");
      expect(id, `${key} (id)`).not.toBe("");
      // A lookup that fell back to the key itself means the entry is missing.
      expect(en, `${key} (en)`).not.toBe(key);
      expect(id, `${key} (id)`).not.toBe(key);
    }
  });

  it("interpolated placeholders match between locales", () => {
    for (const key of DICT_KEYS) {
      expect(placeholders(t("id", key)), `${key} placeholders`).toEqual(
        placeholders(t("en", key)),
      );
    }
  });

  it("the two languages actually differ where they should", () => {
    // A spot check that the Indonesian strings are translations, not copies
    // of the English ones pasted twice.
    expect(t("id", "nav.logs")).toBe("Catatan");
    expect(t("id", "logs.empty")).toBe("Belum ada catatan.");
    expect(t("id", "form.save")).toBe("Simpan");
    expect(t("id", "search.button")).toBe("Cari");
    expect(t("id", "copilot.helpMeWrite")).toBe("Bantu aku menulis");
    // Brand and pillar-adjacent lines stay English on purpose.
    expect(t("id", "history.emptyAgain")).toBe("LAGI.");
  });
});

describe("parseLocale / detectLocale", () => {
  it("accepts only the two known locales", () => {
    expect(parseLocale("en")).toBe("en");
    expect(parseLocale("id")).toBe("id");
    expect(parseLocale("fr")).toBeNull();
    expect(parseLocale("")).toBeNull();
    expect(parseLocale(null)).toBeNull();
    expect(parseLocale(undefined)).toBeNull();
  });

  it("first visit follows the browser's first language", () => {
    expect(detectLocale("id-ID,id;q=0.9,en;q=0.8")).toBe("id");
    expect(detectLocale("id")).toBe("id");
    // The legacy code for Indonesian.
    expect(detectLocale("in-ID")).toBe("id");
    expect(detectLocale("en-US,en;q=0.9")).toBe("en");
    expect(detectLocale("en")).toBe("en");
    expect(detectLocale(null)).toBe("en");
    expect(detectLocale("")).toBe("en");
    // A later range does not win over the first one.
    expect(detectLocale("en-US,id;q=0.9")).toBe("en");
  });
});

describe("writeLocaleChoice", () => {
  let cookieStore = "";
  const storage = new Map<string, string>();

  beforeEach(() => {
    cookieStore = "";
    storage.clear();
    vi.stubGlobal("document", {
      get cookie() {
        return cookieStore;
      },
      set cookie(value: string) {
        cookieStore = value;
      },
    });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists the choice to the cookie the server reads and to localStorage", () => {
    writeLocaleChoice("id");
    expect(cookieStore).toContain(`${LOCALE_COOKIE}=id`);
    expect(cookieStore).toContain("path=/");
    expect(storage.get(LOCALE_STORAGE_KEY)).toBe("id");

    writeLocaleChoice("en");
    expect(cookieStore).toContain(`${LOCALE_COOKIE}=en`);
    expect(storage.get(LOCALE_STORAGE_KEY)).toBe("en");
  });

  it("is a no-op where there is no document or storage", () => {
    vi.unstubAllGlobals();
    expect(() => writeLocaleChoice("id")).not.toThrow();
  });
});

describe("locale-aware dates", () => {
  it("formats the same day in English and Indonesian abbreviations", () => {
    expect(formatLoggedOn("2026-12-11", "en")).toBe("Fri, Dec 11, 2026");
    // Indonesian puts the day before the month; the page's CSS uppercases
    // the result, so on screen this reads "JUM, 11 DES 2026".
    expect(formatLoggedOn("2026-12-11", "id")).toBe("Jum, 11 Des 2026");
    expect(formatLoggedOn("2026-09-29", "en")).toBe("Tue, Sep 29, 2026");
    expect(formatLoggedOn("2026-09-29", "id")).toBe("Sel, 29 Sep 2026");
  });

  it("keeps the WIB timezone in both languages", () => {
    // 14:04 UTC is 21:04 in Jakarta, whatever the language.
    expect(formatMoment("2026-09-29T14:04:00.000Z", "en")).toBe(
      "Sep 29, 2026, 21:04 WIB",
    );
    expect(formatMoment("2026-09-29T14:04:00.000Z", "id")).toBe(
      "29 Sep 2026, 21.04 WIB",
    );
  });

  it("formats the quick-log day label per locale", () => {
    expect(formatHumanDay("2026-12-09", "en")).toBe("Dec 9, 2026");
    expect(formatHumanDay("2026-12-09", "id")).toBe("9 Des 2026");
    // The default stays Indonesian, as it was before the language switch:
    // this label was deliberately in the user's own language even when the
    // rest of the app was English.
    expect(formatHumanDay("2026-12-09")).toBe("9 Des 2026");
  });

  it("names months and weekdays per locale", () => {
    expect(monthLabel({ year: 2026, month: 12 }, "en")).toBe("December 2026");
    expect(monthLabel({ year: 2026, month: 12 }, "id")).toBe("Desember 2026");
    expect(weekdayLabels("en")).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(weekdayLabels("id")).toEqual([
      "Sen",
      "Sel",
      "Rab",
      "Kam",
      "Jum",
      "Sab",
      "Min",
    ]);
  });
});

/* eslint-disable react/no-children-prop -- createElement's props type
   requires the provider's `children` in the props object, because the
   component declares it required; passing it as a third argument fails
   the typecheck. */
describe("language provider and toggle", () => {
  it("renders the toggle with the seeded locale pressed", () => {
    const idHtml = renderToStaticMarkup(
      createElement(LanguageProvider, {
        initialLocale: "id",
        children: createElement(LanguageToggle),
      }),
    );
    expect(idHtml).toContain("EN");
    expect(idHtml).toContain("ID");
    expect(idHtml).toMatch(/aria-pressed="true"[^>]*>ID</);
    expect(idHtml).toMatch(/aria-pressed="false"[^>]*>EN</);

    const enHtml = renderToStaticMarkup(
      createElement(LanguageProvider, {
        initialLocale: "en",
        children: createElement(LanguageToggle),
      }),
    );
    expect(enHtml).toMatch(/aria-pressed="true"[^>]*>EN</);
    expect(enHtml).toMatch(/aria-pressed="false"[^>]*>ID</);
  });

  it("labels the toggle group in the seeded language", () => {
    const idHtml = renderToStaticMarkup(
      createElement(LanguageProvider, {
        initialLocale: "id",
        children: createElement(LanguageToggle),
      }),
    );
    expect(idHtml).toContain('aria-label="Bahasa"');
    const enHtml = renderToStaticMarkup(
      createElement(LanguageProvider, {
        initialLocale: "en",
        children: createElement(LanguageToggle),
      }),
    );
    expect(enHtml).toContain('aria-label="Language"');
  });

  it("falls back to English outside a provider instead of throwing", () => {
    function Probe() {
      const { t: translate } = useLanguage();
      return createElement("span", null, translate("nav.logs"));
    }
    const html = renderToStaticMarkup(createElement(Probe));
    expect(html).toBe("<span>Logs</span>");
  });

  it("hands the provider locale to its children", () => {
    function Probe() {
      const { locale, t: translate } = useLanguage();
      return createElement("span", null, `${locale}:${translate("nav.logs")}`);
    }
    const html = renderToStaticMarkup(
      createElement(LanguageProvider, {
        initialLocale: "id" as Locale,
        children: createElement(Probe),
      }),
    );
    expect(html).toBe("<span>id:Catatan</span>");
  });
});
/* eslint-enable react/no-children-prop */
