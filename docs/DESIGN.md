# AGAIN — Design System

> Quiet, disciplined, editorial monochrome on warm paper, with one moss-green
> accent and black-and-white ink illustrations. The archive is a ledger, not
> a feed: nothing shouts, nothing performs. Motion is subtle and never flashy.

This is the design system for AGAIN (personal life tracker / searchable life
archive), as implemented from the Stitch mockup "AGAIN Life Tracker Mockup"
(Dec 2026). The tokens and rules below are the source of truth for the UI;
when the mockup and this file disagree, this file wins.

## Colour

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Surface (paper) | `#FAFAF8` | `#0A0A0A` | Page background |
| Ink | `#171717` | `#EDEDED` | Text |
| Primary (moss green) | `#2E6B4F` | `#8FCEA8` | Active nav, selected day, heatmap, the word "AGAIN." — and nothing else |
| Primary container | `#E6EFEA` | `#16241C` | Pale green panels ("Not enough to conclude yet") |
| Surface container | `#ECECE7` | — | Muted panels |
| Surface container high | `#E4E4DE` | — | — |
| Surface low | `#F3F3EF` | — | — |
| Outline | `#71717A` | — | Secondary text |
| Outline variant | `#E4E4E7` | — | Hairlines |
| Error | `#93000A` | — | Form errors only |

Green tints for the heat scale: `#DCE8E1`, `#9FC2B0`, `#5C9177`.

One muted tone per pillar, used **only as a small dot or a thin bar** — never
as a background or a large block:

| Pillar | Colour |
| --- | --- |
| GYM | `#9E4738` rust red |
| BUILD | `#82631F` ochre |
| STUDY | `#385E80` blue |
| PRAY | `#684F7D` purple |
| REFLECT | `#2E6B4F` moss green |
| LOVE | `#9A5263` rose |
| FAMILY | `#7A5743` warm brown |

(Dark-mode variants are lighter versions of the same hues; see
`src/app/globals.css`.)

## Typography

- **Instrument Sans** (600 for headings, 400/500 for body) — everything
  textual. Loaded via `next/font/google` in the root layout.
- **Spline Sans Mono** (400/500, tabular numbers) — dates and numbers only.

| Style | Size / leading | Tracking |
| --- | --- | --- |
| Display | 56px / 60px | −1.68px |
| Headline LG (page titles) | 36px / 42px | tight |
| Headline MD | 22px / 28px | tight |
| Title MD | 17px / 24px | normal |
| Body MD | 15px / 24px | normal |
| Body SM | 14px / 21px | normal |
| Label MD | 13px / 18px | wide |
| Label SM | 12px / 16px | wide |
| Overline | 11px / 16px, 600 | 0.25em, uppercase |
| Mono LG (big numbers) | 28px / 34px, 500 | tabular |
| Mono SM (dates) | 12px / 16px, 400 | tabular |

## Shape and spacing

- Corners are sharp: **2–4px radius**. Only pillar dots and small chips are
  fully round.
- **1px hairline borders.** No drop shadows, no blur/glassmorphism, no colour
  gradients.
- Spacing scale: 4 / 8 / 16 / 24 / 32 / 48px.
- Desktop content is centred in a `max-w-5xl` editorial column; the writing
  screens (new log, edit log) use `max-w-3xl`. A single column at 390px.

## Voice

Short sentences. Quiet, resolute, unadorned: "Write it down.", "Nothing
logged yet.", "Not enough to conclude yet." All UI copy is in English — the
one exception is the Master (below), who speaks Indonesian.

## Imagery — the corrected rule

Black-and-white ink illustrations **are allowed inside the app**, restrained:

- **Login only** uses a full-height, full-bleed illustration: the lone
  cloaked swordsman facing a huge army (`public/images/login-hero.jpg`),
  with the headline "If today fails, start AGAIN." overlaid bottom-left.
- **History** carries one wide banner above the month title
  (`public/images/history-skyline.jpg` — dark city skyline under a cloudy
  grey sky).
- **Consistency** carries one small horizontal image, top-right beside the
  title (`public/images/consistency-ridge.jpg` — ink mountain ridgeline).
- **Insights** carries one small square image, top-right beside the intro
  (`public/images/insights-figure.jpg` — a lone figure under the stars).

