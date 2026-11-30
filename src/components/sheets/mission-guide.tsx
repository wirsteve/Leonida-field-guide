"use client";

import { useState } from "react";
import { Compass, Eye, Lightbulb, ListChecks } from "lucide-react";
import type { PublicGuideRecord } from "@/contracts";

const HINT_LABELS = ["A nudge", "More specific", "Exactly what to do"];

/**
 * Spoiler-free mission guide: what to prepare, how to approach it, and hints
 * revealed one tap at a time. The content is authored to be readable before the
 * mission starts (see docs/CONTRACTS.md, "Mission guides").
 */
export function MissionGuide({ record }: { record: PublicGuideRecord }) {
  const prep = record.prep ?? [];
  const approach = record.approach ?? [];
  const hints = record.hints ?? [];
  const [shown, setShown] = useState(0);
  if (prep.length + approach.length + hints.length === 0) return null;

  return (
    <section aria-label="Mission guide" className="mt-5 space-y-4">
      {prep.length > 0 && (
        <GuideBlock icon={<ListChecks size={16} aria-hidden />} title="Before you start" tone="text-gold">
          <Bullets items={prep} dot="bg-gold" />
        </GuideBlock>
      )}
      {approach.length > 0 && (
        <GuideBlock icon={<Compass size={16} aria-hidden />} title="How to approach it" tone="text-sea">
          <Bullets items={approach} dot="bg-sea" />
        </GuideBlock>
      )}
      {hints.length > 0 && (
        <GuideBlock icon={<Lightbulb size={16} aria-hidden />} title="Stuck?" tone="text-coral">
          <p className="text-[0.8125rem] text-ivory-3">Hints reveal one at a time, from a gentle nudge to the full answer.</p>
          <ol className="mt-2 space-y-2">
            {hints.slice(0, shown).map((hint, i) => (
              <li key={hint} className="rise-in rounded-xl bg-ink/40 p-3">
                <p className="eyebrow text-coral">
                  Hint {i + 1} · {HINT_LABELS[i] ?? "More"}
                </p>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-ivory">{hint}</p>
              </li>
            ))}
          </ol>
          {shown < hints.length && (
            <button
              type="button"
              onClick={() => setShown((n) => n + 1)}
              className="tap mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-coral/15 px-4 text-[0.875rem] font-medium text-coral hover:bg-coral/25"
            >
              <Eye size={16} aria-hidden /> {shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`}
            </button>
          )}
        </GuideBlock>
      )}
    </section>
  );
}

function GuideBlock({ icon, title, tone, children }: { icon: React.ReactNode; title: string; tone: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-rule bg-panel/60 p-3.5">
      <p className={`eyebrow flex items-center gap-1.5 ${tone}`}>
        {icon}
        {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Bullets({ items, dot }: { items: string[]; dot: string }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-[0.95rem] leading-relaxed text-ivory-2">
          <span className={`mt-[0.6em] size-1 shrink-0 rounded-full ${dot}`} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}
