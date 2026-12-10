/**
 * Copilot — the "Help me write" helper for the new-log form.
 *
 * The writer types rough notes; the model expands them into a first draft the
 * writer reviews, edits, or rejects. Nothing is ever auto-saved: the draft
 * only lands in the form when the writer presses "Use this draft".
 *
 * Privacy boundaries, kept deliberately:
 * - The model is called from the server route only. The API key lives in the
 *   server-only GEMINI_API_KEY env var (never NEXT_PUBLIC) and is never
 *   logged. The writer's notes are sent to Google only when they press
 *   "Help me write" — one click, one call, opt-in every time.
 * - Nothing here logs the notes, the key, or the model's reply. An upstream
 *   failure logs only the HTTP status.
 *
 * This file is pure enough to unit-test without network: the prompt builder,
 * the response extractor, and the input validator are all synchronous, and
 * requestCopilotDraft takes its fetch as an argument.
 */
import { PILLARS } from "@/lib/pillars";
import {
  CATEGORY_NAME_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "@/lib/log-input";
import type { Category } from "@/lib/types";

export const COPILOT_MODEL = "gemini-3.5-flash-lite";

/** Rough notes are capped so one click cannot ship a novel to the model. */
export const COPILOT_NOTES_MAX_LENGTH = 2000;

const GEMINI_GENERATE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${COPILOT_MODEL}:generateContent`;

/** How long the model gets before the request is abandoned. */
const COPILOT_TIMEOUT_MS = 20_000;

export interface CopilotDraftInput {
  notes: string;
  pillar?: string;
  title?: string;
  categories?: string[];
}

export interface CopilotDraft {
  draft: string;
  title: string;
  pillar: string;
  categories: string[];
  questions: string[];
}

export class CopilotNotConfiguredError extends Error {
  constructor() {
    super("GEMINI_API_KEY is not set");
    this.name = "CopilotNotConfiguredError";
  }
}

export class CopilotUpstreamError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Gemini request failed with status ${status}`);
    this.name = "CopilotUpstreamError";
    this.status = status;
  }
}

export class CopilotBadResponseError extends Error {
  constructor() {
    super("Gemini reply could not be read as a draft");
    this.name = "CopilotBadResponseError";
  }
}

/**
 * Validates the route's JSON body. Anything outside the shape is a 400 —
 * the model never sees unvalidated input.
 */
export function validateCopilotInput(
  body: unknown,
): { ok: true; input: CopilotDraftInput } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "That request could not be read." };
  }

  const record = body as Record<string, unknown>;

  if (typeof record.notes !== "string" || record.notes.trim().length === 0) {
    return { ok: false, error: "Write a few rough notes first." };
  }
  const notes = record.notes.trim();
  if (notes.length > COPILOT_NOTES_MAX_LENGTH) {
    return {
      ok: false,
      error: `Keep the notes under ${COPILOT_NOTES_MAX_LENGTH} characters.`,
    };
  }

  let pillar: string | undefined;
  if (record.pillar !== undefined) {
    if (
      typeof record.pillar !== "string" ||
      !(PILLARS as readonly string[]).includes(record.pillar)
    ) {
      return { ok: false, error: "That pillar is not one of the seven." };
    }
    pillar = record.pillar;
  }

  let title: string | undefined;
  if (record.title !== undefined) {
    if (typeof record.title !== "string") {
      return { ok: false, error: "That title could not be read." };
    }
    if (record.title.trim().length > TITLE_MAX_LENGTH) {
      return {
        ok: false,
        error: `Keep the title under ${TITLE_MAX_LENGTH} characters.`,
      };
    }
    title = record.title.trim() || undefined;
  }

  let categories: string[] | undefined;
  if (record.categories !== undefined) {
    if (
      !Array.isArray(record.categories) ||
      record.categories.some((c) => typeof c !== "string")
    ) {
      return { ok: false, error: "Those categories could not be read." };
    }
    const cleaned = record.categories
      .map((c) => (c as string).trim())
      .filter((c) => c.length > 0)
      .slice(0, 10);
    if (cleaned.some((c) => c.length > CATEGORY_NAME_MAX_LENGTH)) {
      return {
        ok: false,
        error: `Keep each category under ${CATEGORY_NAME_MAX_LENGTH} characters.`,
      };
    }
    categories = cleaned.length > 0 ? cleaned : undefined;
  }

  return { ok: true, input: { notes, pillar, title, categories } };
}

/**
 * The model input. Short notes get reflective questions too — a few words
 * are a seed, not a log, and one or two questions draw more out of the
 * writer. Longer notes skip the questions: there is already enough to work
 * with.
 */
export function buildCopilotPrompt(input: CopilotDraftInput): string {
  const wordCount = input.notes.split(/\s+/).filter(Boolean).length;
  const pillarLine =
    input.pillar !== undefined
      ? `The writer's pillar is "${input.pillar}" — keep it unless the notes clearly fit another of these pillars better: ${PILLARS.join(", ")}.`
      : `The writer did not pick a pillar — choose the one that fits best from: ${PILLARS.join(", ")}.`;
  const titleLine =
    input.title !== undefined
      ? `The writer's working title is "${input.title}" — keep it or improve it.`
      : `Suggest a short title (max 8 words).`;
  const categoriesLine =
    input.categories !== undefined && input.categories.length > 0
      ? `Existing categories: ${input.categories.map((c) => `"${c}"`).join(", ")} — reuse these when they fit, and suggest at most 3 short categories in the same plain style.`
      : `Suggest at most 3 short categories, in the style of "deep work" (lowercase, plain).`;
  const questionsLine =
    wordCount < 15
      ? `The notes are short, so also ask 1–2 short reflective questions in English to draw more out of the writer.`
      : `Do not ask questions — the notes are already substantial enough.`;

  return [
    "You are a quiet writing helper for a personal life log. The writer gave rough notes; expand them into a short reflective log entry.",
    "",
    "Rules:",
    "- Write 2–4 sentences, in English, plain and honest, in the writer's voice.",
    "- No motivational-poster language, no clichés, no purple prose, no emojis.",
    "- Keep the facts from the notes; do not invent people, places, or events.",
    `- ${titleLine}`,
    `- ${pillarLine}`,
    `- ${categoriesLine}`,
    `- ${questionsLine}`,
    "",
    "Rough notes:",
    `"""${input.notes}"""`,
    "",
    "Reply with JSON ONLY, in exactly this shape:",
    '{"draft": "...", "title": "...", "pillar": "...", "categories": ["..."], "questions": ["..."]}',
  ].join("\n");
}

