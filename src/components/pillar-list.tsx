import { PILLARS, pillarDotClass } from "@/lib/pillars";

export function PillarList() {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-3">
      {PILLARS.map((pillar) => (
        <li
          key={pillar}
          className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-zinc-600 dark:text-zinc-400"
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${pillarDotClass(pillar)}`}
          />
          {pillar}
        </li>
      ))}
    </ul>
  );
}
