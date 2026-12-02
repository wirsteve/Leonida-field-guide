"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { useActions } from "@/components/shell/actions-provider";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/primitives";
import { cx } from "@/components/ui/cx";
import { CATALOGUE_GROUPS, fromCatalogue, itemName, loadCatalogue, searchCatalogue, type CatalogueEntry } from "./catalogue";
import { ImageCredit, PieceImage } from "./flat-lay";
import { owns, type Who } from "./outfits";
import { useWardrobe, wardrobe } from "./store";

const PAGE = 40;
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Browse the in-game shop catalogue and tick what the character owns. */
export function CatalogueSheet({ open, onClose, who }: { open: boolean; onClose: () => void; who: Who }) {
  const { items } = useWardrobe();
  const { notify } = useActions();
  const [entries, setEntries] = useState<CatalogueEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<(typeof CATALOGUE_GROUPS)[number]["id"]>("all");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    if (!open || entries) return;
    let live = true;
    void loadCatalogue().then((e) => {
      if (live) setEntries(e);
    });
    return () => {
      live = false;
    };
  }, [open, entries]);

  const results = useMemo(() => (entries ? searchCatalogue(entries, who, query, group) : []), [entries, who, query, group]);
  const total = entries?.filter((e) => e.who.includes(who)).length ?? 0;

  const toggle = (e: CatalogueEntry) => {
    const name = itemName(e);
    const existing = items.find((i) => i.who === who && i.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      wardrobe.remove(existing.id);
      notify(`Removed ${name}`);
    } else {
      wardrobe.addItems([fromCatalogue(e, who)]);
      notify(`Added ${name}`);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} eyebrow={`${who}'s wardrobe`} title="Shop catalogue">
      <div className="pb-2">
        <p className="text-[0.875rem] leading-snug text-ivory-2">
          Real items from the clothing stores. Tap the ones {who} owns.
          {who === "Jason" && " Most of this list is Lucia's clothing, so Jason's is short: type anything else he owns."}
        </p>
        <label className="mt-3 flex min-h-12 items-center gap-2 rounded-2xl border border-rule-strong bg-ink/40 px-3.5">
          <Search size={17} aria-hidden className="text-ivory-3" />
          <span className="sr-only">Search the catalogue</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search, e.g. black crop top"
            className="min-w-0 flex-1 bg-transparent text-[1rem] text-ivory placeholder:text-ivory-3 focus:outline-none"
          />
        </label>
        <div className="-mx-5 mt-2 overflow-x-auto px-5 [scrollbar-width:none]" role="toolbar" aria-label="Catalogue sections">
          <div className="flex w-max gap-2">
            {CATALOGUE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                onClick={() => {
                  setGroup(g.id);
                  setLimit(PAGE);
                }}
                className={cx("tap min-h-11 shrink-0 rounded-full px-3.5 text-[0.8125rem]", group === g.id ? "bg-ivory text-ink" : "bg-ivory/8 text-ivory-2")}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {!entries ? (
          <p className="mt-6 text-center text-ivory-3">Loading the catalogue…</p>
        ) : (
          <>
            <p className="mt-3 text-[0.75rem] text-ivory-3">
              {results.length} of {total} items
            </p>
            <ul className="mt-2 divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-panel/60">
              {results.slice(0, limit).map((e) => {
                const name = itemName(e);
                const have = owns(items, who, name);
                const draw = fromCatalogue(e, who);
                return (
                  <li key={e.key}>
                    <button
                      type="button"
                      aria-pressed={have}
                      aria-label={`${have ? "Remove" : "Add"} ${name}`}
                      onClick={() => toggle(e)}
                      className="tap flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left"
                    >
                      <PieceImage piece={{ ...draw, id: e.key }} label={false} className="size-14 shrink-0 rounded-xl" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.95rem] leading-snug text-ivory">{e.name}</span>
                        <span className="block text-[0.8125rem] leading-snug text-ivory-3">
                          {e.design}
                          {e.price !== null && ` · ${usd(e.price)}`}
                        </span>
                        {e.image && e.pictured && e.pictured !== e.design && (
                          <span className="block text-[0.6875rem] leading-snug text-ivory-3">Pictured in {e.pictured}</span>
                        )}
                      </span>
                      <span
                        className={cx(
                          "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[0.8125rem]",
                          have ? "bg-sea/20 text-sea" : "bg-ivory/8 text-ivory-2",
                        )}
                      >
                        {have ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
                        {have ? "Owned" : "Add"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {results.length > limit && (
              <Button className="mt-3 w-full" variant="quiet" onClick={() => setLimit((l) => l + PAGE)}>
                Show more ({results.length - limit} left)
              </Button>
            )}
            {results.length === 0 && <p className="mt-4 text-center text-[0.9rem] text-ivory-3">Nothing matches. Try fewer words.</p>}
            {entries.some((e) => e.image) && <ImageCredit className="mt-4" />}
          </>
        )}
      </div>
    </Sheet>
  );
}
