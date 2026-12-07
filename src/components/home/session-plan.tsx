"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Coffee, Flame, Gamepad2, Lightbulb, Shuffle, Sparkles } from "lucide-react";
import type { GuideEvaluation, PlayerState, PublicGuideRecord } from "@/contracts";
import { planSession, storyStreak } from "./session";

export { planSession, storyStreak } from "./session";
import { useActions } from "@/components/shell/actions-provider";
import { cx } from "@/components/ui/cx";

export function SessionPlanCard({ evaluation, state }: { evaluation: GuideEvaluation; state: PlayerState | null }) {
  const { openRecord } = useActions();
  const [shuffles, setShuffles] = useState(0);
  const [day] = useState(() => Math.floor(Date.now() / 86_400_000));
  const plan = useMemo(() => planSession(evaluation, day * 101 + shuffles), [evaluation, day, shuffles]);
  const streak = storyStreak(state, evaluation.records);
  const needsBreather = streak >= 3 && Boolean(plan.side || plan.stupid);

  const rows: { key: string; icon: React.ReactNode; label: string; tone: string; record?: PublicGuideRecord }[] = [
    { key: "story", icon: <BookOpen size={18} aria-hidden />, label: "Story beat", tone: "text-gold", record: plan.story },
    { key: "side", icon: <Sparkles size={18} aria-hidden />, label: plan.sideIsCityFun ? "Out in the city" : plan.sideIsLeftover ? "Side story · left over from earlier" : "Side story", tone: "text-sea", record: plan.side },
    { key: "stupid", icon: <Flame size={18} aria-hidden />, label: "Something stupid", tone: "text-coral", record: plan.stupid },
    { key: "chill", icon: <Coffee size={18} aria-hidden />, label: "Chill", tone: "text-ivory-2", record: plan.chill },
  ];
  // After a run of story missions, lead with a side story so the next beat lands better.
  const ordered = needsBreather ? [rows[1], rows[2], rows[0], rows[3]] : rows;

  return (
    <section aria-label="Tonight's session" className="relative overflow-hidden rounded-[1.6rem] border border-rule-strong bg-panel">
      <div aria-hidden className="horizon absolute inset-0 opacity-80" />
      <div className="relative p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow text-coral">Tonight&apos;s session</p>
            <p className="headline mt-1.5 text-[1.35rem] leading-tight text-ivory">Story, a side trip, and something dumb</p>
          </div>
          <button
            type="button"
            onClick={() => setShuffles((n) => n + 1)}
            aria-label="Shuffle the fun picks"
            className="tap grid size-11 shrink-0 place-items-center rounded-full bg-ivory/8 text-ivory hover:bg-ivory/12"
          >
            <Shuffle size={18} aria-hidden />
          </button>
        </div>

        {needsBreather && (
          <p className="mt-3 rounded-xl bg-sea/10 px-3 py-2 text-[0.875rem] leading-snug text-ivory">
            You&apos;ve played {streak} story missions in a row. Take a detour first: the next beat hits harder after some time in the world.
          </p>
        )}

        <ul className="mt-3 space-y-2">
          {ordered.map((row) =>
            row.record ? (
              <li key={row.key}>
                <button
                  type="button"
                  onClick={() => openRecord(row.record!.id)}
                  className="tap flex min-h-14 w-full items-center gap-3 rounded-2xl bg-ink/45 px-3.5 py-2.5 text-left hover:bg-ink/60"
                >
                  <span className={cx("grid size-9 shrink-0 place-items-center rounded-full bg-ivory/6", row.tone)}>{row.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("eyebrow block", row.tone)}>{row.label}</span>
                    <span className="mt-1 block truncate text-[0.975rem] text-ivory">{row.record.name}</span>
                    <span className="block truncate text-[0.75rem] text-ivory-3">
                      {[row.record.area?.label, row.record.contact && `For ${row.record.contact}`, row.key === "story" && (row.record.hints?.length ?? 0) > 0 ? "Guide ready" : null]
                        .filter(Boolean)
                        .join(" · ") || row.record.summary}
                    </span>
                  </span>
                  {row.key === "story" && <Lightbulb size={16} className="shrink-0 text-gold" aria-hidden />}
                </button>
              </li>
            ) : null,
          )}
        </ul>
        {plan.story && (
          <Link
            href="/play"
            className="tap mt-3 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-coral text-[0.95rem] font-medium text-ink hover:bg-coral-deep"
          >
            <Gamepad2 size={18} aria-hidden /> Playing now? Open Play mode
          </Link>
        )}
      </div>
    </section>
  );
}
