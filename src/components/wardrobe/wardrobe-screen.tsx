"use client";

import { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, ChevronDown, Heart, Plus, Shuffle, Trash2 } from "lucide-react";
import { useActions } from "@/components/shell/actions-provider";
import { PageHeader } from "@/components/shell/masthead";
import { Button, Card, SectionLabel } from "@/components/ui/primitives";
import { cx } from "@/components/ui/cx";
import {
  COLOURS,
  COLOUR_LABEL,
  OCCASIONS,
  SLOTS,
  SLOT_LABEL,
  VIBES,
  WHO,
  missingPieces,
  sharedAccent,
  splitNames,
  suggestOutfits,
  type Colour,
  type Occasion,
  type Outfit,
  type Slot,
  type Vibe,
  type WardrobeItem,
  type Who,
} from "./outfits";
import { useWardrobe, wardrobe } from "./store";

const SWATCH = Object.fromEntries(COLOURS.map((c) => [c.id, c.swatch])) as Record<Colour, string>;

function Swatch({ colour, className }: { colour: Colour; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block size-3.5 shrink-0 rounded-full ring-1 ring-inset ring-ivory/25", className)}
      style={{ background: SWATCH[colour] }}
    />
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "tap inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.875rem]",
        active ? "bg-ivory text-ink" : "bg-ivory/8 text-ivory-2 hover:bg-ivory/12",
      )}
    >
      {children}
    </button>
  );
}

