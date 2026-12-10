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
Plain UI copy in English, like the rest of the app.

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
