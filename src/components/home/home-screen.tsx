"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useGuide } from "@/components/guide/guide-provider";
import { isFun, isOutstanding } from "@/components/guide/labels";
import { CashPlan, cashGoalOf } from "@/components/money/cash-plan";
import { AskBox } from "@/components/ask/ask-box";
import { SurpriseButton } from "@/components/explore/explore-screen";
import { Masthead } from "@/components/shell/masthead";
import { StatusBanner } from "@/components/shell/status-banner";
import { SectionLabel, VerificationNote } from "@/components/ui/primitives";
import { NextMoveHero } from "./next-move-hero";
import { QuickActions } from "./quick-actions";
import { ReadinessPanel } from "./readiness-panel";
import { RouteQueue } from "./route-queue";
import { ExploreTeaser } from "./snapshots";
import { SessionPlanCard } from "./session-plan";
import { formatCash } from "@/components/ui/primitives";
import { Wallet } from "lucide-react";

export function HomeScreen() {
  const { evaluation, state } = useGuide();
  const onboarded = state?.onboarding.status === "complete";
  const tryThisIds = new Set((evaluation?.records ?? []).filter(isFun).map((r) => r.id));
  // Progress first: a "Try this" stunt only leads Home when nothing else is outstanding.
  const progressQueue = (evaluation?.queue ?? []).filter((q) => !tryThisIds.has(q.recordId ?? ""));
  const nextMove = progressQueue.find((q) => q.priority !== "wait") ?? evaluation?.nextBestMove ?? null;
  const goalRecord = evaluation?.records.find((r) => cashGoalOf(r) !== null && isOutstanding(r));
  const queue = progressQueue.filter((q) => q.id !== nextMove?.id && q.priority !== "wait" && q.kind !== "money").slice(0, 4);

  return (
    <main className="page">
      <Masthead chapterLabel={evaluation?.stage?.chapterLabel ?? null} />
      <StatusBanner />

      {state && !onboarded && (
        <Link
          href="/onboarding"
          className="tap rise-in mb-5 flex items-center gap-4 rounded-[var(--radius-card)] bg-gold p-4 text-ink hover:bg-[#ebc27e]"
        >
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-ink/70">Start here</p>
            <p className="headline mt-1 text-[1.3rem] leading-tight">Tell the guide where you are</p>
            <p className="mt-1 text-[0.875rem] text-ink/75">Two minutes. Nothing ahead of you is shown.</p>
          </div>
          <ArrowRight size={22} aria-hidden />
        </Link>
      )}

      <QuickActions />
      {onboarded && <AskBox />}

      <div id="next-move" className="mt-6 scroll-mt-4">
        {!evaluation && <HeroSkeleton />}
        {nextMove && <NextMoveHero move={nextMove} />}
        {evaluation && goalRecord && (
          <div className="mt-3">
            <CashPlan evaluation={evaluation} target={cashGoalOf(goalRecord)!} compact />
          </div>
        )}
        {evaluation && !nextMove && (
          <section className="rounded-[1.6rem] border border-rule bg-panel/70 p-5">
            <p className="eyebrow text-ivory-2">Your next best move</p>
            <p className="headline mt-3 text-[1.6rem] leading-tight">Nothing verified to recommend yet.</p>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ivory-3">{evaluation.coverageNote}</p>
          </section>
        )}
      </div>

      {evaluation && onboarded && (
        <div className="mt-6">
          <SessionPlanCard evaluation={evaluation} state={state} />
        </div>
      )}

      {queue.length > 0 && (
        <div className="mt-8">
          <SectionLabel aside={<Link href="/missions" className="tap -my-3 inline-flex min-h-11 items-center px-1 text-[0.8125rem] text-sea">Full plan</Link>}>The route</SectionLabel>
          <RouteQueue items={queue} />
        </div>
      )}

      {evaluation && (
        <>
          <div className="mt-6">
            <SectionLabel>Advancement</SectionLabel>
            <ReadinessPanel readiness={evaluation.readiness} compact />
          </div>
          <div className="mt-8">
            <SectionLabel>Explore</SectionLabel>
            <ExploreTeaser evaluation={evaluation} />
            {(() => {
              const fun = evaluation.records.filter(isFun);
              return fun.length > 0 ? (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 py-2 pl-4 pr-2">
                  <p className="text-[0.9rem] text-ivory-2">Bored? Do something stupid.</p>
                  <SurpriseButton items={fun} label="Surprise me" />
                </div>
              ) : null;
            })()}
          </div>
          {/* Money stays one tap away; the story asks for cash when it needs it (cash plan above). */}
          <Link
            href="/money"
            className="tap mt-8 flex min-h-12 items-center gap-3 rounded-2xl border border-rule bg-panel/40 px-4 text-[0.9rem] text-ivory-2 hover:bg-panel/70"
          >
            <Wallet size={18} className="shrink-0 text-gold" aria-hidden />
            <span className="flex-1">Money planner</span>
            <span className="tabular-nums text-ivory-3">{evaluation.money.cash !== null ? formatCash(evaluation.money.cash) : "Add your cash"}</span>
          </Link>
          <VerificationNote className="mt-8">{evaluation.coverageNote}</VerificationNote>
        </>
      )}
    </main>
  );
}

function HeroSkeleton() {
  return (
    <div className="h-[260px] animate-pulse rounded-[1.6rem] border border-rule bg-panel/60" aria-label="Loading your guide" role="status" />
  );
}