/** Outfit ideas from the clothes the player owns in the game. */
export function WardrobeScreen() {
  const { items, looks } = useWardrobe();
  const [who, setWho] = useState<Who>("Jason");
  const [occasionId, setOccasionId] = useState<Occasion["id"]>("any");
  const [seed, setSeed] = useState(1);
  const [match, setMatch] = useState(false);
  const occasion = OCCASIONS.find((o) => o.id === occasionId) ?? OCCASIONS[0];
  const other: Who = who === "Jason" ? "Lucia" : "Jason";

  const accent = useMemo(() => sharedAccent(items), [items]);
  const canMatch = Boolean(accent) && !missingPieces(items, "Jason") && !missingPieces(items, "Lucia");
  const matching = match && canMatch;

  const ideas = useMemo(() => suggestOutfits(items, who, occasion, seed, 3, matching ? accent! : undefined), [items, who, occasion, seed, matching, accent]);
  const partner = useMemo(
    () => (matching ? suggestOutfits(items, other, occasion, seed * 7 + 3, 3, accent!) : []),
    [items, other, occasion, seed, matching, accent],
  );
  const missing = missingPieces(items, who);
  const mine = items.filter((i) => i.who === who);
  const myLooks = looks.filter((l) => l.who === who);

  return (
    <main className="page">
      <PageHeader eyebrow="Wardrobe" title="What to wear" lede="Type in the clothes you own in the game and get outfit ideas for Jason and Lucia." />

      <div role="group" aria-label="Character" className="grid grid-cols-2 gap-1 rounded-full bg-ivory/6 p-1">
        {WHO.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={who === w}
            onClick={() => setWho(w)}
            className={cx("tap min-h-11 rounded-full text-[0.95rem]", who === w ? "bg-ivory font-medium text-ink" : "text-ivory-2")}
          >
            {w}
            <span className={cx("ml-1.5 text-[0.8125rem]", who === w ? "text-ink/60" : "text-ivory-3")}>{items.filter((i) => i.who === w).length}</span>
          </button>
        ))}
      </div>

      <section className="mt-7" aria-label="Outfit ideas">
        <SectionLabel
          aside={
            !missing && (
              <Button size="sm" variant="quiet" onClick={() => setSeed((s) => s + 1)}>
                <Shuffle size={15} aria-hidden /> Shuffle
              </Button>
            )
          }
        >
          Outfit ideas
        </SectionLabel>
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]" role="toolbar" aria-label="Occasion">
          <div className="flex w-max gap-2">
            {OCCASIONS.map((o) => (
              <Chip key={o.id} active={o.id === occasionId} onClick={() => setOccasionId(o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </div>
        {canMatch && (
          <button
            type="button"
            aria-pressed={matching}
            onClick={() => setMatch((m) => !m)}
            className={cx(
              "tap mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.875rem]",
              matching ? "bg-coral/15 text-coral" : "bg-ivory/6 text-ivory-2",
            )}
          >
            <Heart size={15} aria-hidden className={matching ? "fill-current" : undefined} />
            Match Jason &amp; Lucia
            {matching && accent && (
              <span className="inline-flex items-center gap-1 text-ivory-3">
                · <Swatch colour={accent} className="size-3" /> {COLOUR_LABEL[accent].toLowerCase()}
              </span>
            )}
          </button>
        )}

        {missing ? (
          <Card className="mt-3">
            <p className="text-[0.95rem] leading-relaxed text-ivory">
              Add {missing.need.join(" and ")} for {who} (or a one-piece like a dress or suit), and ideas show up here.
            </p>
            <p className="mt-1 text-[0.8125rem] text-ivory-3">Shoes, jackets, hats, glasses and accessories make the ideas better.</p>
          </Card>
        ) : (
          <ol className="mt-3 space-y-3">
            {ideas.map((outfit, i) => (
              <li key={outfit.pieces.map((p) => p.id).join()}>
                <OutfitCard outfit={outfit} index={i} occasion={occasionId} partner={partner[i]} />
              </li>
            ))}
          </ol>
        )}
      </section>

      <AddClothes who={who} />

      {myLooks.length > 0 && (
        <section className="mt-8" aria-label="Saved looks">
          <SectionLabel>Saved looks</SectionLabel>
          <ul className="space-y-2">
            {myLooks.map((look) => {
              const pieces = look.itemIds.map((id) => items.find((i) => i.id === id)).filter((i): i is WardrobeItem => Boolean(i));
              return (
                <li key={look.id} className="flex items-start gap-3 rounded-2xl border border-rule bg-panel/60 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow text-gold">{OCCASIONS.find((o) => o.id === look.occasion)?.label ?? "Look"}</p>
                    <p className="mt-1 text-[0.9rem] leading-snug text-ivory">{pieces.map((p) => p.name).join(" · ")}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove saved look"
                    onClick={() => wardrobe.removeLook(look.id)}
                    className="tap grid size-11 shrink-0 place-items-center rounded-full text-ivory-3 hover:text-ivory"
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8" aria-label={`${who}'s clothes`}>
        <SectionLabel>{`${who}'s clothes · ${mine.length}`}</SectionLabel>
        {mine.length === 0 ? (
          <p className="text-[0.9rem] text-ivory-3">Nothing yet. Add what {who} owns above.</p>
        ) : (
          <ClothesList items={mine} />
        )}
        <p className="mt-4 text-[0.75rem] leading-snug text-ivory-3">
          Saved on this device. Journal → Backup includes your wardrobe, so Send or Export moves it to another device too.
        </p>
      </section>
    </main>
  );
}

function OutfitCard({ outfit, index, occasion, partner }: { outfit: Outfit; index: number; occasion: Occasion["id"]; partner?: Outfit }) {
  const { looks } = useWardrobe();
  const key = (o: Outfit) => o.pieces.map((p) => p.id).sort().join();
  const saved = (o: Outfit) => looks.some((l) => [...l.itemIds].sort().join() === key(o));
  const save = (o: Outfit) => wardrobe.saveLook(o.who, o.pieces.map((p) => p.id), occasion);
  const isSaved = saved(outfit) && (!partner || saved(partner));
  return (
    <article className="rounded-[var(--radius-card)] border border-rule-strong bg-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow text-sea">Idea {index + 1}</p>
        <button
          type="button"
          aria-pressed={isSaved}
          onClick={() => {
            save(outfit);
            if (partner) save(partner);
          }}
          disabled={isSaved}
          className={cx("tap inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem]", isSaved ? "text-gold" : "bg-ivory/6 text-ivory-2 hover:bg-ivory/10")}
        >
          {isSaved ? <BookmarkCheck size={15} aria-hidden /> : <Bookmark size={15} aria-hidden />}
          {isSaved ? "Saved" : "Save look"}
        </button>
      </div>
      <Pieces outfit={outfit} label={partner ? outfit.who : undefined} />
      {partner && <Pieces outfit={partner} label={partner.who} />}
      {outfit.why.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-rule pt-3">
          {outfit.why.map((w) => (
            <li key={w} className="text-[0.875rem] leading-snug text-ivory-2">
              {w}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Pieces({ outfit, label }: { outfit: Outfit; label?: string }) {
  return (
    <div className="mt-2">
      {label && <p className="mb-1 text-[0.75rem] font-medium uppercase tracking-wide text-ivory-3">{label}</p>}
      <ul className="space-y-1.5">
        {outfit.pieces.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5 text-[1rem] text-ivory">
            <Swatch colour={p.colour} />
            <span className="min-w-0 flex-1">{p.name}</span>
            <span className="shrink-0 text-[0.75rem] text-ivory-3">{SLOT_LABEL[p.slot]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AddClothes({ who }: { who: Who }) {
  const { notify } = useActions();
  const [text, setText] = useState("");
  const names = splitNames(text);
  const add = () => {
    if (!names.length) return;
    wardrobe.add(names, who);
    setText("");
    notify(names.length === 1 ? `Added to ${who}'s clothes` : `Added ${names.length} items to ${who}'s clothes`);
  };
  return (
    <section className="mt-8" aria-label="Add clothes">
      <SectionLabel>Add clothes for {who}</SectionLabel>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label htmlFor="wardrobe-add" className="sr-only">
          Clothes to add
        </label>
        <textarea
          id="wardrobe-add"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              add();
            }
          }}
          rows={2}
          placeholder="e.g. red bucket hat, white tee, black jeans"
          className="w-full resize-none rounded-2xl border border-rule-strong bg-ink/40 px-3.5 py-3 text-[1rem] text-ivory placeholder:text-ivory-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-sea"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[0.75rem] leading-snug text-ivory-3">Separate items with commas. Colour and type are guessed; tap an item below to fix them.</p>
          <Button type="submit" variant="primary" disabled={!names.length} className="shrink-0">
            <Plus size={16} aria-hidden /> Add{names.length > 1 ? ` ${names.length}` : ""}
          </Button>
        </div>
      </form>
    </section>
  );
}

function ClothesList({ items }: { items: WardrobeItem[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const groups = SLOTS.map((s) => ({ ...s, items: items.filter((i) => i.slot === s.id) })).filter((g) => g.items.length);
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.id}>
          <p className="mb-1.5 text-[0.75rem] font-medium uppercase tracking-wide text-ivory-3">{g.label}</p>
          <ul className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-panel/60">
            {g.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-expanded={open === item.id}
                  onClick={() => setOpen((o) => (o === item.id ? null : item.id))}
                  className="tap flex min-h-12 w-full items-center gap-3 px-3.5 text-left"
                >
                  <Swatch colour={item.colour} />
                  <span className="min-w-0 flex-1 text-[0.95rem] text-ivory">{item.name}</span>
                  <span className="shrink-0 text-[0.75rem] text-ivory-3">{item.vibes.map((v) => VIBES.find((x) => x.id === v)?.label).join(", ")}</span>
                  <ChevronDown size={16} aria-hidden className={cx("shrink-0 text-ivory-3 transition-transform", open === item.id && "rotate-180")} />
                </button>
                {open === item.id && <ItemEditor item={item} onDone={() => setOpen(null)} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ItemEditor({ item, onDone }: { item: WardrobeItem; onDone: () => void }) {
  const select = "min-h-11 w-full rounded-xl border border-rule-strong bg-ink/40 px-3 text-[0.95rem] text-ivory";
  const toggleVibe = (v: Vibe) => {
    const vibes = item.vibes.includes(v) ? item.vibes.filter((x) => x !== v) : [...item.vibes, v];
    wardrobe.update(item.id, { vibes: vibes.length ? vibes : ["casual"] });
  };
  return (
    <div className="space-y-3 border-t border-rule bg-ink/30 px-3.5 py-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[0.75rem] text-ivory-3">
          Type
          <select className={cx(select, "mt-1")} value={item.slot} onChange={(e) => wardrobe.update(item.id, { slot: e.target.value as Slot })}>
            {SLOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[0.75rem] text-ivory-3">
          Main colour
          <select className={cx(select, "mt-1")} value={item.colour} onChange={(e) => wardrobe.update(item.id, { colour: e.target.value as Colour })}>
            {COLOURS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <p className="text-[0.75rem] text-ivory-3">Vibe</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {VIBES.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={item.vibes.includes(v.id)}
              onClick={() => toggleVibe(v.id)}
              className={cx(
                "tap min-h-11 rounded-full px-3 text-[0.8125rem]",
                item.vibes.includes(v.id) ? "bg-sea/20 text-sea" : "bg-ivory/6 text-ivory-3",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-between gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            wardrobe.remove(item.id);
            onDone();
          }}
        >
          <Trash2 size={15} aria-hidden /> Remove
        </Button>
        <Button size="sm" variant="quiet" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
