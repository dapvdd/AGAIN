/**
 * Tests for POST /api/copilot/draft.
 *
 * The session check is mocked (the route's auth boundary is already covered
 * by the export route's own tests and the live sign-in check); the model is
 * a stubbed fetch. No test talks to Google or to Supabase.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/copilot/draft/route";
import { CURRENT_USER } from "./support/fixtures";

const harness = vi.hoisted(() => ({
  getUser: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: harness.getUser,
}));

const SHORT_NOTES = "gym, heavy squats, four hours of broken sleep";

function geminiReply(text: string): unknown {
  return {
    candidates: [{ content: { parts: [{ text }] } }],
  };
}

function draftJson(): string {
  return JSON.stringify({
    draft: "The garage was cold and the bar was heavy.",
    title: "Heavy squats, cold garage",
    pillar: "GYM",
    categories: ["strength"],
    questions: ["What kept you going after four hours of sleep?"],
  });
}

function postRequest(body: unknown): Request {
  return new Request("http://localhost/api/copilot/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

let savedKey: string | undefined;

beforeEach(() => {
  savedKey = process.env.GEMINI_API_KEY;
  harness.getUser.mockReset();
  harness.fetch.mockReset();
  vi.stubGlobal("fetch", harness.fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  if (savedKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = savedKey;
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/copilot/draft", () => {
  it("answers 401 when signed out", async () => {
    harness.getUser.mockResolvedValue(null);
    const response = await POST(postRequest({ notes: SHORT_NOTES }) as never);
    expect(response.status).toBe(401);
    expect(harness.fetch).not.toHaveBeenCalled();
  });

  it("answers 503 when the key is not configured", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    delete process.env.GEMINI_API_KEY;
    const response = await POST(postRequest({ notes: SHORT_NOTES }) as never);
    expect(response.status).toBe(503);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.error).toBe("copilot_not_configured");
    expect(harness.fetch).not.toHaveBeenCalled();
  });

  it("returns the parsed draft on the happy path", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    harness.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => geminiReply(draftJson()),
    });
    const response = await POST(
      postRequest({ notes: SHORT_NOTES, pillar: "GYM" }) as never,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.draft).toBe("The garage was cold and the bar was heavy.");
    expect(body.title).toBe("Heavy squats, cold garage");
    expect(body.pillar).toBe("GYM");
    expect(body.categories).toEqual(["strength"]);
    expect(body.questions).toEqual([
      "What kept you going after four hours of sleep?",
    ]);
  });

  it("falls back to the input pillar when the model invents one", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    const invented = JSON.stringify({
      draft: "Something happened.",
      title: "A day",
      pillar: "FOOD",
      categories: [],
      questions: [],
    });
    harness.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => geminiReply(invented),
    });
    const response = await POST(
      postRequest({ notes: SHORT_NOTES, pillar: "BUILD" }) as never,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.pillar).toBe("BUILD");
  });

  it("answers 502 when the model reply cannot be read as a draft", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    harness.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => geminiReply("not json at all"),
    });
    const response = await POST(postRequest({ notes: SHORT_NOTES }) as never);
    expect(response.status).toBe(502);
  });

  it("answers 502 when Gemini answers with an error status", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    harness.fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    });
    const response = await POST(postRequest({ notes: SHORT_NOTES }) as never);
    expect(response.status).toBe(502);
  });

  it("answers 400 for empty notes, over-long notes, and a bad pillar", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    for (const body of [
      { notes: "" },
      { notes: "   " },
      { notes: "x".repeat(2001) },
      { notes: SHORT_NOTES, pillar: "FOOD" },
    ]) {
      const response = await POST(postRequest(body) as never);
      expect(response.status).toBe(400);
    }
    expect(harness.fetch).not.toHaveBeenCalled();
  });

  it("answers 400 for a body that is not JSON", async () => {
    harness.getUser.mockResolvedValue(CURRENT_USER);
    process.env.GEMINI_API_KEY = "unit-test-key";
    const response = await POST(postRequest("this is not json") as never);
    expect(response.status).toBe(400);
    expect(harness.fetch).not.toHaveBeenCalled();
  });
});
