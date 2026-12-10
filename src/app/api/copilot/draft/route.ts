import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  CopilotBadResponseError,
  CopilotNotConfiguredError,
  CopilotUpstreamError,
  requestCopilotDraft,
  validateCopilotInput,
} from "@/lib/copilot";

/**
 * POST /api/copilot/draft
 * Turns rough notes into a first draft the writer reviews, edits, or
 * rejects. It never writes a log — the writer still presses Save.
 *
 * Authenticated only, like /api/export: an unauthenticated caller gets a
 * 401 with JSON rather than a redirect, because the caller is fetch().
 *
 * Statuses:
 * - 200: { draft, title, pillar, categories, questions }
 * - 400: the input was not readable or outside its limits
 * - 401: not signed in
 * - 502: Gemini could not be reached, or its reply could not be read as a
 *   draft (the writer just tries again; nothing is lost)
 * - 503: GEMINI_API_KEY is not set on the server (Copilot is not configured)
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();

  if (user === null) {
    return NextResponse.json(
      { error: "Sign in to write with Copilot." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "That request could not be read." },
      { status: 400 },
    );
  }

  const validated = validateCopilotInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    const draft = await requestCopilotDraft(validated.input);
    return NextResponse.json(draft);
  } catch (error) {
    if (error instanceof CopilotNotConfiguredError) {
      return NextResponse.json(
        {
          error: "copilot_not_configured",
          message:
            "Copilot isn't configured yet — add GEMINI_API_KEY in Vercel.",
        },
        { status: 503 },
      );
    }
    if (
      error instanceof CopilotUpstreamError ||
      error instanceof CopilotBadResponseError
    ) {
      return NextResponse.json(
        { error: "Couldn't write a draft just now. Try again." },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { error: "Couldn't write a draft just now. Try again." },
      { status: 502 },
    );
  }
}
