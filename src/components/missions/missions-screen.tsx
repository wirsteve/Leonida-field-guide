"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Check, ChevronDown, Gamepad2, ChevronRight, Eye, EyeOff, Lightbulb, Lock, Save, Trophy } from "lucide-react";
import type { GuideEvaluation, PlayAs, PublicGuideRecord, RosterEntry } from "@/contracts";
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

type RosterFilter = "all" | "todo" | "done" | PlayAs;
const FILTERS: { id: RosterFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "To do" },
  { id: "done", label: "Done" },
  { id: "Jason", label: "Jason" },
  { id: "Lucia", label: "Lucia" },
  { id: "Both", label: "Together" },
];

function matchesFilter(entry: RosterEntry, filter: RosterFilter): boolean {
  if (filter === "all") return true;
  if (filter === "todo") return entry.status !== "completed";
  if (filter === "done") return entry.status === "completed";
  return entry.playAs === filter;
}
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
  const [filter, setFilter] = useState<RosterFilter>("all");
  const { apply } = useGuide();
  const { notify } = useActions();
  // "I'm up to this one": tick exactly what it depends on, then offer the other earlier ones.
  const catchUpTo = async (recordId: string): Promise<string[]> => {
    const at = roster.findIndex((r) => r.recordId === recordId);
    const target = roster[at];
    const required = new Set(target?.requires ?? []);
    const ids = roster.filter((r) => required.has(r.recordId) && r.status !== "completed").map((r) => r.recordId);
    const others = roster.slice(0, at).filter((r) => !required.has(r.recordId) && r.status !== "completed").map((r) => r.recordId);
    if (ids.length > 0) {
      const ok = await apply({ type: "mark-records", recordIds: ids, mark: "complete", via: "journal" }, `Caught up: ${ids.length} story missions`);
      if (ok) notify(`Marked ${ids.length} mission${ids.length === 1 ? "" : "s"} it depends on`, true);
    }
    return others;
  };
  const tickOthers = async (ids: string[]) => {
    const ok = await apply({ type: "mark-records", recordIds: ids, mark: "complete", via: "journal" }, `Caught up: ${ids.length} more story missions`);
    if (ok) notify(`Marked ${ids.length} earlier mission${ids.length === 1 ? "" : "s"} done`, true);
  };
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
      <MissionDossier
        chapterLabel={stage?.chapterLabel ?? null}
        chapter={chapter}
        title={stage?.title ?? "Your missions"}
        intro={stage?.intro}
        roster={roster}
      />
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
          <UpNextCard record={upNext[0]} />
          {upNext.length > 1 && <AlsoOpen records={upNext.slice(1)} />}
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
          <div role="group" aria-label="Filter story missions" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cx(
                  "tap min-h-11 shrink-0 rounded-full px-4 text-[0.875rem]",
                  filter === f.id ? "bg-ivory text-ink" : "border border-rule bg-panel/50 text-ivory-2 hover:bg-panel",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {chapters.map((c) => (
              <ChapterGroup
                key={c}
                chapter={c}
                entries={roster.filter((r) => r.chapter === c)}
                current={c === chapter}
                revealed={revealed}
                filter={filter}
                onCatchUp={catchUpTo}
                onTickOthers={tickOthers}
              />
            ))}
          </div>
          <SpoilerShield revealed={revealed} />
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

/** "(Jason)" → J, "(Lucia)" → L, "(together)" → J+L, from a neutral label. */
function whoOf(label: string): { short: string; long: string } | null {
  const m = /\((Jason|Lucia|together)\)/i.exec(label);
  if (!m) return null;
  const who = m[1].toLowerCase();
  return who === "jason" ? { short: "J", long: "Jason" } : who === "lucia" ? { short: "L", long: "Lucia" } : { short: "J+L", long: "Jason and Lucia" };
}

function stripWho(label: string): string {
  return label.replace(/\s*\((?:Jason|Lucia|together)\)\s*$/i, "");
}

function AlsoOpen({ records }: { records: PublicGuideRecord[] }) {
  const { openRecord } = useActions();
  return (
    <div className="mt-3">
      <p className="eyebrow mb-2 text-ivory-3">Also open now</p>
      <ul className="space-y-2">
        {records.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => openRecord(r.id)}
              className="tap flex min-h-12 w-full items-center gap-2.5 rounded-2xl border border-gold/25 bg-gold/5 px-3.5 text-left hover:bg-gold/10"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[0.95rem] text-ivory">{r.nameWithheld ? stripWho(r.name) : r.name}</span>
              <PlayChip playAs={r.playAs} label={r.name} />
              <span className="inline-flex items-center gap-1 text-[0.8125rem] text-gold">
                <Lightbulb size={14} aria-hidden /> {hasGuide(r) ? "Guide" : "Details"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PLAY_STYLE: Record<PlayAs, string> = {
  Jason: "bg-sea/15 text-sea ring-sea/30",
  Lucia: "bg-coral/15 text-coral ring-coral/30",
  Both: "bg-gold/15 text-gold ring-gold/30",
};

/** Who you play as: Jason, Lucia or both, as a coloured chip. */
function PlayChip({ playAs, label }: { playAs?: PlayAs; label?: string }) {
  const who: PlayAs | undefined =
    playAs ?? (label ? ({ J: "Jason", L: "Lucia", "J+L": "Both" } as const)[whoOf(label)?.short as "J" | "L" | "J+L"] : undefined);
  if (!who) return null;
  return (
    <span className={cx("inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[0.6875rem] font-semibold uppercase tracking-wider ring-1 ring-inset", PLAY_STYLE[who])}>
      <span className="sr-only">Play as </span>
      {who === "Both" ? "Both" : who}
    </span>
  );
}

function ProgressRing({ value, total, size = 64 }: { value: number; total: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? value / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
        <defs>
          <linearGradient id="ring-sunset" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-coral)" />
            <stop offset="55%" stopColor="var(--color-gold)" />
            <stop offset="100%" stopColor="var(--color-sea)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(242 238 229 / 0.1)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring-sunset)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          style={{ transition: "stroke-dasharray 700ms var(--ease-out-soft)" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-[family-name:var(--font-display)] text-[1rem] font-semibold text-ivory">
        {Math.round(pct * 100)}%
      </span>
    </div>
  );
}

/** One segment per mission: done, available now, or not reached. */
function SegmentBar({ entries }: { entries: RosterEntry[] }) {
  return (
    <span aria-hidden className="mt-2 flex h-1.5 w-full gap-[3px]">
      {entries.map((e) => (
        <span
          key={e.recordId}
          className={cx(
            "h-full flex-1 rounded-full",
            e.status === "completed" ? "bg-sea" : e.status === "available" ? "bg-gold" : "bg-ivory/10",
          )}
        />
      ))}
    </span>
  );
}

function MissionDossier({
  chapterLabel, chapter, title, intro, roster,
}: { chapterLabel: string | null; chapter: number | null; title: string; intro?: string; roster: RosterEntry[] }) {
  const inChapter = roster.filter((r) => r.chapter === chapter);
  const chapterDone = inChapter.filter((r) => r.status === "completed").length;
  const storyDone = roster.filter((r) => r.status === "completed").length;
  return (
    <header className="relative mt-2 overflow-hidden rounded-[1.6rem] border border-rule-strong bg-panel">
      <div aria-hidden className="horizon chart-grid absolute inset-0" />
      <div className="relative p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-sea">{chapterLabel ? `${chapterLabel} · Missions` : "Missions"}</p>
            <h1 className="headline mt-2 text-[1.95rem] leading-[1.04] text-ivory text-balance">{title}</h1>
          </div>
          {chapter !== null && (
            <span aria-hidden className="numeral numeral-lit -mr-1 shrink-0 text-[5.25rem]">
              {String(chapter).padStart(2, "0")}
            </span>
          )}
        </div>
        {intro && <p className="mt-3 text-[0.95rem] leading-relaxed text-ivory-2">{intro}</p>}
        {roster.length > 0 && (
          <div className="mt-5 flex items-center gap-4 rounded-2xl bg-ink/45 p-3.5">
            <ProgressRing value={chapterDone} total={inChapter.length} />
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-ivory-3">This chapter</p>
              <p className="mt-1 text-[0.95rem] text-ivory">
                {chapterDone} of {inChapter.length} story missions
              </p>
              <p className="eyebrow mt-3 text-ivory-3">Whole story</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ivory/10">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-coral via-gold to-sea"
                    style={{ width: `${(storyDone / roster.length) * 100}%`, transition: "width 700ms var(--ease-out-soft)" }}
                  />
                </span>
                <span className="text-[0.75rem] tabular-nums text-ivory-3">
                  {storyDone}/{roster.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function UpNextCard({ record }: { record: PublicGuideRecord }) {
  const { openRecord, openCheck, mark } = useActions();
  const guide = hasGuide(record);
  const firstPrep = record.prep?.[0];
  return (
    <article className="sunset-ring relative overflow-hidden rounded-[var(--radius-card)] p-4">
      <div aria-hidden className="horizon absolute inset-0 opacity-70" />
      <div className="relative">
        <p className="eyebrow flex items-center gap-2 text-coral">
          <span className="beacon size-2 rounded-full bg-coral" aria-hidden />
          Next job
        </p>
        <button type="button" onClick={() => openRecord(record.id)} className="tap mt-2 block w-full text-left">
          <span className="flex flex-wrap items-center gap-2">
            <span className="headline text-[1.5rem] leading-tight text-ivory">{record.nameWithheld ? stripWho(record.name) : record.name}</span>
            <PlayChip playAs={record.playAs} label={record.name} />
          </span>
          {record.contact && <span className="mt-1 block text-[0.875rem] text-ivory-2">For {record.contact}</span>}
          {firstPrep ? (
            <span className="mt-2 flex gap-2 text-[0.9rem] leading-relaxed text-ivory-2">
              <BookOpenCheck size={16} className="mt-1 shrink-0 text-gold" aria-hidden />
              <span>
                <span className="font-medium text-gold">Before you start: </span>
                {firstPrep}
              </span>
            </span>
          ) : (
            <span className="mt-1.5 block text-[0.9rem] text-ivory-3">{record.guidance}</span>
          )}
          {record.saveBeforeStarting && <span className="mt-2 block text-[0.8125rem] font-medium text-coral">Make a separate save before starting.</span>}
        </button>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openRecord(record.id)}
            className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold px-4 text-[0.875rem] font-medium text-ink hover:bg-[#ebc27e]"
          >
            <Lightbulb size={16} aria-hidden /> {guide ? "Mission guide" : "Details"}
          </button>
          <Link
            href="/play"
            className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-coral px-4 text-[0.875rem] font-medium text-ink hover:bg-coral-deep"
          >
            <Gamepad2 size={16} aria-hidden /> Play mode
          </Link>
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
      {hidden && title && <HideButton recordId={record.id} label={title} revealed={revealed} />}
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
  chapter, entries, current, revealed, filter, onCatchUp, onTickOthers,
}: {
  chapter: number; entries: RosterEntry[]; current: boolean; revealed: RevealedTitles; filter: RosterFilter;
  onCatchUp: (recordId: string) => Promise<string[]>;
  onTickOthers: (ids: string[]) => Promise<void>;
}) {
  const [showAll, setShowAll] = useState(false);
  const [catchUp, setCatchUp] = useState(false);
  const [others, setOthers] = useState<string[] | null>(null);
  // Long chapters: show what's done, the next few, and fold the rest ("N more ahead").
  const firstOpen = entries.findIndex((e) => e.status !== "completed");
  const cut = showAll || catchUp || filter !== "all" || firstOpen < 0 ? entries.length : Math.min(entries.length, firstOpen + 3);
  // Follows "you're here" until the player opens or closes it themselves.
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? current;
  const done = entries.filter((e) => e.status === "completed").length;
  const complete = done === entries.length;
  const label = `Chapter ${String(chapter).padStart(2, "0")}`;
  return (
    <section aria-label={`${label} story`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setToggled(!open)}
        className={cx(
          "tap flex w-full items-center gap-3 rounded-[var(--radius-card)] px-4 py-3 text-left",
          current ? "sunset-ring" : "border border-rule bg-panel/45 hover:bg-panel/70",
        )}
      >
        <span aria-hidden className={cx("numeral w-12 shrink-0 text-[2.6rem]", (current || complete) && "numeral-lit")}>
          {String(chapter).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-[0.95rem] font-medium text-ivory">
              <span className="shrink-0">{label}</span>
              {current && (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[0.75rem] font-normal text-coral">
                  <span className="beacon size-1.5 rounded-full bg-coral" aria-hidden /> You&apos;re here
                </span>
              )}
              {complete && !current && <span className="text-[0.75rem] font-normal text-sea">Complete</span>}
            </span>
            <ChevronDown size={18} className={cx("shrink-0 text-ivory-3 transition-transform", open && "rotate-180")} aria-hidden />
          </span>
          <SegmentBar entries={entries} />
          <span className="mt-1.5 block text-[0.75rem] tabular-nums text-ivory-3">{`${done} of ${entries.length} done`}</span>
        </span>
      </button>
      {open && (
        <ul className="rise-in mt-2 divide-y divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule">
          {catchUp && (
            <li className="bg-sea/10 p-3.5 text-[0.875rem] leading-snug text-ivory">
              Find the mission your game lists as next and tap <span className="font-medium text-sea">I&apos;m up to this one</span>. The missions it depends on get marked done.
            </li>
          )}
          {others && others.length > 0 && (
            <li className="bg-sea/10 p-3.5">
              <p className="text-[0.875rem] leading-snug text-ivory">
                Also played the {others.length} other story mission{others.length === 1 ? "" : "s"} above it? This chapter branches, so they aren&apos;t required, but if your game no longer lists them, they&apos;re done.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onTickOthers(others);
                    setOthers(null);
                  }}
                  className="tap inline-flex min-h-11 items-center rounded-full bg-sea px-4 text-[0.875rem] font-medium text-ink hover:bg-sea-deep"
                >
                  Yes, tick them too
                </button>
                <button
                  type="button"
                  onClick={() => setOthers(null)}
                  className="tap inline-flex min-h-11 items-center rounded-full bg-ivory/8 px-4 text-[0.875rem] text-ivory hover:bg-ivory/12"
                >
                  No, just those
                </button>
              </div>
            </li>
          )}
          {entries.map((entry, i) =>
            matchesFilter(entry, filter) && i < cut ? (
              <RosterRow
                key={entry.recordId}
                entry={entry}
                index={i + 1}
                chapter={chapter}
                revealed={revealed}
                onCatchUp={catchUp && entry.status !== "completed" ? async () => { setOthers(await onCatchUp(entry.recordId)); setCatchUp(false); } : undefined}
              />
            ) : null,
          )}
          {cut < entries.length && (
            <li>
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="tap flex min-h-12 w-full items-center justify-center gap-1.5 text-[0.875rem] font-medium text-sea hover:bg-panel/60"
              >
                {entries.length - cut} more story missions ahead · show them
              </button>
            </li>
          )}
          {!entries.some((e) => matchesFilter(e, filter)) && (
            <li className="p-4 text-[0.875rem] text-ivory-3">Nothing in this chapter matches that filter.</li>
          )}
        </ul>
      )}
      {open && entries.some((e) => e.status !== "completed") && (
        <button
          type="button"
          aria-pressed={catchUp}
          onClick={() => setCatchUp((v) => !v)}
          className="tap mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[0.875rem] font-medium text-sea hover:bg-panel/60"
        >
          {catchUp ? "Cancel" : "Played ahead? Catch up in one tap"}
        </button>
      )}
    </section>
  );
}

function RosterRow({
  entry, index, chapter, revealed, onCatchUp,
}: { entry: RosterEntry; index: number; chapter: number; revealed: RevealedTitles; onCatchUp?: () => void }) {
  const { mark, openRecord } = useActions();
  const done = entry.status === "completed";
  const title = revealed.titles[entry.recordId];
  const name = title ?? entry.label;
  const hiddenName = entry.nameWithheld && !title;
  const contact = entry.contact ?? revealed.contacts[entry.recordId];
  // A withheld title shows as "Story mission" plus who you play as.
  const shown = hiddenName ? stripWho(entry.label) : name;
  return (
    <li className={cx("flex items-center", entry.status === "upcoming" ? "bg-panel/25" : entry.status === "available" ? "bg-gold/5" : "bg-panel/50")}>
      <button
        type="button"
        aria-label={done ? `${name}: done. Mark not done` : `Mark chapter ${chapter} story mission ${index} complete`}
        aria-pressed={done}
        onClick={() => mark({ id: entry.recordId, name }, done ? null : "complete")}
        className="tap grid size-14 shrink-0 place-items-center"
      >
        {done ? (
          <span className="stamp-in grid size-7 place-items-center rounded-full bg-sea text-ink shadow-[0_0_0_3px_rgb(118_188_175/0.18)]">
            <Check size={15} strokeWidth={3} aria-hidden />
          </span>
        ) : (
          <span className={cx("grid size-7 place-items-center rounded-full border-2", entry.status === "available" ? "border-gold" : "border-ivory-3/50")} />
        )}
      </button>
      <button
        type="button"
        disabled={entry.status === "upcoming"}
        onClick={() => openRecord(entry.recordId)}
        className="tap flex min-h-14 min-w-0 flex-1 items-center gap-2.5 py-2 pr-2 text-left disabled:cursor-default"
      >
        <span className="w-6 shrink-0 font-[family-name:var(--font-display)] text-[0.875rem] font-semibold tabular-nums text-ivory-3">
          {String(index).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={cx("line-clamp-2 break-words text-[0.975rem]", done ? "text-ivory-2" : entry.status === "upcoming" ? "text-ivory-3" : "text-ivory")}>{shown}</span>
            <PlayChip playAs={entry.playAs} label={entry.label} />
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.75rem]">
            {contact && <span className="text-ivory-2">For {contact}</span>}
            {entry.status === "available" && (
              <span className="flex items-center gap-1.5 text-gold">
                <span className="size-1.5 rounded-full bg-gold" aria-hidden /> Available now
              </span>
            )}
            {entry.status === "upcoming" && (
              <span className="flex items-center gap-1 text-ivory-3">
                <Lock size={11} aria-hidden /> Not reached yet
              </span>
            )}
          </span>
        </span>
      </button>
      {onCatchUp ? (
        <button
          type="button"
          onClick={onCatchUp}
          aria-label={`I'm up to chapter ${chapter} story mission ${index}`}
          className="tap mr-2 inline-flex min-h-11 shrink-0 items-center rounded-full bg-sea px-3 text-[0.8125rem] font-medium text-ink hover:bg-sea-deep"
        >
          I&apos;m up to this one
        </button>
      ) : hiddenName ? (
        <RevealButton recordId={entry.recordId} label={`chapter ${chapter} story mission ${index}`} revealed={revealed} />
      ) : entry.nameWithheld && title ? (
        <HideButton recordId={entry.recordId} label={`chapter ${chapter} story mission ${index}`} revealed={revealed} />
      ) : null}
    </li>
  );
}

function HideButton({ recordId, label, revealed }: { recordId: string; label: string; revealed: RevealedTitles }) {
  return (
    <button
      type="button"
      onClick={() => revealed.hide(recordId)}
      aria-label={`Hide the title of ${label} again`}
      className="tap mr-2 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[0.8125rem] text-ivory-3 hover:bg-ivory/8"
    >
      <EyeOff size={14} aria-hidden /> Hide
    </button>
  );
}

/** Lists how many titles are revealed on this device, with one tap to hide them all again. */
function SpoilerShield({ revealed }: { revealed: RevealedTitles }) {
  const count = Object.keys(revealed.titles).length;
  if (count === 0) return null;
  return (
    <section aria-label="Revealed titles" className="mt-4 flex items-center gap-3 rounded-2xl border border-coral/25 bg-coral/8 px-4 py-2.5">
      <Eye size={18} className="shrink-0 text-coral" aria-hidden />
      <p className="min-w-0 flex-1 text-[0.875rem] text-ivory-2">
        {count} hidden title{count === 1 ? "" : "s"} revealed on this phone.
      </p>
      <button
        type="button"
        onClick={revealed.hideAll}
        className="tap inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ivory/8 px-3.5 text-[0.8125rem] font-medium text-ivory hover:bg-ivory/12"
      >
        <EyeOff size={14} aria-hidden /> Hide all
      </button>
    </section>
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
