"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Check, ChevronDown, ChevronRight, Eye, Lightbulb, Save, Trophy } from "lucide-react";
import type { GuideEvaluation, PublicGuideRecord, RosterEntry } from "@/contracts";
import { useGuide } from "@/components/guide/guide-provider";
import { isFun } from "@/components/guide/labels";
import { ReadinessPanel } from "@/components/home/readiness-panel";
import { useActions } from "@/components/shell/actions-provider";
import { StatusBanner } from "@/components/shell/status-banner";
import { SectionLabel, VerificationNote, formatMinutes } from "@/components/ui/primitives";
import { cx } from "@/components/ui/cx";
import { useRevealedTitles, type RevealedTitles } from "./reveal";

/** Story ids are opaque but chapter-prefixed (story-3xx = Chapter 3). Client only ever sees reached ones. */
export function storyChapter(record: Pick<PublicGuideRecord, "id" | "kind">): number | null {
  if (record.kind !== "story-mission") return null;
  const m = /^story-(\d)\d\d$/.exec(record.id);
  return m ? Number(m[1]) : null;
}

const LONG_HAUL = new Set<string>(["collectible-set", "achievement"]);
const open = (r: PublicGuideRecord) => r.status === "available" || r.status === "unsure";
const hasGuide = (r: PublicGuideRecord) => (r.prep?.length ?? 0) + (r.approach?.length ?? 0) + (r.hints?.length ?? 0) > 0;

const VERIFICATION_COPY = {
  verified: "Research for this chapter is verified.",
  partial: "Research for this chapter is partly verified. Treat the plan as a strong guide, not a guarantee.",
  conflicted: "Sources disagree on part of this chapter. Where they conflict, the guide holds back.",
  unverified: "Research for this chapter isn't verified yet. Recommendations are cautious.",
} as const;

