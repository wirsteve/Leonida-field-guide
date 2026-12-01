"use client";

import { BarChart3 } from "lucide-react";
import type { GuideEvaluation, PlayerState } from "@/contracts";
import { computeStats } from "./stats";

export function StatsCard({ evaluation, state }: { evaluation: GuideEvaluation; state: PlayerState | null }) {
  const s = computeStats(evaluation, state);
  const pct = s.story.total ? Math.round((s.story.done / s.story.total) * 100) : 0;
  const tiles = [
    { label: "Side missions", value: s.side },
    { label: "Stunts & stupid stuff", value: s.fun },
    { label: "Pastimes", value: s.pastimes },
    { label: "100% items done", value: s.checklist.done },
    { label: "Trophies", value: s.trophies },
    { label: "Days played", value: s.daysPlayed },
  ];
  return (
    <section aria-label="Your stats" className="relative overflow-hidden rounded-[1.6rem] border border-rule-strong bg-panel">
      <div aria-hidden className="horizon absolute inset-0 opacity-70" />
      <div className="relative p-5">
        <p className="eyebrow flex items-center gap-1.5 text-gold">
          <BarChart3 size={14} aria-hidden /> Your stats
        </p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="headline text-[2.6rem] leading-none text-ivory">{pct}%</p>
          <p className="pb-1 text-[0.875rem] tabular-nums text-ivory-2">
            {s.story.done} of {s.story.total} story missions
          </p>
        </div>
        <div className="mt-3 space-y-1.5" aria-label="Story progress by chapter">
          {s.chapters.map((c) => (
            <div key={c.chapter} className="flex items-center gap-2.5 text-[0.75rem] tabular-nums text-ivory-3">
              <span className="w-12 shrink-0">Ch {String(c.chapter).padStart(2, "0")}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ivory/10">
                <span className="block h-full rounded-full bg-gradient-to-r from-coral via-gold to-sea" style={{ width: `${c.total ? (c.done / c.total) * 100 : 0}%` }} />
              </span>
              <span className="w-12 shrink-0 text-right">
                {c.done}/{c.total}
              </span>
            </div>
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-xl bg-ink/45 p-2.5">
              <dd className="headline text-[1.5rem] leading-none text-ivory">{t.value}</dd>
              <dt className="mt-1 text-[0.6875rem] leading-tight text-ivory-3">{t.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
