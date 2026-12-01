"use client";

import { useState } from "react";
import { Check, Landmark, Minus, Plus, Swords } from "lucide-react";
import type { PublicGuideRecord } from "@/contracts";
import { useGuide } from "@/components/guide/guide-provider";
import { useActions } from "@/components/shell/actions-provider";
import { formatCash } from "@/components/ui/primitives";
import { cx } from "@/components/ui/cx";
import { parseAmount } from "@/components/sheets/cash-sheet";

/**
 * Family Savings tiers as the in-game banking app shows them (PowerPyx, medium
 * confidence). Perks only; nothing about the story.
 */
export const FAMILY_TIERS: { at: number; perk: string }[] = [
  { at: 5_000, perk: "Checking limit rises to $15,000" },
  { at: 10_000, perk: "Checking limit $100,000 · 20% off ride-shares" },
  { at: 100_000, perk: "Checking limit $500,000 · 20% off garages" },
  { at: 500_000, perk: "Checking limit $2,000,000 · 10% off liveries" },
  { at: 1_000_000, perk: "A new account tier" },
  { at: 2_000_000, perk: "The top tier" },
];

export function nextTier(balance: number) {
  return FAMILY_TIERS.find((t) => balance < t.at) ?? null;
}

/** Shown once the game has opened the Family Savings account for the player. */
export function FamilySavingsCard({ account }: { account: PublicGuideRecord }) {
  const { state, apply } = useGuide();
  const { notify, openRecord } = useActions();
  const balance = state?.cash.familySavings ?? null;
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(balance === null);
  const next = balance === null ? FAMILY_TIERS[0] : nextTier(balance);
  const prevAt = balance === null ? 0 : [...FAMILY_TIERS].reverse().find((t) => balance >= t.at)?.at ?? 0;
  const pct = next && balance !== null ? Math.min(100, ((balance - prevAt) / (next.at - prevAt)) * 100) : 100;

  const [invalid, setInvalid] = useState(false);
  const save = async () => {
    const amount = parseAmount(draft);
    if (amount === "invalid" || amount === null) {
      setInvalid(amount === "invalid");
      return;
    }
    setInvalid(false);
    if (await apply({ type: "set-family-savings", amount }, `Family Savings: ${formatCash(amount)}`)) {
      notify(`Family Savings set to ${formatCash(amount)}`, true);
      setDraft("");
      setEditing(false);
    }
  };

  return (
    <section aria-label="Family Savings" className="relative overflow-hidden rounded-[1.6rem] border border-rule-strong bg-panel">
      <div aria-hidden className="horizon absolute inset-0 opacity-70" />
      <div className="relative p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-1.5 text-sea">
              <Landmark size={14} aria-hidden /> Family Savings
            </p>
            <p className="headline mt-2 text-[2.2rem] leading-none text-ivory">{balance === null ? "—" : formatCash(balance)}</p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="tap inline-flex min-h-11 items-center rounded-full bg-ivory/8 px-3.5 text-[0.875rem] text-ivory hover:bg-ivory/12"
            >
              Update
            </button>
          )}
        </div>

        {editing && (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label htmlFor="family-savings" className="sr-only">
              Family Savings balance
            </label>
            <input
              id="family-savings"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Balance in your banking app"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-rule-strong bg-ink/50 px-3 text-[1rem] text-ivory placeholder:text-ivory-3 focus:border-sea/60 focus:outline-none"
            />
            <button type="submit" className="tap min-h-11 rounded-xl bg-sea px-4 text-[0.9rem] font-medium text-ink hover:bg-sea-deep">
              Save
            </button>
          </form>
        )}
        {editing && invalid && <p className="mt-2 text-[0.8125rem] text-coral">Use whole dollars, like 12500.</p>}

        {next ? (
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2 text-[0.8125rem]">
              <span className="text-ivory-2">Next tier at {formatCash(next.at)}</span>
              {balance !== null && <span className="tabular-nums text-sea">{formatCash(next.at - balance)} to go</span>}
            </div>
            <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-ivory/10">
              <span className="block h-full rounded-full bg-gradient-to-r from-sea to-gold" style={{ width: `${pct}%` }} />
            </span>
            <p className="mt-1.5 text-[0.8125rem] text-ivory-3">Unlocks: {next.perk}</p>
          </div>
        ) : (
          <p className="mt-4 text-[0.875rem] text-sea">Every tier unlocked.</p>
        )}

        <ol className="mt-4 space-y-1.5" aria-label="Family Savings tiers">
          {FAMILY_TIERS.map((t) => {
            const reached = balance !== null && balance >= t.at;
            return (
              <li key={t.at} className="flex items-center gap-2.5 text-[0.8125rem]">
                <span className={cx("grid size-5 shrink-0 place-items-center rounded-full", reached ? "bg-sea text-ink" : "border border-ivory-3/50")}>
                  {reached && <Check size={12} strokeWidth={3} aria-hidden />}
                </span>
                <span className={cx("w-20 shrink-0 tabular-nums", reached ? "text-ivory" : "text-ivory-2")}>{formatCash(t.at)}</span>
                <span className={reached ? "text-ivory-2" : "text-ivory-3"}>{t.perk}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[0.75rem] leading-snug text-ivory-3">
          Deposits can&apos;t be taken back out. Enter the balance from your in-game banking app.{" "}
          <button type="button" onClick={() => openRecord(account.id)} className="tap inline-flex min-h-11 items-center text-sea">
            About the account
          </button>
        </p>
      </div>
    </section>
  );
}

/** Gang operations: a fixed count toward 100%, so a quick counter is worth having here. */
export function GangHitsCard({ record }: { record: PublicGuideRecord }) {
  const { state, apply } = useGuide();
  const { openRecord } = useActions();
  const count = state?.collectibles[record.id] ?? 0;
  const total = record.collectibleTotal ?? null;
  const setCount = (n: number) =>
    apply({ type: "set-collectible-count", setId: record.id, count: Math.max(0, total ? Math.min(total, n) : n) }, `${record.name}: ${n}`);
  return (
    <section aria-label="Gang hits" className="flex items-center gap-3 rounded-[var(--radius-card)] border border-rule bg-panel/60 p-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-coral/12 text-coral">
        <Swords size={18} aria-hidden />
      </span>
      <button type="button" onClick={() => openRecord(record.id)} className="tap min-w-0 flex-1 text-left">
        <span className="block text-[0.95rem] font-medium text-ivory">Gang hits</span>
        <span className="block text-[0.8125rem] tabular-nums text-ivory-3">
          {count}
          {total ? ` of ${total}` : ""} cleared · counts toward 100%
        </span>
      </button>
      <button
        type="button"
        aria-label="One fewer gang hit"
        disabled={count === 0}
        onClick={() => setCount(count - 1)}
        className="tap grid size-11 place-items-center rounded-full bg-ivory/8 text-ivory disabled:opacity-40"
      >
        <Minus size={16} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="One more gang hit"
        disabled={total !== null && count >= total}
        onClick={() => setCount(count + 1)}
        className="tap grid size-11 place-items-center rounded-full bg-coral text-ink disabled:opacity-40"
      >
        <Plus size={16} aria-hidden />
      </button>
    </section>
  );
}