export interface SuggestedCategoryPlan {
  /** Ids of existing categories to select. */
  selectIds: string[];
  /** Names with no match, to queue for creation when the log is saved. */
  createNames: string[];
}

/**
 * Resolves the model's suggested categories against what the form already
 * has. At most three suggestions are applied — the model is asked for three,
 * and anything past that is dropped. Each one either selects an existing
 * category or is queued to be created on save; none is silently dropped.
 *
 * A name already selected, already queued, or already typed in the
 * new-category box is skipped rather than applied twice. Matching is
 * case-insensitive: the database's uniqueness index is on lower(name), so
 * "Routine" and "routine" are the same label.
 */
export function resolveSuggestedCategories(
  suggested: string[],
  categories: Category[],
  selectedIds: string[],
  pendingNew: string[],
  typedNew: string,
): SuggestedCategoryPlan {
  const selectIds: string[] = [];
  const createNames: string[] = [];
  const seen = new Set<string>();

  for (const raw of suggested.slice(0, 3)) {
    const name = raw.trim();
    if (name === "") {
      continue;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);

    const existing = categories.find(
      (category) => category.name.toLowerCase() === key,
    );
    if (existing !== undefined) {
      if (!selectedIds.includes(existing.id)) {
        selectIds.push(existing.id);
      }
      continue;
    }
    if (
      pendingNew.some((pending) => pending.toLowerCase() === key) ||
      typedNew.trim().toLowerCase() === key
    ) {
      continue;
    }
    createNames.push(name);
  }

  return { selectIds, createNames };
}

function cleanStringList(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

/**
 * Pulls the draft out of the model's reply. The model is asked for JSON only,
 * but it sometimes wraps it in a code fence or a sentence anyway, so the
 * extractor looks for the outermost {...} block instead of trusting the raw
 * text. Anything unparsable, or a draft with no body, is null — the route
 * turns that into a 502 rather than handing the writer a broken draft.
 */
export function extractCopilotDraft(
  text: string,
  fallbackPillar?: string,
): CopilotDraft | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;

  if (typeof record.draft !== "string" || record.draft.trim().length === 0) {
    return null;
  }
  const draft = record.draft.trim().slice(0, COPILOT_NOTES_MAX_LENGTH * 2);

  const title =
    typeof record.title === "string"
      ? record.title.trim().split(/\s+/).filter(Boolean).slice(0, 8).join(" ")
      : "";

  let pillar = "";
  if (
    typeof record.pillar === "string" &&
    (PILLARS as readonly string[]).includes(record.pillar)
  ) {
    pillar = record.pillar;
  } else if (
    fallbackPillar !== undefined &&
    (PILLARS as readonly string[]).includes(fallbackPillar)
  ) {
    pillar = fallbackPillar;
  }

  const categories = cleanStringList(record.categories, 3)
    .map((c) => c.slice(0, CATEGORY_NAME_MAX_LENGTH))
    .filter((c) => c.length > 0);
  const questions = cleanStringList(record.questions, 2);

  return { draft, title, pillar, categories, questions };
}

function extractModelText(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const candidates = (payload as Record<string, unknown>).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }
  const parts = (
    (candidates[0] as Record<string, unknown>).content as Record<
      string,
      unknown
    >
  )?.parts;
  if (!Array.isArray(parts)) {
    return null;
  }
  const text = parts
    .map((part) => {
      const p = part as Record<string, unknown>;
      return typeof p.text === "string" ? p.text : "";
    })
    .join("");
  return text.length > 0 ? text : null;
}

/**
 * One Copilot call. The key is read here, on the server, and never leaves
 * this function — not in a log, not in an error message, not in the reply.
 * The caller's notes are sent only in this request, only because the writer
 * asked for a draft.
 */
export async function requestCopilotDraft(
  input: CopilotDraftInput,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<CopilotDraft> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey === undefined || apiKey.trim() === "") {
    throw new CopilotNotConfiguredError();
  }

  let response: Response;
  try {
    response = await fetchImpl(GEMINI_GENERATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildCopilotPrompt(input) }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 600 },
      }),
      signal: AbortSignal.timeout(COPILOT_TIMEOUT_MS),
    });
  } catch {
    // Network failure or timeout: the model is unreachable, not misbehaving.
    throw new CopilotUpstreamError(0);
  }

  if (!response.ok) {
    // Log only the status. Never the notes, the key, or the reply body.
    console.error(`[copilot] Gemini request failed with status ${response.status}`);
    throw new CopilotUpstreamError(response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new CopilotBadResponseError();
  }

  const text = extractModelText(payload);
  if (text === null) {
    throw new CopilotBadResponseError();
  }

  const draft = extractCopilotDraft(text, input.pillar);
  if (draft === null) {
    throw new CopilotBadResponseError();
  }
  return draft;
}