export function MissionsScreen() {
  const { evaluation } = useGuide();
  const stage = evaluation?.strategy.stage ?? evaluation?.stage ?? null;
  const chapter = stage?.chapter ?? null;
  const records = evaluation?.records ?? [];

  const revealed = useRevealedTitles();
  const story = records.filter((r) => r.kind === "story-mission");
  const upNext = story.filter(open);
  const roster = evaluation?.roster ?? [];
  const chapters = [...new Set(roster.map((r) => r.chapter))].sort((a, b) => a - b);
  // Side missions in the engine's order: current chapter first, earlier leftovers after.
  const order = new Map((evaluation?.queue ?? []).map((q, i) => [q.recordId, i]));
  const side = records
    .filter((r) => r.kind === "side-mission" && !isFun(r))
    .sort((a, b) => (order.get(a.id) ?? 9999) - (order.get(b.id) ?? 9999));
  const sideOpen = side.filter(open);
  const sideDone = side.filter((r) => r.status === "completed");

  return (
    <main className="page">
      <header className="pb-5 pt-4">
        <p className="eyebrow text-sea">{stage ? `${stage.chapterLabel} · Missions` : "Missions"}</p>
        <h1 className="headline mt-2 text-[2.1rem] leading-[1.02] text-ivory text-balance">{stage?.title ?? "Your missions"}</h1>
        {stage?.intro && <p className="mt-3 text-[1rem] leading-relaxed text-ivory-2">{stage.intro}</p>}
      </header>
      <StatusBanner />

      {evaluation && <ReadinessPanel readiness={evaluation.readiness} compact />}

      {stage?.saveAdvice && (
        <div className="mt-4 flex gap-3 rounded-[var(--radius-card)] border border-coral/30 bg-coral/8 p-4">
          <Save size={20} className="mt-0.5 shrink-0 text-coral" aria-hidden />
          <div>
            <p className="eyebrow text-coral">Save advice</p>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ivory">{stage.saveAdvice}</p>
          </div>
        </div>
      )}

      {upNext.length > 0 && (
        <section aria-labelledby="up-next" className="mt-8">
          <SectionLabel>
            <span id="up-next">Up next in the story</span>
          </SectionLabel>
          <div className="space-y-3">
            {upNext.map((r) => (
              <UpNextCard key={r.id} record={r} />
            ))}
          </div>
        </section>
      )}

      {roster.length > 0 && (
        <section aria-labelledby="story-missions" className="mt-8">
          <SectionLabel>
            <span id="story-missions">Story missions</span>
          </SectionLabel>
          <p className="-mt-1 mb-3 text-[0.8125rem] leading-snug text-ivory-3">
            Every story mission in the game, by chapter. Tick any you&apos;ve played, and the missions it depends on tick too. Titles you haven&apos;t reached stay hidden until you tap Reveal.
          </p>
          <div className="space-y-2">
            {chapters.map((c) => (
              <ChapterGroup
                key={c}
                chapter={c}
                entries={roster.filter((r) => r.chapter === c)}
                current={c === chapter}
                revealed={revealed}
              />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="side-missions" className="mt-8">
        <SectionLabel aside={<span className="text-[0.8125rem] text-ivory-3">{sideDone.length} done</span>}>
          <span id="side-missions">Side missions</span>
        </SectionLabel>
        {sideOpen.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-rule-strong p-4 text-[0.9rem] text-ivory-3">
            No side missions open right now.
          </p>
        ) : (
          <MissionList records={sideOpen} limit={6} revealed={revealed} />
        )}
        {sideDone.length > 0 && <Folded title={`${sideDone.length} side mission${sideDone.length === 1 ? "" : "s"} done`} records={sideDone} revealed={revealed} />}
      </section>

      {evaluation && <LongHaul evaluation={evaluation} />}

      {stage && <VerificationNote className="mt-8">{VERIFICATION_COPY[stage.verification]}</VerificationNote>}
      {!stage && evaluation && <VerificationNote className="mt-8">{evaluation.coverageNote}</VerificationNote>}
    </main>
  );
}

function UpNextCard({ record }: { record: PublicGuideRecord }) {
  const { openRecord, openCheck, mark } = useActions();
  const guide = hasGuide(record);
  const firstPrep = record.prep?.[0];
  return (
    <article className="rounded-[var(--radius-card)] border border-rule-strong bg-panel p-4">
      <button type="button" onClick={() => openRecord(record.id)} className="tap block w-full text-left">
        <p className="headline text-[1.35rem] leading-tight text-ivory">{record.name}</p>
        {firstPrep ? (
          <p className="mt-2 flex gap-2 text-[0.9rem] leading-relaxed text-ivory-2">
            <BookOpenCheck size={16} className="mt-1 shrink-0 text-gold" aria-hidden />
            <span>
              <span className="font-medium text-gold">Before you start: </span>
              {firstPrep}
            </span>
          </p>
        ) : (
          <p className="mt-1.5 text-[0.9rem] text-ivory-3">{record.guidance}</p>
        )}
        {record.saveBeforeStarting && <p className="mt-2 text-[0.8125rem] font-medium text-coral">Make a separate save before starting.</p>}
      </button>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => openRecord(record.id)}
          className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold px-4 text-[0.875rem] font-medium text-ink hover:bg-[#ebc27e]"
        >
          <Lightbulb size={16} aria-hidden /> {guide ? "Mission guide" : "Details"}
        </button>
        <button
          type="button"
          onClick={() => openCheck(record.id)}
          className="tap inline-flex min-h-11 items-center rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12"
        >
          Check before starting
        </button>
        <button
          type="button"
          onClick={() => mark(record, "complete")}
          className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12"
        >
          <Check size={16} aria-hidden /> Done
        </button>
      </div>
    </article>
  );
}

function MissionList({ records, limit, revealed }: { records: PublicGuideRecord[]; limit: number; revealed: RevealedTitles }) {
  const [all, setAll] = useState(false);
  const shown = all || records.length <= limit + 2 ? records : records.slice(0, limit);
  return (
    <>
      <ul className="divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule">
        {shown.map((r) => (
          <MissionRow key={r.id} record={r} revealed={revealed} />
        ))}
      </ul>
      {shown.length < records.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="tap mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[0.875rem] font-medium text-sea hover:bg-panel/60"
        >
          Show {records.length - shown.length} more <ChevronDown size={16} aria-hidden />
        </button>
      )}
    </>
  );
}

function MissionRow({ record, revealed }: { record: PublicGuideRecord; revealed: RevealedTitles }) {
  const { mark, openRecord } = useActions();
  const done = record.status === "completed";
  const minutes = formatMinutes(record.estimatedMinutes);
  const hidden = record.name === "Spoiler" || record.nameWithheld;
  const title = revealed.titles[record.id];
  const meta = [title ? "Title revealed" : null, record.area?.label, minutes, hasGuide(record) && !done ? "Guide" : null].filter(Boolean);
  return (
    <li className="flex items-center bg-panel/50">
      <button
        type="button"
        aria-label={done ? `${record.name}: done. Mark not done` : `Mark ${record.name} complete`}
        aria-pressed={done}
        onClick={() => mark(record, done ? null : "complete")}
        className="tap grid size-14 shrink-0 place-items-center"
      >
        <span className={cx("grid size-7 place-items-center rounded-full border-2", done ? "border-sea bg-sea text-ink" : "border-ivory-3/60")}>
          {done && <Check size={15} strokeWidth={3} aria-hidden />}
        </span>
      </button>
      <button type="button" onClick={() => openRecord(record.id)} className="tap flex min-h-14 min-w-0 flex-1 items-center gap-2 py-2 pr-3 text-left">
        <span className="min-w-0 flex-1">
          <span className={cx("block truncate text-[0.975rem]", done ? "text-ivory-2" : "text-ivory")}>{title ?? record.name}</span>
          {meta.length > 0 && <span className="block text-[0.75rem] text-ivory-3">{meta.join(" · ")}</span>}
        </span>
        {!(hidden && !title) && <ChevronRight size={18} className="shrink-0 text-ivory-3" aria-hidden />}
      </button>
      {hidden && !title && <RevealButton recordId={record.id} label={record.name} revealed={revealed} />}
    </li>
  );
}

function Folded({ title, records, revealed }: { title: string; records: PublicGuideRecord[]; revealed: RevealedTitles }) {
  const [openList, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={openList}
        onClick={() => setOpen((v) => !v)}
        className="tap flex min-h-12 w-full items-center justify-between rounded-2xl border border-rule bg-panel/40 px-4 text-left text-[0.925rem] text-ivory-2 hover:bg-panel/70"
      >
        {title}
        <ChevronDown size={18} className={cx("text-ivory-3 transition-transform", openList && "rotate-180")} aria-hidden />
      </button>
      {openList && (
        <ul className="mt-2 divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule">
          {records.map((r) => (
            <MissionRow key={r.id} record={r} revealed={revealed} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ChapterGroup({
  chapter, entries, current, revealed,
}: { chapter: number; entries: RosterEntry[]; current: boolean; revealed: RevealedTitles }) {
  // Follows "you're here" until the player opens or closes it themselves.
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? current;
  const done = entries.filter((e) => e.status === "completed").length;
  const label = `Chapter ${String(chapter).padStart(2, "0")}`;
  return (
    <section aria-label={`${label} story`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setToggled(!open)}
        className={cx(
          "tap flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 text-left hover:bg-panel/70",
          current ? "border-sea/40 bg-sea/8" : "border-rule bg-panel/40",
        )}
      >
        <span className="text-[0.95rem] font-medium text-ivory">
          {label}
          {current && <span className="ml-2 text-[0.75rem] font-normal text-sea">You&apos;re here</span>}
        </span>
        <span className="flex items-center gap-2 text-[0.8125rem] text-ivory-3">
          <span>{`${done} of ${entries.length} done`}</span>
          <ChevronDown size={18} className={cx("transition-transform", open && "rotate-180")} aria-hidden />
        </span>
      </button>
      {open && (
        <ul className="mt-2 divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule">
          {entries.map((entry, i) => (
            <RosterRow key={entry.recordId} entry={entry} index={i + 1} chapter={chapter} revealed={revealed} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RosterRow({ entry, index, chapter, revealed }: { entry: RosterEntry; index: number; chapter: number; revealed: RevealedTitles }) {
  const { mark, openRecord } = useActions();
  const done = entry.status === "completed";
  const title = revealed.titles[entry.recordId];
  const name = title ?? entry.label;
  const sub = done ? null : entry.status === "available" ? "Available now" : "Not reached in the guide yet";
  return (
    <li className={cx("flex items-center", entry.status === "upcoming" ? "bg-panel/25" : "bg-panel/50")}>
      <button
        type="button"
        aria-label={done ? `${name}: done. Mark not done` : `Mark chapter ${chapter} story mission ${index} complete`}
        aria-pressed={done}
        onClick={() => mark({ id: entry.recordId, name }, done ? null : "complete")}
        className="tap grid size-14 shrink-0 place-items-center"
      >
        <span className={cx("grid size-7 place-items-center rounded-full border-2", done ? "border-sea bg-sea text-ink" : "border-ivory-3/60")}>
          {done && <Check size={15} strokeWidth={3} aria-hidden />}
        </span>
      </button>
      <button
        type="button"
        disabled={entry.status === "upcoming"}
        onClick={() => openRecord(entry.recordId)}
        className="tap flex min-h-14 min-w-0 flex-1 items-center gap-2 py-2 pr-2 text-left disabled:cursor-default"
      >
        <span className="w-6 shrink-0 text-[0.8125rem] tabular-nums text-ivory-3">{String(index).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1">
          <span className={cx("block truncate text-[0.975rem]", done ? "text-ivory-2" : entry.status === "upcoming" ? "text-ivory-3" : "text-ivory")}>{name}</span>
          {sub && <span className="block text-[0.75rem] text-ivory-3">{sub}</span>}
        </span>
      </button>
      {entry.nameWithheld && !title && <RevealButton recordId={entry.recordId} label={`chapter ${chapter} story mission ${index}`} revealed={revealed} />}
    </li>
  );
}

function RevealButton({ recordId, label, revealed }: { recordId: string; label: string; revealed: RevealedTitles }) {
  const busy = revealed.pending === recordId;
  const failed = revealed.failed === recordId;
  return (
    <button
      type="button"
      onClick={() => revealed.reveal(recordId)}
      disabled={busy}
      aria-label={`Reveal the title of ${label}`}
      className="tap mr-2 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-ivory/8 px-3 text-[0.8125rem] text-ivory-2 hover:bg-ivory/12"
    >
      <Eye size={14} aria-hidden /> {busy ? "…" : failed ? "Unavailable" : "Reveal"}
    </button>
  );
}

/** A one-line pointer to the long-haul goals instead of listing them here. */
function LongHaul({ evaluation }: { evaluation: GuideEvaluation }) {
  const items = evaluation.records.filter((r) => (LONG_HAUL.has(r.kind) || r.tags.includes("100%")) && open(r));
  if (items.length === 0) return null;
  const checklist = items.filter((r) => r.kind !== "achievement").length;
  const trophies = items.filter((r) => r.kind === "achievement").length;
  const missable = items.some((r) => r.missable === "yes");
  return (
    <Link href="/explore" className="tap mt-9 flex items-center gap-3 rounded-[var(--radius-card)] border border-rule bg-panel/60 p-4 hover:bg-panel">
      <Trophy size={20} className="shrink-0 text-gold" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-medium text-ivory">Long-term goals</span>
        <span className="mt-0.5 block text-[0.8125rem] text-ivory-3">
          {[checklist && `${checklist} 100% checklist items`, trophies && `${trophies} trophies`].filter(Boolean).join(" · ")}
          {missable ? "" : " · nothing missable, so no rush"}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-ivory-3" aria-hidden />
    </Link>
  );
}