Images inside the app are never full-bleed, never colour, and always in the
same ink style as the login hero (heavy cross-hatching, high contrast,
monochrome). Logs, New Log, Search and Categories carry no image.

> Correction, 9 Dec 2026: an earlier draft of this document said "never place
> illustrations inside the authenticated app — only the Login screen uses a
> full-height illustration". That line is superseded by the rule above, at
> the user's decision: the three small inside images stay.

## The Master

An old assassin — the keeper's teacher. His portrait
(`public/images/master.jpg`, ink, monochrome) appears with one short stoic
line in Indonesian, in a `MasterNote` (`src/components/master-note.tsx`):

- on the Logs list and the Consistency page, when the user has logged today;
- on a log's detail page, when the log is from today (i.e. right after saving).

He never appears when there is nothing logged today, and he never breaks a
page: if his data cannot be read, he simply does not render. His lines rotate
deterministically by date (see `src/lib/master.ts`); streaks of 7 and 30 days
get their own lines.

## Copilot — "Help me write"

A writing helper on the new-log form only — never on quick-log (fast capture
stays fast) and never on the edit form (correction stays correction). It is
deliberately not the Master: no portrait, no Indonesian lines, no character.
The panel chrome follows the UI language; the draft itself is written in
English, the archive's log language.

- **Opt-in per click.** Nothing is sent anywhere until the writer presses
  "Help me write". The notes travel to Google only for that one call.
- **Draft, never author.** The model returns a first draft, a suggested
  title, pillar, and up to 3 categories — plus 1–2 reflective questions when
  the notes are short. Nothing is filled in and nothing is saved until the
  writer presses "Use this draft", and the log is written only when they
  press Save. "Rewrite" asks again; "Dismiss" closes the panel.
- **All suggested categories apply.** "Use this draft" selects every
  suggested category that already exists and queues the rest to be created
  when the log is saved (marked "new" in the panel) — nothing is silently
  dropped. The save creates them through the same inline-creation path as a
  typed new category.
- **Server-side only.** The route is `POST /api/copilot/draft`
  (`src/app/api/copilot/draft/route.ts`), authenticated like `/api/export`
  (401 when signed out). The model is `gemini-3.5-flash-lite`, called with
  plain fetch against `generativelanguage.googleapis.com`; the key lives in
  the server-only `GEMINI_API_KEY` env var in Vercel (Production) — never
  `NEXT_PUBLIC`, never in the client bundle, never in a log. Without the key
  the route answers 503 with a calm "not configured" note; an upstream
  failure is a 502 and the writer just tries again.
- **No user text is logged server-side.** An upstream error log carries only
  the HTTP status.
- **Voice.** The prompt asks for 2–4 plain, honest sentences in English, in
  the writer's voice: no motivational-poster language, no clichés, no purple
  prose, no emojis. It keeps the facts from the notes and invents nothing.

## Wallet ("Dompet")

Where the money sits, and how it moves — a nav section after Categories
(`/app/wallet`), because money details belong in a wallet, not in a log's
notes. Wallets are the user's own places (cash, a bank account, e-wallets);
transactions are single movements in or out, on a calendar day.

- **Balances are derived, never stored.** A wallet's balance is its opening
  balance plus every "in" minus every "out" (`src/lib/wallet.ts`), so the
  total at the top of the page is always explained by the lines beneath it.
  Nothing is rounded, projected, or guessed.
- **Money formatting.** Whole rupiah, no decimals, "Rp" with dot thousand
  separators in both UI languages ("Rp 2.146.154"), set in Spline Sans Mono
  like every other number. Direction is signed, not just coloured:
  "+Rp 380.000" in moss green for money in, "−Rp 15.000" in ink for money
  out. Amount inputs group digits with dots as you type.
- **The user's words stay theirs.** Wallet names, transaction categories,
  and notes are never translated and never seeded. Suggested category chips
  (Gig/Manggung, Food/Makan, …) store the label as picked, in the language
  it was picked in.
- **Never automatic.** No wallet or transaction is created except by the
  user's own save. There is no sync, no import, no Copilot here — money is
  counted by hand, honestly, or not at all.
- **Deleting asks first.** The inline confirm names the consequence: a
  deleted wallet takes its transactions with it.

## Internationalization (EN/ID)

