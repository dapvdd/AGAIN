export const PILLARS = [
  "GYM",
  "BUILD",
  "STUDY",
  "PRAY",
  "REFLECT",
  "LOVE",
  "FAMILY",
] as const;

export type Pillar = (typeof PILLARS)[number];

/**
 * The small coloured dot that tells pillars apart at a glance — in the
 * pillar list, the filter chips, the log rows and the form choices. The
 * colours are the muted pillar tokens from globals.css (with a dark-mode
 * variant each), so a dot never needs a second class for the theme. An
 * unknown key falls back to plain zinc rather than guessing a colour.
 */
export const PILLAR_DOT: Record<string, string> = {
  GYM: "bg-pillar-gym",
  BUILD: "bg-pillar-build",
  STUDY: "bg-pillar-study",
  PRAY: "bg-pillar-pray",
  REFLECT: "bg-pillar-reflect",
  LOVE: "bg-pillar-love",
  FAMILY: "bg-pillar-family",
} as const;

export function pillarDotClass(key: string | null | undefined): string {
  if (!key) {
    return "bg-zinc-400 dark:bg-zinc-600";
  }
  return PILLAR_DOT[key] ?? "bg-zinc-400 dark:bg-zinc-600";
}
