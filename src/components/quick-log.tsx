"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { createLog } from "@/app/actions/logs";
import { formatHumanDay } from "@/lib/format";
import { useLanguage } from "@/components/language-provider";
import {
  EMPTY_LOG_FORM_STATE,
  type LogFormState,
} from "@/lib/log-input";
import type { Pillar } from "@/lib/types";
import { pillarDotClass } from "@/lib/pillars";

/**
 * Minimal log capture — designed for the case where you just want to write
 * something down without navigating to a form. Only body and day are
 * required; pillar and categories are collapsible options.
 *
 * The panel is a centred dialog over a dimmed page, so it reads as one task
 * that can be dismissed rather than a strip that disappears when you scroll.
 * Submitting it calls the same `createLog` action as the full form, so a
 * successful save redirects to the new log's page.
 */

interface QuickLogProps {
  pillars: Pillar[];
  /** Pop open when true. The parent controls this via the open/close setter. */
  initialOpen?: boolean;
}

export function QuickLog({ pillars, initialOpen = false }: QuickLogProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(initialOpen);
  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // A native modal dialog: it traps focus, dims the page and handles Escape by
  // itself, which is the whole interaction without a second implementation.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    dialog.querySelector<HTMLTextAreaElement>("textarea")?.focus();

    // A click that lands on the backdrop reports the dialog itself.
    function onClick(event: MouseEvent) {
      if (event.target === dialog) {
        close();
      }
    }
    dialog.addEventListener("click", onClick);
    return () => dialog.removeEventListener("click", onClick);
  }, [close]);

  const today = localToday();
  const [defaults] = useState(() => ({
    loggedOn: today,
    pillar: "",
    categoryIds: [],
    title: "",
    body: "",
  }));

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="quick-log-panel"
        aria-label={open ? t("quick.close") : t("quick.open")}
        className="shrink-0 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-50 transition-colors hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950 sm:px-4 sm:py-2 sm:text-sm"
      >
        {t("quick.logButton")}
      </button>

      {open ? (
        <dialog
          ref={dialogRef}
          id="quick-log-panel"
          aria-labelledby="quick-log-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-zinc-200 bg-white p-4 text-zinc-900 shadow-xl backdrop:bg-zinc-900/40 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:backdrop:bg-zinc-950/70"
        >
          <div className="flex items-center justify-between gap-4 pb-3">
            <h2
              id="quick-log-title"
              className="text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400"
            >
              {t("quick.title")}
            </h2>
            <button
              type="button"
              onClick={close}
              className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              {t("quick.done")}
            </button>
          </div>
          <QuickLogForm pillars={pillars} defaults={defaults} />
        </dialog>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// The form itself — separated so it can also be rendered on /app/quick
// ---------------------------------------------------------------------------

export interface QuickLogDefaults {
  loggedOn: string;
  pillar: string;
  categoryIds: string[];
  title: string;
  body: string;
}

interface QuickLogFormProps {
  pillars: Pillar[];
  defaults: QuickLogDefaults;
}

const EMPTY_STATE: LogFormState = { errors: {} };

export function QuickLogForm({ pillars, defaults }: QuickLogFormProps) {
  const { t, locale } = useLanguage();
  const [state, formAction, pending] = useActionState(
    quickLogAction,
    EMPTY_STATE,
  );

  // When the server action returns a redirect, the page navigates away.
  // If it returns form errors we surface the most actionable one.
  const topError =
    !state || Object.keys(state.errors ?? {}).length === 0
      ? null
      : state.errors.form ??
        state.errors.body ??
        state.errors.loggedOn ??
        t("quick.saveError");

  const [idempotencyKey] = useState(() => generateUuid());
  const [day, setDay] = useState(defaults.loggedOn);

  const choiceClass =
    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-zinc-300 px-2 py-0.5 text-[10px] uppercase tracking-widest transition-all duration-150 ease-out select-none hover:border-zinc-400 peer-checked:border-accent peer-checked:text-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-400 peer-focus-visible:ring-offset-1 peer-focus-visible:outline-none dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:peer-checked:border-accent dark:peer-checked:text-zinc-50 dark:peer-focus-visible:ring-zinc-500 dark:peer-focus-visible:ring-offset-zinc-950";

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="idempotency_key" value={idempotencyKey} />

      {topError && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {topError}
        </p>
      )}

      {/* Day — the native field plus an unambiguous label. */}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="quick-logged_on" className="sr-only">
          {t("quick.dayLabel")}
        </label>
        <input
          id="quick-logged_on"
          name="logged_on"
          type="date"
          required
          value={day}
          onChange={(event) => setDay(event.target.value)}
          className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs text-zinc-900 outline-none focus:border-zinc-500 focus-visible:ring-1 focus-visible:ring-zinc-400 focus-visible:ring-offset-1 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950 sm:max-w-[10rem]"
        />
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatHumanDay(day, locale)}
        </span>
      </div>

      {/* Body — the only thing that is truly required */}
      <div className="flex flex-col gap-1">
        <label htmlFor="quick-body" className="sr-only">
          {t("quick.noteLabel")}
        </label>
        <textarea
          id="quick-body"
          name="body"
          rows={4}
          maxLength={20_000}
          required
          placeholder={t("quick.placeholder")}
          className="w-full resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-400 dark:focus-visible:ring-zinc-500 dark:focus-visible:ring-offset-zinc-950"
        />
      </div>

      {/* Pillar — compact horizontal strip */}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="sr-only">{t("quick.pillarLabel")}</legend>
        <div className="flex flex-wrap gap-1">
          <label>
            <input
              type="radio"
              name="pillar"
              value=""
              defaultChecked
              className="peer sr-only"
            />
            <span className={choiceClass}>{t("form.none")}</span>
          </label>
          {pillars.map((p) => (
            <label key={p.key}>
              <input
                type="radio"
                name="pillar"
                value={p.key}
                defaultChecked={defaults.pillar === p.key}
                className="peer sr-only"
              />
              <span className={choiceClass}>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${pillarDotClass(p.key)}`}
                />
                {p.key}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-50 transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? t("quick.saving") : t("quick.save")}
        </button>
        <Link
          href="/app/logs/new"
          className="text-[10px] uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400 sm:text-xs"
        >
          {t("quick.fullForm")}
        </Link>
        <span
          role="status"
          aria-live="polite"
          className="text-[10px] text-zinc-500 dark:text-zinc-400"
        >
          {pending ? t("quick.keepOpen") : ""}
        </span>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// The Server Action wrapper. A successful createLog throws Next's redirect,
// which the framework turns into a navigation; the old catch swallowed that
// throw, so the panel stayed open as if nothing had been saved.
// ---------------------------------------------------------------------------

async function quickLogAction(
  _prev: LogFormState,
  formData: FormData,
): Promise<LogFormState> {
  return createLog(EMPTY_LOG_FORM_STATE, formData);
}

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** A v4-ish uuid from the browser's cryptographic random source. */
function generateUuid(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