The whole UI speaks English or Indonesian, switched with a small EN | ID
segmented control in the app header and under the login form. Log content the
user wrote is never translated; the switch moves only the interface around it.

- **One dictionary.** All UI strings live in `src/lib/i18n.ts`, keyed by a
  stable sectioned name (`nav.logs`, `form.save`, `copilot.useDraft`), with
  an `en` and an `id` string for every key. The type enforces both locales
  per key, and `tests/i18n.test.ts` fails if any key is missing a locale, is
  an empty string, or has mismatched `{placeholders}` between locales.
- **How to add a string.** Add one key with both locales to the dictionary,
  then use it: `t(locale, "section.key")` in a server component (locale from
  `getLocale()` in `src/lib/get-locale.ts`), or the `t` from `useLanguage()`
  in a client component. Group new keys by section (`nav.*`, `logs.*`,
  `copilot.*`, `auth.*`, `common.*`) — a future Expenses section adds
  `expenses.*` keys without refactoring anything. Never hardcode a
  user-visible English string in a page or component; if it shows on screen,
  it belongs in the dictionary.
- **Never translated.** Log content the user wrote; pillar names (GYM, BUILD,
  STUDY, PRAY, REFLECT, LOVE, FAMILY stay as-is); the Master character's
  lines (already Indonesian — only the card's label and portrait alt text
  follow the UI language); the login hero headline "If today fails, start
  AGAIN." (a brand line, kept English — only the form around it translates);
  the Copilot draft itself (the model writes in the archive's log language).
- **Persistence.** The toggle writes `again-locale` as a cookie (1 year,
  `SameSite=Lax`, read by the server on every request) and mirrors it in
  `localStorage` under the same key. First visit with no stored choice
  follows the browser's `Accept-Language` header — Indonesian when its first
  language starts with `id` (or the legacy `in`), English otherwise
  (`detectLocale` in `src/lib/i18n.ts`). Changing the language calls
  `router.refresh()`, so server components re-render in the new language
  with no reload.
- **No flash of English.** Because the server reads the cookie before the
  first paint, a stored Indonesian choice renders Indonesian immediately —
  there is no client-side swap and no flash. The `LanguageProvider`
  (`src/components/language-provider.tsx`) is seeded with the server's
  locale so the first paint and the hydrated state agree.
- **Dates.** Day and month names follow the locale through `Intl.DateTimeFormat`
  with `en-US` / `id-ID` (`src/lib/format.ts`, `src/lib/calendar.ts`):
  "Fri, Dec 11, 2026" becomes "Jum, 11 Des 2026" — Indonesian puts the day
  before the month, and the page's uppercase styling makes it "JUM, 11 DES
  2026" on screen. The time zone never moves with the language: calendar
  days format in UTC, timestamps in Asia/Jakarta (WIB) — "Sep 29, 2026,
  21:04 WIB" becomes "29 Sep 2026, 21.04 WIB". Weekday labels are Sen, Sel,
  Rab, Kam, Jum, Sab, Min; month names Januari–Desember. Pillar-card day
  counts use the suffix "d" in English and "hr" in Indonesian.
- **Register.** Indonesian copy is natural, idiomatic Indonesian, not
  word-for-word translation: "Logs" → "Catatan", "History" → "Riwayat",
  "Nothing logged yet." → "Belum ada catatan.", "Write it down." →
  "Tuliskan.", "Save" → "Simpan", "Help me write" → "Bantu aku menulis",
  "Use this draft" → "Pakai draf ini", "Keep showing up." → "Terus hadir."

## Motion

Subtle, disciplined, never flashy. Pure CSS keyframes and transitions in
`globals.css`; every animation honours `prefers-reduced-motion` (durations
collapse, delays drop to zero).

| Motion | Rule |
| --- | --- |
| Page load | Fade + rise 8px, 400ms ease-out |
| Log / search rows | Stagger in one by one, 60ms apart, 300ms ease-out |
| Heatmap cells | Pop in left to right, one week-column at a time, 30ms apart |
| Login hero | Slow Ken Burns zoom, ~20s loop |
| Pillar chips | Fill smoothly when selected, 150ms ease-out |
| Active nav underline | Slides in from the left, 150ms ease-out |
| Buttons | Lift 1px on hover, 150ms ease-out |
| Master card | Fade + rise, 500ms ease-out |
