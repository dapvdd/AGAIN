"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BODY_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  EMPTY_LOG_FORM_STATE,
  TITLE_MAX_LENGTH,
  type LogFormState,
} from "@/lib/log-input";
import type { Category, Pillar } from "@/lib/types";
import { pillarDotClass } from "@/lib/pillars";
import type { CopilotDraft } from "@/lib/copilot";
import { resolveSuggestedCategories } from "@/lib/copilot";
import { useLanguage } from "@/components/language-provider";

export interface LogFormDefaults {
  /** null on a new entry: the day is filled in from the browser's calendar. */
  loggedOn: string | null;
  pillar: string;
  categoryIds: string[];
  title: string;
  body: string;
}

interface LogFormProps {
  action: (state: LogFormState, formData: FormData) => Promise<LogFormState>;
  pillars: Pillar[];
  categories: Category[];
  /** Present on the edit form only: the row being changed. */
  logId?: string;
  defaults?: LogFormDefaults;
  submitLabel: string;
  cancelHref: string;
  cancelLabel?: string;
  /**
   * New-log form only. Fast capture (quick-log) stays fast and the edit
   * form stays a correction tool — neither gets the writing helper.
   */
  copilotEnabled?: boolean;
}

// A focus ring, not just a darker border: colour alone is not a focus
// indicator, and a keyboard user needs to see where they are in a form this
// long. The offset keeps the ring off the border so it reads at any contrast.
const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950";

const labelClass = "text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400";

const hintClass = "text-xs text-zinc-500 dark:text-zinc-400";

const choiceClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-500 transition-all duration-150 ease-out select-none hover:border-zinc-400 peer-checked:border-accent peer-checked:text-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-400 peer-focus-visible:ring-offset-2 peer-focus-visible:outline-none dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:peer-checked:border-accent dark:peer-checked:text-zinc-50 dark:peer-focus-visible:ring-offset-zinc-950";

