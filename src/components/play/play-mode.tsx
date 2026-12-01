"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Eye, Lightbulb, ListChecks, Compass, Sun, SunDim, X } from "lucide-react";
import type { PublicGuideRecord } from "@/contracts";
import { useGuide } from "@/components/guide/guide-provider";
import { useActions } from "@/components/shell/actions-provider";
import { cx } from "@/components/ui/cx";

const open = (r: PublicGuideRecord) => r.status === "available" || r.status === "unsure";
const stripWho = (label: string) => label.replace(/\s*\((?:Jason|Lucia|together)\)\s*$/i, "");

/** Keeps the screen awake while Play mode is open (where the browser allows it). */
function useWakeLock(enabled: boolean) {
  const [active, setActive] = useState(false);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void>; addEventListener: (e: string, f: () => void) => void }> } };
    if (!nav.wakeLock) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        const sentinel = await nav.wakeLock!.request("screen");
        if (cancelled) {
          void sentinel.release();
          return;
        }
        lock.current = sentinel;
        setActive(true);
        sentinel.addEventListener("release", () => setActive(false));
      } catch {
        setActive(false);
      }
    };
    void acquire();
    // The lock drops when the app is backgrounded: take it again on return.
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock.current?.release().catch(() => undefined);
      lock.current = null;
    };
  }, [enabled]);
  return active;
}

/** Big-text, screen-on companion for the mission you're playing right now. */
export function PlayMode() {
  const { evaluation } = useGuide();
  const { mark } = useActions();
  const [awake, setAwake] = useState(true);
  const locked = useWakeLock(awake);
  const story = (evaluation?.records ?? []).filter((r) => r.kind === "story-mission" && open(r));
  const [pickedId, setPickedId] = useState<string | null>(null);
  const record = story.find((r) => r.id === pickedId) ?? story[0];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink" style={{ paddingTop: "var(--safe-top)", paddingBottom: "var(--safe-bottom)" }}>
      <main className="mx-auto flex min-h-full max-w-[640px] flex-col px-4 pb-6">
        <header className="flex items-center justify-between gap-3 py-3">
          <p className="eyebrow text-coral">Play mode</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={awake}
              onClick={() => setAwake((v) => !v)}
              className="tap inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ivory/8 px-3 text-[0.8125rem] text-ivory-2"
            >
              {awake ? <Sun size={15} aria-hidden /> : <SunDim size={15} aria-hidden />}
              {awake ? (locked ? "Screen stays on" : "Keep screen on") : "Screen can sleep"}
            </button>
            <Link href="/missions" aria-label="Leave Play mode" className="tap grid size-11 shrink-0 place-items-center rounded-full bg-ivory/8 text-ivory">
              <X size={20} aria-hidden />
            </Link>
          </div>
        </header>

        {!evaluation && <p className="mt-16 text-center text-[1.1rem] text-ivory-3">Loading your guide…</p>}
        {evaluation && !record && (
          <div className="mt-16 text-center">
            <p className="headline text-[1.8rem] text-ivory">No story mission open right now.</p>
            <p className="mt-2 text-[1rem] text-ivory-3">Check Missions for side stories, or Explore for something fun.</p>
          </div>
        )}

        {story.length > 1 && (
          <div role="group" aria-label="Open story missions" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {story.map((r, i) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={r.id === record?.id}
                onClick={() => setPickedId(r.id)}
                className={cx("tap min-h-11 shrink-0 rounded-full px-4 text-[0.875rem]", r.id === record?.id ? "bg-ivory text-ink" : "bg-ivory/8 text-ivory-2")}
              >
                Mission {i + 1}
                {r.playAs ? ` · ${r.playAs}` : ""}
              </button>
            ))}
          </div>
        )}

        {record && <PlayCard key={record.id} record={record} onDone={() => mark(record, "complete")} />}
      </main>
    </div>
  );
}

function PlayCard({ record, onDone }: { record: PublicGuideRecord; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const prep = record.prep ?? [];
  const approach = record.approach ?? [];
  const hints = record.hints ?? [];
  return (
    <article className="mt-3 flex flex-1 flex-col">
      <h1 className="headline text-[2.4rem] leading-[1.02] text-ivory">{record.nameWithheld ? stripWho(record.name) : record.name}</h1>
      <p className="mt-2 text-[1.05rem] text-ivory-2">
        {[record.playAs && `Play as ${record.playAs === "Both" ? "Jason & Lucia" : record.playAs}`, record.contact && `For ${record.contact}`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {record.saveBeforeStarting && <p className="mt-3 rounded-xl bg-coral/12 px-3.5 py-2.5 text-[1.05rem] font-medium text-coral">Make a separate save before you start.</p>}

      {prep.length > 0 && <BigList icon={<ListChecks size={20} aria-hidden />} title="Before you start" tone="text-gold" items={prep} />}
      {approach.length > 0 && <BigList icon={<Compass size={20} aria-hidden />} title="How to approach it" tone="text-sea" items={approach} />}
      {prep.length + approach.length === 0 && <p className="mt-6 text-[1.1rem] leading-relaxed text-ivory-2">{record.guidance}</p>}

      {hints.length > 0 && (
        <section className="mt-6">
          <p className="eyebrow flex items-center gap-2 text-coral">
            <Lightbulb size={18} aria-hidden /> Stuck?
          </p>
          <ol className="mt-3 space-y-3">
            {hints.slice(0, shown).map((h, i) => (
              <li key={h} className="rise-in rounded-2xl bg-panel p-4 text-[1.15rem] leading-relaxed text-ivory">
                <span className="eyebrow mb-1.5 block text-coral">Hint {i + 1}</span>
                {h}
              </li>
            ))}
          </ol>
          {shown < hints.length && (
            <button
              type="button"
              onClick={() => setShown((n) => n + 1)}
              className="tap mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-coral/15 text-[1.1rem] font-medium text-coral"
            >
              <Eye size={20} aria-hidden /> {shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`}
            </button>
          )}
        </section>
      )}

      <div className="mt-auto pt-8">
        <button
          type="button"
          onClick={onDone}
          className="tap inline-flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-sea text-[1.2rem] font-semibold text-ink hover:bg-sea-deep"
        >
          <Check size={22} aria-hidden /> Mission done
        </button>
      </div>
    </article>
  );
}

function BigList({ icon, title, tone, items }: { icon: React.ReactNode; title: string; tone: string; items: string[] }) {
  return (
    <section className="mt-6">
      <p className={cx("eyebrow flex items-center gap-2", tone)}>
        {icon}
        {title}
      </p>
      <ul className="mt-3 space-y-3">
        {items.map((t) => (
          <li key={t} className="flex gap-3 text-[1.15rem] leading-relaxed text-ivory">
            <span className={cx("mt-[0.7em] size-1.5 shrink-0 rounded-full", tone.replace("text-", "bg-"))} aria-hidden />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
