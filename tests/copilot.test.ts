/**
 * Tests for the Copilot library (src/lib/copilot.ts).
 *
 * Everything here runs without network: the prompt builder, the response
 * extractor, the input validator, and requestCopilotDraft against a stubbed
 * fetch. The one thing these tests cannot prove is that Google answers —
 * that belongs to the live check with a real GEMINI_API_KEY.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COPILOT_NOTES_MAX_LENGTH,
  CopilotBadResponseError,
  CopilotNotConfiguredError,
  CopilotUpstreamError,
  buildCopilotPrompt,
  extractCopilotDraft,
  requestCopilotDraft,
  resolveSuggestedCategories,
  validateCopilotInput,
} from "@/lib/copilot";

const SHORT_NOTES = "gym, heavy squats, four hours of broken sleep";
const LONG_NOTES =
  "Woke at 05:30 before the house woke and went to the garage. " +
  "Four hours of broken sleep behind me, so the warm-up was slow: empty bar, " +
  "paused reps, no rush. The heavy front squats still moved. " +
  "Came back inside, made coffee, and sat with the cold light for a while.";

function geminiPayload(text: string): unknown {
  return {
    candidates: [{ content: { parts: [{ text }] } }],
  };
}

function stubFetch(response: {
  ok: boolean;
  status: number;
  payload?: unknown;
}): ReturnType<typeof vi.fn> {
  return vi.fn(async () => ({
    ok: response.ok,
    status: response.status,
    json: async () => response.payload,
  }));
}

let savedKey: string | undefined;

afterEach(() => {
  if (savedKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = savedKey;
  }
});

describe("validateCopilotInput", () => {
  it("accepts minimal notes", () => {
    const result = validateCopilotInput({ notes: "  gym was hard  " });
    expect(result).toEqual({ ok: true, input: { notes: "gym was hard" } });
  });

  it("accepts a full input", () => {
    const result = validateCopilotInput({
      notes: SHORT_NOTES,
      pillar: "GYM",
      title: "Cold garage",
      categories: ["Strength"],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.pillar).toBe("GYM");
      expect(result.input.categories).toEqual(["Strength"]);
    }
  });

  it("rejects missing, empty, and whitespace-only notes", () => {
    expect(validateCopilotInput({})).toEqual({
      ok: false,
      error: "Write a few rough notes first.",
    });
    expect(validateCopilotInput({ notes: "" })).toEqual({
      ok: false,
      error: "Write a few rough notes first.",
    });
    expect(validateCopilotInput({ notes: "   " })).toEqual({
      ok: false,
      error: "Write a few rough notes first.",
    });
    expect(validateCopilotInput("gym")).toEqual({
      ok: false,
      error: "That request could not be read.",
    });
  });

  it("rejects notes over the cap", () => {
    const result = validateCopilotInput({
      notes: "x".repeat(COPILOT_NOTES_MAX_LENGTH + 1),
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a pillar outside the seven", () => {
    const result = validateCopilotInput({ notes: SHORT_NOTES, pillar: "FOOD" });
    expect(result).toEqual({
      ok: false,
      error: "That pillar is not one of the seven.",
    });
  });

  it("rejects categories that are not strings", () => {
    const result = validateCopilotInput({
      notes: SHORT_NOTES,
      categories: ["Strength", 42],
    });
    expect(result.ok).toBe(false);
  });
});

describe("buildCopilotPrompt", () => {
  it("carries the notes, the pillar, and the JSON shape", () => {
    const prompt = buildCopilotPrompt({ notes: SHORT_NOTES, pillar: "GYM" });
    expect(prompt).toContain(SHORT_NOTES);
    expect(prompt).toContain('"GYM"');
    expect(prompt).toContain('{"draft": "..."');
    expect(prompt).toContain("No motivational-poster language");
  });

  it("asks reflective questions for short notes, not for long ones", () => {
    const shortPrompt = buildCopilotPrompt({ notes: SHORT_NOTES });
    expect(shortPrompt).toContain("also ask 1–2 short reflective questions");
    const longPrompt = buildCopilotPrompt({ notes: LONG_NOTES });
    expect(longPrompt).toContain("Do not ask questions");
  });

  it("lets the model choose a pillar when none is given", () => {
    const prompt = buildCopilotPrompt({ notes: SHORT_NOTES });
    expect(prompt).toContain("choose the one that fits best");
  });
});

describe("extractCopilotDraft", () => {
  const goodJson = JSON.stringify({
    draft: "The garage was cold and the bar was heavy.",
    title: "Heavy squats, cold garage",
    pillar: "GYM",
    categories: ["strength", "early morning"],
    questions: ["What kept you going after four hours of sleep?"],
  });

  it("parses a plain JSON reply", () => {
    const draft = extractCopilotDraft(goodJson, "GYM");
    expect(draft).toEqual({
      draft: "The garage was cold and the bar was heavy.",
      title: "Heavy squats, cold garage",
      pillar: "GYM",
      categories: ["strength", "early morning"],
      questions: ["What kept you going after four hours of sleep?"],
    });
  });

  it("finds JSON wrapped in a code fence or a sentence", () => {
    const draft = extractCopilotDraft(
      `Here is your draft:\n\`\`\`json\n${goodJson}\n\`\`\`\nHope that helps.`,
      "GYM",
    );
    expect(draft?.draft).toBe("The garage was cold and the bar was heavy.");
  });

  it("returns null when there is no JSON or no draft", () => {
    expect(extractCopilotDraft("no json here", "GYM")).toBeNull();
    expect(extractCopilotDraft("{ not json", "GYM")).toBeNull();
    expect(
      extractCopilotDraft(
        JSON.stringify({ title: "No draft", pillar: "GYM" }),
        "GYM",
      ),
    ).toBeNull();
    expect(
      extractCopilotDraft(
        JSON.stringify({ draft: "   ", pillar: "GYM" }),
        "GYM",
      ),
    ).toBeNull();
  });

  it("falls back to the input pillar when the model invents one", () => {
    const draft = extractCopilotDraft(
      JSON.stringify({
        draft: "Something happened.",
        title: "A day",
        pillar: "FOOD",
        categories: [],
        questions: [],
      }),
      "BUILD",
    );
    expect(draft?.pillar).toBe("BUILD");
  });

  it("leaves the pillar empty when neither the model nor the input has one", () => {
    const draft = extractCopilotDraft(
      JSON.stringify({
        draft: "Something happened.",
        title: "A day",
        pillar: "FOOD",
        categories: [],
        questions: [],
      }),
    );
    expect(draft?.pillar).toBe("");
  });

  it("trims categories to three and titles to eight words", () => {
    const draft = extractCopilotDraft(
      JSON.stringify({
        draft: "Something happened.",
        title: "one two three four five six seven eight nine ten",
        pillar: "GYM",
        categories: ["a", "b", "c", "d", "e"],
        questions: ["q1", "q2", "q3"],
      }),
      "GYM",
    );
    expect(draft?.title).toBe("one two three four five six seven eight");
    expect(draft?.categories).toEqual(["a", "b", "c"]);
    expect(draft?.questions).toEqual(["q1", "q2"]);
  });
});

describe("requestCopilotDraft", () => {
  it("throws not-configured when the key is missing", async () => {
    savedKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const fetchImpl = stubFetch({ ok: true, status: 200, payload: {} });
    await expect(
      requestCopilotDraft({ notes: SHORT_NOTES }, fetchImpl as never),
    ).rejects.toBeInstanceOf(CopilotNotConfiguredError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns the parsed draft on the happy path", async () => {
    savedKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "unit-test-key";
    const reply = JSON.stringify({
      draft: "The garage was cold and the bar was heavy.",
      title: "Heavy squats, cold garage",
      pillar: "GYM",
      categories: ["strength"],
      questions: [],
    });
    const fetchImpl = stubFetch({
      ok: true,
      status: 200,
      payload: geminiPayload(reply),
    });
    const draft = await requestCopilotDraft(
      { notes: SHORT_NOTES, pillar: "GYM" },
      fetchImpl as never,
    );
    expect(draft.draft).toBe("The garage was cold and the bar was heavy.");
    expect(draft.pillar).toBe("GYM");
    // The key travels in the header, never in the URL or the body.
    const url = String((fetchImpl as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).not.toContain("unit-test-key");
    expect(url).toContain("gemini-3.5-flash-lite");
  });

  it("throws upstream when Gemini answers with an error status", async () => {
    savedKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "unit-test-key";
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = stubFetch({ ok: false, status: 429, payload: {} });
    await expect(
      requestCopilotDraft({ notes: SHORT_NOTES }, fetchImpl as never),
    ).rejects.toBeInstanceOf(CopilotUpstreamError);
    // The error log carries only the status — never the notes or the key.
    expect(errorSpy).toHaveBeenCalledWith(
      "[copilot] Gemini request failed with status 429",
    );
    errorSpy.mockRestore();
  });

  it("throws bad-response when the reply has no usable text", async () => {
    savedKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "unit-test-key";
    const fetchImpl = stubFetch({
      ok: true,
      status: 200,
      payload: geminiPayload("not json at all"),
    });
    await expect(
      requestCopilotDraft({ notes: SHORT_NOTES }, fetchImpl as never),
    ).rejects.toBeInstanceOf(CopilotBadResponseError);
  });

  it("throws bad-response when the reply has no candidates", async () => {
    savedKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "unit-test-key";
    const fetchImpl = stubFetch({
      ok: true,
      status: 200,
      payload: { candidates: [] },
    });
    await expect(
      requestCopilotDraft({ notes: SHORT_NOTES }, fetchImpl as never),
    ).rejects.toBeInstanceOf(CopilotBadResponseError);
  });
});

describe("resolveSuggestedCategories", () => {
  const existing = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      user_id: "user-1",
      name: "routine",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      user_id: "user-1",
      name: "discipline",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ];

  it("selects all three when every suggestion already exists", () => {
    const plan = resolveSuggestedCategories(
      ["routine", "discipline", "recovery"],
      existing,
      [],
      [],
      "",
    );
    expect(plan.selectIds).toEqual([
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    ]);
    expect(plan.createNames).toEqual(["recovery"]);
  });

  it("queues all three for creation when none exists yet", () => {
    const plan = resolveSuggestedCategories(
      ["routine", "discipline", "recovery"],
      [],
      [],
      [],
      "",
    );
    expect(plan.selectIds).toEqual([]);
    expect(plan.createNames).toEqual(["routine", "discipline", "recovery"]);
  });

  it("matches case-insensitively and applies each name once", () => {
    const plan = resolveSuggestedCategories(
      ["Routine", "ROUTINE", "Discipline"],
      existing,
      [],
      [],
      "",
    );
    expect(plan.selectIds).toEqual([
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    ]);
    expect(plan.createNames).toEqual([]);
  });

  it("does not re-select a category the writer already picked", () => {
    const plan = resolveSuggestedCategories(
      ["routine", "recovery"],
      existing,
      ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"],
      [],
      "",
    );
    expect(plan.selectIds).toEqual([]);
    expect(plan.createNames).toEqual(["recovery"]);
  });

  it("does not queue a name already queued or already typed", () => {
    const plan = resolveSuggestedCategories(
      ["recovery", "focus", "calm"],
      existing,
      [],
      ["recovery"],
      "focus",
    );
    expect(plan.selectIds).toEqual([]);
    expect(plan.createNames).toEqual(["calm"]);
  });

  it("takes only the first three suggestions when the model returns more", () => {
    const plan = resolveSuggestedCategories(
      ["one", "two", "three", "four"],
      [],
      [],
      [],
      "",
    );
    expect(plan.createNames).toEqual(["one", "two", "three"]);
  });

  it("ignores blank suggestions", () => {
    const plan = resolveSuggestedCategories(["  ", "recovery"], [], [], [], "");
    expect(plan.createNames).toEqual(["recovery"]);
  });
});