export function LogForm({
  action,
  pillars,
  categories,
  logId,
  defaults,
  submitLabel,
  cancelHref,
  cancelLabel,
  copilotEnabled = false,
}: LogFormProps) {
  const { t } = useLanguage();
  // The pages pass an explicit cancel label; the fallback is a plain Cancel.
  const cancelText = cancelLabel ?? t("form.cancel");
  const [state, formAction, pending] = useActionState(
    action,
    EMPTY_LOG_FORM_STATE,
  );
  const errors = state.errors;

  // The fields Copilot can fill are controlled: the draft has to land in the
  // inputs the writer already sees, and uncontrolled defaults cannot be
  // changed after the first render. Everything else (the day, the hidden
  // inputs) stays uncontrolled exactly as before.
  const [title, setTitle] = useState(defaults?.title ?? "");
  const [body, setBody] = useState(defaults?.body ?? "");
  const [pillar, setPillar] = useState(defaults?.pillar ?? "");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    defaults?.categoryIds ?? [],
  );
  const [newCategory, setNewCategory] = useState("");
  // Names Copilot queued for creation on save. The typed box above stays a
  // single name the writer typed themselves; this queue is how a draft that
  // suggests several new labels can apply all of them instead of one.
  const [pendingCategories, setPendingCategories] = useState<string[]>([]);

  // Copilot: a writing helper, not an author. It only ever proposes — the
  // draft reaches the form when the writer presses "Use this draft", and the
  // log is written only when they press Save.
  type CopilotStatus = "idle" | "loading" | "error" | "not-configured";
  const [draft, setDraft] = useState<CopilotDraft | null>(null);
  const [copilotStatus, setCopilotStatus] = useState<CopilotStatus>("idle");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  async function requestDraft() {
    const notes = body.trim();
    if (notes === "" || copilotStatus === "loading") {
      return;
    }
    setCopilotStatus("loading");
    setDraft(null);
    try {
      const response = await fetch("/api/copilot/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          pillar: pillar === "" ? undefined : pillar,
          title: title.trim() === "" ? undefined : title.trim(),
          categories: selectedCategoryIds
            .map(
              (id) => categories.find((category) => category.id === id)?.name,
            )
            .filter((name): name is string => typeof name === "string"),
        }),
      });
      if (response.status === 503) {
        setCopilotStatus("not-configured");
        return;
      }
      if (!response.ok) {
        setCopilotStatus("error");
        return;
      }
      const data = (await response.json()) as Partial<CopilotDraft>;
      if (typeof data.draft !== "string" || data.draft.trim() === "") {
        setCopilotStatus("error");
        return;
      }
      setDraft({
        draft: data.draft,
        title: typeof data.title === "string" ? data.title : "",
        pillar: typeof data.pillar === "string" ? data.pillar : "",
        categories: Array.isArray(data.categories)
          ? data.categories.filter((c): c is string => typeof c === "string")
          : [],
        questions: Array.isArray(data.questions)
          ? data.questions.filter((q): q is string => typeof q === "string")
          : [],
      });
      setCopilotStatus("idle");
    } catch {
      setCopilotStatus("error");
    }
  }

  function applyDraft() {
    if (draft === null) {
      return;
    }
    setBody(draft.draft);
    // The writer's own title wins. Copilot only fills an empty one.
    if (title.trim() === "" && draft.title !== "") {
      setTitle(draft.title);
    }
    if (draft.pillar !== "") {
      setPillar(draft.pillar);
    }
    // Every suggestion lands somewhere: an existing category is selected,
    // a new name is queued to be created when the log is saved. Nothing is
    // dropped because the form used to carry only one new name.
    const plan = resolveSuggestedCategories(
      draft.categories,
      categories,
      selectedCategoryIds,
      pendingCategories,
      newCategory,
    );
    if (plan.selectIds.length > 0) {
      setSelectedCategoryIds((previous) => [...previous, ...plan.selectIds]);
    }
    if (plan.createNames.length > 0) {
      setPendingCategories((previous) => [...previous, ...plan.createNames]);
    }
    setDraft(null);
    setCopilotStatus("idle");
    bodyRef.current?.focus();
  }

  // A per-form idempotency key, generated once on first render. The same
  // submission re-sent (a double click, a network retry, a replay) carries the
  // same key, so the database can recognize it as a duplicate and return the
  // row that was already written instead of creating a second one. Edits are
  // not idempotent by nature and skip this.
  const [idempotencyKey] = useState(() => (logId ? null : generateUuid()));

  // The day is the one field whose default has to come from the user rather
  // than from the server: the same moment can be two different days in the
  // browser calendar field. This key is generated via useState so it's stable
  // across re-renders but not a ref violation; the idempotency_key field
  // below is a hidden input read by the action. The day field stays
  // uncontrolled and is filled with the user's own calendar day, so the server
  // render and the first client render agree.
  const dayInput = useRef<HTMLInputElement>(null);
  const presetDay = defaults?.loggedOn ?? null;

  useEffect(() => {
    const input = dayInput.current;
    if (presetDay === null && input !== null && input.value === "") {
      input.value = localToday();
    }
  }, [presetDay]);

  return (
    <form action={formAction} className="flex flex-col gap-8">
      {logId ? <input type="hidden" name="log_id" value={logId} /> : null}
      {idempotencyKey ? (
        <input type="hidden" name="idempotency_key" value={idempotencyKey} />
      ) : null}

      {errors.form ? (
        <p className="text-sm text-red-600 dark:text-red-400">{errors.form}</p>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="logged_on" className={labelClass}>
          {t("form.day")}
        </label>
        <input
          id="logged_on"
          name="logged_on"
          type="date"
          required
          ref={dayInput}
          defaultValue={presetDay ?? undefined}
          className={`${inputClass} sm:max-w-[12rem]`}
        />
        {errors.loggedOn ? (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.loggedOn}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>{t("form.pillar")}</legend>
        <div className="flex flex-wrap gap-2">
          <label>
            <input
              type="radio"
              name="pillar"
              value=""
              checked={pillar === ""}
              onChange={() => setPillar("")}
              className="peer sr-only"
            />
            <span className={choiceClass}>{t("form.none")}</span>
          </label>
          {pillars.map((pillarOption) => (
            <label key={pillarOption.key}>
              <input
                type="radio"
                name="pillar"
                value={pillarOption.key}
                checked={pillar === pillarOption.key}
                onChange={() => setPillar(pillarOption.key)}
                className="peer sr-only"
              />
              <span className={choiceClass}>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${pillarDotClass(pillarOption.key)}`}
                />
                {pillarOption.label}
              </span>
            </label>
          ))}
        </div>
        {errors.pillar ? (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.pillar}
          </p>
        ) : (
          <p className={hintClass}>{t("form.optional")}</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>{t("form.categories")}</legend>
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <label key={category.id}>
                <input
                  type="checkbox"
                  name="category_ids"
                  value={category.id}
                  checked={selectedCategoryIds.includes(category.id)}
                  onChange={() =>
                    setSelectedCategoryIds((previous) =>
                      previous.includes(category.id)
                        ? previous.filter((id) => id !== category.id)
                        : [...previous, category.id],
                    )
                  }
                  className="peer sr-only"
                />
                <span className={choiceClass}>{category.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className={hintClass}>{t("form.noCategories")}</p>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="new_category" className={hintClass}>
            {t("form.newCategory")}
          </label>
          <input
            id="new_category"
            name="new_category"
            type="text"
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            placeholder={t("form.newCategoryPlaceholder")}
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            className={`${inputClass} sm:max-w-sm`}
          />
          {pendingCategories.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {pendingCategories.map((name) => (
                <span
                  key={name.toLowerCase()}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-xs uppercase tracking-widest text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
                >
                  <input type="hidden" name="new_category" value={name} />
                  {name}
                  <span className="text-[10px] tracking-widest text-accent">
                    {t("copilot.newMarker")}
                  </span>
                  <button
                    type="button"
                    aria-label={t("copilot.removeCategory", { name })}
                    onClick={() =>
                      setPendingCategories((previous) =>
                        previous.filter(
                          (pending) =>
                            pending.toLowerCase() !== name.toLowerCase(),
                        ),
                      )
                    }
                    className="text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {errors.categories ? (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.categories}
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="title" className={labelClass}>
            {t("form.title")}
          </label>
          <span className={hintClass}>{t("form.titleOptional", { max: TITLE_MAX_LENGTH })}</span>
        </div>
        <input
          id="title"
          name="title"
          type="text"
          maxLength={TITLE_MAX_LENGTH}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("form.titlePlaceholder")}
          className={inputClass}
        />
        {errors.title ? (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.title}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="body" className={labelClass}>
            {t("form.note")}
          </label>
          <span className={hintClass}>{t("form.required")}</span>
        </div>
        <textarea
          id="body"
          name="body"
          required
          rows={12}
          maxLength={BODY_MAX_LENGTH}
          ref={bodyRef}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t("form.notePlaceholder")}
          className={`${inputClass} resize-y leading-6`}
        />
        {errors.body ? (
          <p className="text-xs text-red-600 dark:text-red-400">{errors.body}</p>
        ) : null}

        {copilotEnabled ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={requestDraft}
              disabled={body.trim() === "" || copilotStatus === "loading"}
              className="btn-lift rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:border-zinc-400 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600"
            >
              {copilotStatus === "loading" ? t("copilot.writing") : t("copilot.helpMeWrite")}
            </button>
            <span role="status" aria-live="polite" className={hintClass}>
              {copilotStatus === "loading"
                ? t("copilot.asking")
                : copilotStatus === "error"
                  ? t("copilot.error")
                  : copilotStatus === "not-configured"
                    ? t("copilot.notConfigured")
                    : t("copilot.hint")}
            </span>
          </div>
        ) : null}

        {draft !== null ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-6 dark:border-zinc-700 dark:bg-zinc-950/60">
            <p className={labelClass}>{t("copilot.draftTitle")}</p>
            <p className="mt-3 text-sm leading-6 whitespace-pre-line text-zinc-700 dark:text-zinc-300">
              {draft.draft}
            </p>
            {draft.title !== "" ? (
              <p className="mt-4 text-sm text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t("copilot.suggestedTitle")}{" "}
                </span>
                {draft.title}
              </p>
            ) : null}
            {draft.pillar !== "" ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t("copilot.suggestedPillar")}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1 text-xs uppercase tracking-widest text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${pillarDotClass(draft.pillar)}`}
                  />
                  {draft.pillar}
                </span>
              </p>
            ) : null}
            {draft.categories.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t("copilot.suggestedCategories")}
                </span>
                {draft.categories.map((name) => {
                  const isNew = !categories.some(
                    (category) =>
                      category.name.toLowerCase() === name.toLowerCase(),
                  );
                  return (
                    <span
                      key={name.toLowerCase()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3 py-1 text-xs uppercase tracking-widest text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
                    >
                      {name}
                      {isNew ? (
                        <span className="text-[10px] tracking-widest text-accent">
                          {t("copilot.newMarker")}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </div>
            ) : null}
            {draft.questions.length > 0 ? (
              <div className="mt-4">
                <p className={labelClass}>{t("copilot.questionsTitle")}</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {draft.questions.map((question) => (
                    <li
                      key={question}
                      className="text-sm text-zinc-600 italic dark:text-zinc-400"
                    >
                      {question}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={applyDraft}
                className="btn-lift rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {t("copilot.useDraft")}
              </button>
              <button
                type="button"
                onClick={requestDraft}
                disabled={copilotStatus === "loading"}
                className="btn-lift rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:border-zinc-400 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600"
              >
                {t("copilot.rewrite")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setCopilotStatus("idle");
                }}
                className="px-2 py-2 text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
              >
                {t("copilot.dismiss")}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn-lift rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? t("form.saving") : submitLabel}
        </button>
        <Link
          href={cancelHref}
          className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
        >
          {cancelText}
        </Link>
        <span
          role="status"
          aria-live="polite"
          className="text-xs text-zinc-500 dark:text-zinc-400"
        >
          {pending ? t("form.savingNote") : ""}
        </span>
      </div>
    </form>
  );
}

/** Today on the user's own calendar, not the server's. */
function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * A v4 uuid generator that does not depend on the Node `crypto` module, so it
 * works in a browser client component. Uses the crypto.getRandomValues API
 * which is available in every modern browser. The exact form is irrelevant:
 * idempotency_key is only compared for equality by the database.
 */
function generateUuid(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
