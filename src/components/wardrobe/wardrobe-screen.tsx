"use client";

import { useMemo, useRef, useState } from "react";
import {
  Camera,
  Store,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  Heart,
  Lock,
  Plus,
  RefreshCw,
  Share2,
  Shirt,
  ShoppingBag,
  Shuffle,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useActions } from "@/components/shell/actions-provider";
import { PageHeader } from "@/components/shell/masthead";
import { Button, Card, SectionLabel } from "@/components/ui/primitives";
import { cx } from "@/components/ui/cx";
import {
  BASICS,
  COLOURS,
  COLOUR_LABEL,
  OCCASIONS,
  SLOTS,
  SLOT_LABEL,
  THEME_IDS,
  VIBES,
  WHO,
  buyNext,
  guessItem,
  missingPieces,
  outfitText,
  owns,
  recentlyWorn,
  sharedAccent,
  splitNames,
  suggestOutfits,
  swapOptions,
  type BuyIdea,
  type Colour,
  type Occasion,
  type Outfit,
  type Slot,
  type StyleContext,
  type Vibe,
  type WardrobeItem,
  type Who,
} from "./outfits";
import { useWardrobe, wardrobe } from "./store";
import { FlatLay, ImageCredit, fromNiaDB, usePieceImage } from "./flat-lay";
import { photos as photoStore, usePhotos } from "./photos";
import { CatalogueSheet } from "./catalogue-sheet";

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

/** The player's own photo of a piece if they added one, else its colour swatch. */
function Thumb({ item, className, swatchClassName }: { item: WardrobeItem; className?: string; swatchClassName?: string }) {
  const src = usePieceImage(item);
  if (!src) return <Swatch colour={item.colour} className={swatchClassName} />;
  // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote image
  return <img src={src} alt="" className={cx("shrink-0 rounded-lg object-cover ring-1 ring-ivory/15", className ?? "size-9")} />;
}

/** "Add photo": the player's own screenshot or photo, kept on this device. */
function PhotoButton({ id, label, has }: { id: string; label: string; has: boolean }) {
  const { notify } = useActions();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="sm" variant="quiet" onClick={() => input.current?.click()}>
        <Camera size={14} aria-hidden /> {has ? "Change photo" : label}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={label}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          notify((await photoStore.set(id, file)) ? "Photo added" : "Couldn't use that photo");
        }}
      />
      {has && (
        <Button size="sm" variant="ghost" onClick={() => void photoStore.remove(id)}>
          Remove photo
        </Button>
      )}
    </>
  );
}

function Chip({ active, onClick, children, tone = "ivory" }: { active: boolean; onClick: () => void; children: React.ReactNode; tone?: "ivory" | "coral" }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "tap inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.875rem]",
        active ? (tone === "coral" ? "bg-coral text-ink" : "bg-ivory text-ink") : "bg-ivory/8 text-ivory-2 hover:bg-ivory/12",
      )}
    >
      {children}
    </button>
  );
}

function SmallAction({ onClick, children, label, active, disabled }: { onClick: () => void; children: React.ReactNode; label?: string; active?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      className={cx(
        "tap inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] disabled:opacity-60",
        active ? "text-gold" : "bg-ivory/6 text-ivory-2 hover:bg-ivory/10",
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
  const [lockId, setLockId] = useState<string | null>(null);
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const ideasRef = useRef<HTMLElement>(null);
  const occasion = OCCASIONS.find((o) => o.id === occasionId) ?? OCCASIONS[0];
  const other: Who = who === "Jason" ? "Lucia" : "Jason";

  const locked = items.find((i) => i.id === lockId && i.who === who);
  const accent = useMemo(() => sharedAccent(items), [items]);
  const recent = useMemo(() => recentlyWorn(items), [items]);
  const canMatch = Boolean(accent) && !missingPieces(items, "Jason") && !missingPieces(items, "Lucia");
  const matching = match && canMatch && !locked;

  const ctx: StyleContext = useMemo(() => ({ accent: matching ? accent! : undefined, recent, lock: locked?.id }), [matching, accent, recent, locked]);
  const ideas = useMemo(() => suggestOutfits(items, who, occasion, seed, 3, ctx), [items, who, occasion, seed, ctx]);
  const partner = useMemo(
    () => (matching ? suggestOutfits(items, other, occasion, seed * 7 + 3, 3, { accent: accent!, recent }) : []),
    [items, other, occasion, seed, matching, accent, recent],
  );
  const missing = missingPieces(items, who);
  const mine = items.filter((i) => i.who === who);
  const myLooks = looks.filter((l) => l.who === who);
  const everyday = OCCASIONS.filter((o) => !THEME_IDS.has(o.id));
  const themes = OCCASIONS.filter((o) => THEME_IDS.has(o.id));

  const buildAround = (item: WardrobeItem) => {
    setLockId(item.id);
    setMatch(false);
    ideasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="page">
      <PageHeader eyebrow="Wardrobe" title="What to wear" lede="Type in the clothes you own in the game and get outfit ideas for Jason and Lucia." />

      <div role="group" aria-label="Character" className="grid grid-cols-2 gap-1 rounded-full bg-ivory/6 p-1">
        {WHO.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={who === w}
            onClick={() => {
              setWho(w);
              setLockId(null);
            }}
            className={cx("tap min-h-11 rounded-full text-[0.95rem]", who === w ? "bg-ivory font-medium text-ink" : "text-ivory-2")}
          >
            {w}
            <span className={cx("ml-1.5 text-[0.8125rem]", who === w ? "text-ink/60" : "text-ivory-3")}>{items.filter((i) => i.who === w).length}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setCatalogueOpen(true)}
        className="tap mt-4 flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-card)] border border-rule-strong bg-panel px-4 py-3 text-left hover:bg-panel-2"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
          <Store size={19} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[1rem] font-medium text-ivory">Shop catalogue</span>
          <span className="block text-[0.8125rem] leading-snug text-ivory-3">
            {who === "Lucia" ? "Pick Lucia's clothes from the real in-game items" : "Pick from the real in-game items (a short list for Jason)"}
          </span>
        </span>
      </button>
      <CatalogueSheet open={catalogueOpen} onClose={() => setCatalogueOpen(false)} who={who} />

      {mine.length < 6 && <QuickStart who={who} />}

      <section ref={ideasRef} className="mt-7 scroll-mt-4" aria-label="Outfit ideas">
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
            {everyday.map((o) => (
              <Chip key={o.id} active={o.id === occasionId} onClick={() => setOccasionId(o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </div>
        <div className="-mx-4 mt-2 overflow-x-auto px-4 [scrollbar-width:none]" role="toolbar" aria-label="Themes">
          <div className="flex w-max items-center gap-2">
            <span className="eyebrow pr-1 text-ivory-3">Themes</span>
            {themes.map((o) => (
              <Chip key={o.id} tone="coral" active={o.id === occasionId} onClick={() => setOccasionId(o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          {locked && (
            <button
              type="button"
              onClick={() => setLockId(null)}
              aria-label={`Stop building around ${locked.name}`}
              className="tap inline-flex min-h-11 items-center gap-2 rounded-full bg-sea/15 px-4 text-[0.875rem] text-sea"
            >
              <Lock size={14} aria-hidden /> Built around {locked.name} <X size={14} aria-hidden />
            </button>
          )}
          {canMatch && !locked && (
            <button
              type="button"
              aria-pressed={matching}
              onClick={() => setMatch((m) => !m)}
              className={cx(
                "tap inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.875rem]",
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
        </div>

        {missing ? (
          <Card className="mt-3">
            <p className="text-[0.95rem] leading-relaxed text-ivory">
              Add {missing.need.join(" and ")} for {who} (or a one-piece like a dress or suit), and ideas show up here.
            </p>
            <p className="mt-1 text-[0.8125rem] text-ivory-3">Shoes, jackets, hats, glasses and accessories make the ideas better.</p>
          </Card>
        ) : ideas.length === 0 ? (
          <Card className="mt-3">
            <p className="text-[0.95rem] text-ivory">Nothing works around that piece yet. Add something to wear with it, or clear the lock.</p>
          </Card>
        ) : (
          <ol className="mt-3 space-y-3">
            {ideas.map((outfit, i) => (
              <li key={`${seed}-${occasionId}-${outfit.pieces.map((p) => p.id).join()}`}>
                <OutfitCard outfit={outfit} index={i} occasion={occasion} partner={partner[i]} items={items} ctx={ctx} recent={recent} />
              </li>
            ))}
          </ol>
        )}
        {recent.size > 0 && !missing && (
          <p className="mt-2 text-[0.75rem] leading-snug text-ivory-3">Pieces you wore last time get a rest, so ideas stay fresh.</p>
        )}
      </section>

      <AddClothes who={who} />

      <BuyNext who={who} items={items} />

      {myLooks.length > 0 && <Lookbook looks={myLooks} items={items} />}

      <section className="mt-8" aria-label={`${who}'s clothes`}>
        <SectionLabel>{`${who}'s clothes · ${mine.length}`}</SectionLabel>
        {mine.length === 0 ? (
          <p className="text-[0.9rem] text-ivory-3">Nothing yet. Add what {who} owns above.</p>
        ) : (
          <ClothesList items={mine} onBuildAround={buildAround} />
        )}
        <p className="mt-4 text-[0.75rem] leading-snug text-ivory-3">
          Saved on this device. Journal → Backup includes your wardrobe (not photos), so Send or Export moves it to another device too.
        </p>
        {items.some((i) => fromNiaDB(i.image)) && <ImageCredit className="mt-2" />}
      </section>
    </main>
  );
}

/** Saved looks, each with the player's own screenshot of it if they add one. */
function Lookbook({ looks, items }: { looks: ReturnType<typeof useWardrobe>["looks"]; items: WardrobeItem[] }) {
  const photos = usePhotos();
  return (
    <section className="mt-8" aria-label="Lookbook">
      <SectionLabel>Lookbook</SectionLabel>
      <p className="-mt-1 mb-3 text-[0.8125rem] leading-snug text-ivory-3">
        Saved looks. Wear one in the game, take a screenshot, and add it here.
      </p>
      <details className="-mt-1 mb-3 text-[0.8125rem] leading-snug text-ivory-3">
        <summary className="tap min-h-11 cursor-pointer py-2 text-ivory-2">Getting console screenshots onto your phone</summary>
        <p className="pb-2">
          Take a screenshot on your console, then use the PlayStation App or Xbox app to save it to your phone. Or just take a photo of the TV. Photos stay on
          this device and are never uploaded.
        </p>
      </details>
      <ul className="space-y-3">
        {looks.map((look) => {
          const pieces = look.itemIds.map((id) => items.find((i) => i.id === id)).filter((i): i is WardrobeItem => Boolean(i));
          const src = photos[look.id];
          return (
            <li key={look.id} className="overflow-hidden rounded-2xl border border-rule bg-panel/60">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote image
                <img src={src} alt={`Your photo of this ${look.who} look`} className="aspect-video w-full object-cover" />
              ) : (
                <FlatLay pieces={pieces} className="h-[160px] rounded-none" />
              )}
              <div className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="eyebrow text-gold">{OCCASIONS.find((o) => o.id === look.occasion)?.label ?? "Look"}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.9rem] leading-snug text-ivory">
                    {pieces.map((p) => (
                      <span key={p.id} className="inline-flex items-center gap-1.5">
                        <Thumb item={p} className="size-5 rounded" swatchClassName="size-2.5" />
                        {p.name}
                      </span>
                    ))}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <PhotoButton id={look.id} label="Add your screenshot" has={Boolean(src)} />
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Remove saved look"
                  onClick={() => {
                    wardrobe.removeLook(look.id);
                    void photoStore.remove(look.id);
                  }}
                  className="tap grid size-11 shrink-0 place-items-center rounded-full text-ivory-3 hover:text-ivory"
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OutfitCard({
  outfit: initial,
  index,
  occasion,
  partner,
  items,
  ctx,
  recent,
}: {
  outfit: Outfit;
  index: number;
  occasion: Occasion;
  partner?: Outfit;
  items: WardrobeItem[];
  ctx: StyleContext;
  recent: Set<string>;
}) {
  const { looks } = useWardrobe();
  const { notify } = useActions();
  // Swaps are local to this card; a new Shuffle or occasion starts fresh (keyed by the parent).
  const [outfit, setOutfit] = useState(initial);
  const [swaps, setSwaps] = useState<Record<string, number>>({});
  const [worn, setWorn] = useState(false);
  const key = (o: Outfit) => o.pieces.map((p) => p.id).sort().join();
  const saved = (o: Outfit) => looks.some((l) => [...l.itemIds].sort().join() === key(o));
  const all = partner ? [outfit, partner] : [outfit];
  const isSaved = all.every(saved);
  const photos = usePhotos();
  const savedLook = looks.find((l) => [...l.itemIds].sort().join() === key(outfit));
  const lookPhoto = !partner && savedLook ? photos[savedLook.id] : undefined;

  const swap = (piece: WardrobeItem) => {
    const options = swapOptions(outfit, piece.id, items, occasion, ctx);
    if (!options.length) {
      notify(`No other ${SLOT_LABEL[piece.slot].toLowerCase()} to swap in`);
      return;
    }
    const step = swaps[piece.slot] ?? 0;
    setOutfit(options[step % options.length]);
    setSwaps((s) => ({ ...s, [piece.slot]: step + 1 }));
  };

  const share = async () => {
    const text = outfitText(all, occasion);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      notify("Outfit copied");
    } catch (e) {
      if ((e as { name?: string }).name !== "AbortError") notify("Couldn't share the outfit");
    }
  };

  return (
    <article className="rounded-[var(--radius-card)] border border-rule-strong bg-panel p-3.5">
      <div className="flex items-baseline justify-between gap-3 px-0.5">
        <h3 className="headline text-[1.35rem] leading-tight text-ivory">{outfit.title ?? `Idea ${index + 1}`}</h3>
        <span className="eyebrow shrink-0 text-ivory-3">Idea {index + 1}</span>
      </div>
      {partner ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 text-[0.75rem] font-medium uppercase tracking-wide text-ivory-3">{outfit.who}</p>
            <FlatLay pieces={outfit.pieces} className="h-[180px]" />
          </div>
          <div>
            <p className="mb-1 text-[0.75rem] font-medium uppercase tracking-wide text-ivory-3">{partner.who}</p>
            <FlatLay pieces={partner.pieces} className="h-[180px]" />
          </div>
        </div>
      ) : lookPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote image
        <img src={lookPhoto} alt="Your photo of this look" className="mt-2 aspect-video w-full rounded-2xl object-cover" />
      ) : (
        <FlatLay pieces={outfit.pieces} className="mt-2" />
      )}
      <Pieces outfit={outfit} label={partner ? outfit.who : undefined} onSwap={swap} lock={ctx.lock} recent={recent} />
      {partner && <Pieces outfit={partner} label={partner.who} recent={recent} />}
      {outfit.tip && <p className="mt-2 rounded-xl bg-gold/10 px-3 py-2 text-[0.8125rem] leading-snug text-gold">Stylist&apos;s note: {outfit.tip}</p>}
      {outfit.why.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-rule pt-3">
          {outfit.why.map((w) => (
            <li key={w} className="text-[0.875rem] leading-snug text-ivory-2">
              {w}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <SmallAction
          active={isSaved}
          disabled={isSaved}
          onClick={() => all.forEach((o) => wardrobe.saveLook(o.who, o.pieces.map((p) => p.id), occasion.id))}
        >
          {isSaved ? <BookmarkCheck size={15} aria-hidden /> : <Bookmark size={15} aria-hidden />}
          {isSaved ? "Saved" : "Save look"}
        </SmallAction>
        <SmallAction
          active={worn}
          disabled={worn}
          onClick={() => {
            wardrobe.wore(all.flatMap((o) => o.pieces.map((p) => p.id)));
            setWorn(true);
            notify("Nice fit. Those pieces get a rest from the next ideas.");
          }}
        >
          {worn ? <Check size={15} aria-hidden /> : <Shirt size={15} aria-hidden />}
          {worn ? "Wearing it" : "Wore it"}
        </SmallAction>
        <SmallAction onClick={() => void share()}>
          <Share2 size={15} aria-hidden /> Share
        </SmallAction>
      </div>
    </article>
  );
}

function Pieces({
  outfit,
  label,
  onSwap,
  lock,
  recent,
}: {
  outfit: Outfit;
  label?: string;
  onSwap?: (piece: WardrobeItem) => void;
  lock?: string;
  recent: Set<string>;
}) {
  return (
    <div className="mt-2">
      {label && <p className="mb-1 text-[0.75rem] font-medium uppercase tracking-wide text-ivory-3">{label}</p>}
      <ul className="space-y-0.5">
        {outfit.pieces.map((p) => (
          <li key={p.id} className="flex min-h-9 items-center gap-2.5 text-[1rem] text-ivory">
            <Thumb item={p} className="size-8" />
            <span className="min-w-0 flex-1">
              {p.name}
              {p.favourite && <Star size={12} aria-label="favourite" className="ml-1.5 inline fill-gold text-gold" />}
              {recent.has(p.id) && <span className="ml-1.5 text-[0.75rem] text-ivory-3">worn lately</span>}
            </span>
            <span className="shrink-0 text-[0.75rem] text-ivory-3">{SLOT_LABEL[p.slot]}</span>
            {onSwap &&
              (p.id === lock ? (
                <span className="grid size-9 shrink-0 place-items-center text-sea" aria-label="Built around this">
                  <Lock size={14} aria-hidden />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSwap(p)}
                  aria-label={`Swap ${p.name}`}
                  className="tap -my-1 grid size-11 shrink-0 place-items-center rounded-full text-ivory-3 hover:bg-ivory/8 hover:text-ivory"
                >
                  <RefreshCw size={15} aria-hidden />
                </button>
              ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** First visit: tick the common basics the character already has. */
function QuickStart({ who }: { who: Who }) {
  const { items } = useWardrobe();
  const { notify } = useActions();
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const options = BASICS[who].filter((n) => !owns(items, who, n));
  if (!options.length) return null;
  const toggle = (n: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  return (
    <section aria-label="Quick start" className="mt-5 rounded-[var(--radius-card)] border border-rule-strong bg-panel p-4">
      <p className="eyebrow text-gold">Quick start</p>
      <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ivory">Tap the everyday basics {who} already has, then add them in one go.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {options.map((n) => {
          const on = picked.has(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(n)}
              className={cx("tap inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem]", on ? "bg-sea/20 text-sea" : "bg-ivory/6 text-ivory-2")}
            >
              <Swatch colour={guessItem(n).colour} className="size-2.5" />
              {n}
            </button>
          );
        })}
      </div>
      <Button
        className="mt-3"
        variant="primary"
        disabled={!picked.size}
        onClick={() => {
          const added = wardrobe.add([...picked], who);
          setPicked(new Set());
          notify(`Added ${added.length} to ${who}'s clothes`);
        }}
      >
        <Plus size={16} aria-hidden /> Add {picked.size || ""} {picked.size === 1 ? "item" : "items"}
      </Button>
    </section>
  );
}

function AddClothes({ who }: { who: Who }) {
  const { notify } = useActions();
  const [text, setText] = useState("");
  const names = splitNames(text);
  const add = () => {
    if (!names.length) return;
    const added = wardrobe.add(names, who);
    setText("");
    const skipped = names.length - added.length;
    notify(
      added.length === 0
        ? `${who} already has ${names.length === 1 ? "that" : "those"}`
        : `Added ${added.length === 1 ? added[0].name : `${added.length} items`} to ${who}'s clothes${skipped ? ` (${skipped} already there)` : ""}`,
    );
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
          <p className="text-[0.75rem] leading-snug text-ivory-3">
            Separate items with commas. Colour and type are guessed; tap an item below to fix them or add your own photo of it.
          </p>
          <Button type="submit" variant="primary" disabled={!names.length} className="shrink-0">
            <Plus size={16} aria-hidden /> Add{names.length > 1 ? ` ${names.length}` : ""}
          </Button>
        </div>
      </form>
    </section>
  );
}

/** "What should I get next?": everyday basics that would unlock or improve the most outfits. */
function BuyNext({ who, items }: { who: Who; items: WardrobeItem[] }) {
  const { notify } = useActions();
  const [shown, setShown] = useState<Who | null>(null);
  const ideas: BuyIdea[] = useMemo(() => (shown === who ? buyNext(items, who) : []), [shown, who, items]);
  if (items.filter((i) => i.who === who).length === 0) return null;
  return (
    <section className="mt-8" aria-label="What to get next">
      <SectionLabel>What to get next</SectionLabel>
      {shown !== who ? (
        <Button onClick={() => setShown(who)}>
          <ShoppingBag size={16} aria-hidden /> What should {who} get next?
        </Button>
      ) : ideas.length === 0 ? (
        <p className="text-[0.9rem] leading-relaxed text-ivory-2">{who}&apos;s wardrobe already covers the basics. Anything new is just for fun.</p>
      ) : (
        <ul className="space-y-2">
          {ideas.map((idea) => (
            <li key={idea.name} className="flex items-center gap-3 rounded-2xl border border-rule bg-panel/60 p-3">
              <Swatch colour={idea.colour} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.95rem] text-ivory">{idea.name}</p>
                <p className="text-[0.75rem] leading-snug text-ivory-3">
                  {idea.helps.length ? `Better outfits for: ${idea.helps.join(", ")}` : "Adds more variety"}
                </p>
              </div>
              <SmallAction
                onClick={() => {
                  wardrobe.add([idea.name], who);
                  notify(`Added ${idea.name}`);
                }}
              >
                <Plus size={14} aria-hidden /> Got it
              </SmallAction>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[0.75rem] leading-snug text-ivory-3">Everyday basics only. Look for something similar in any clothing store in the game.</p>
    </section>
  );
}

function ClothesList({ items, onBuildAround }: { items: WardrobeItem[]; onBuildAround: (item: WardrobeItem) => void }) {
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
                  <Thumb item={item} />
                  <span className="min-w-0 flex-1 text-[0.95rem] text-ivory">
                    {item.name}
                    {item.favourite && <Star size={12} aria-label="favourite" className="ml-1.5 inline fill-gold text-gold" />}
                  </span>
                  <span className="shrink-0 text-[0.75rem] text-ivory-3">{item.vibes.map((v) => VIBES.find((x) => x.id === v)?.label).join(", ")}</span>
                  <ChevronDown size={16} aria-hidden className={cx("shrink-0 text-ivory-3 transition-transform", open === item.id && "rotate-180")} />
                </button>
                {open === item.id && (
                  <ItemEditor
                    item={item}
                    onDone={() => setOpen(null)}
                    onBuildAround={() => {
                      setOpen(null);
                      onBuildAround(item);
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ItemEditor({ item, onDone, onBuildAround }: { item: WardrobeItem; onDone: () => void; onBuildAround: () => void }) {
  const select = "min-h-11 w-full rounded-xl border border-rule-strong bg-ink/40 px-3 text-[0.95rem] text-ivory";
  const toggleVibe = (v: Vibe) => {
    const vibes = item.vibes.includes(v) ? item.vibes.filter((x) => x !== v) : [...item.vibes, v];
    wardrobe.update(item.id, { vibes: vibes.length ? vibes : ["casual"] });
  };
  return (
    <div className="space-y-3 border-t border-rule bg-ink/30 px-3.5 py-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={onBuildAround}>
          <Lock size={14} aria-hidden /> Build outfits around this
        </Button>
        <Button size="sm" variant="quiet" aria-pressed={Boolean(item.favourite)} onClick={() => wardrobe.toggleFavourite(item.id)}>
          <Star size={14} aria-hidden className={item.favourite ? "fill-gold text-gold" : undefined} /> {item.favourite ? "Favourite" : "Mark favourite"}
        </Button>
      </div>
      <ItemPhoto item={item} />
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
              className={cx("tap min-h-11 rounded-full px-3 text-[0.8125rem]", item.vibes.includes(v.id) ? "bg-sea/20 text-sea" : "bg-ivory/6 text-ivory-3")}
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
            void photoStore.remove(item.id);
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

function ItemPhoto({ item }: { item: WardrobeItem }) {
  const photos = usePhotos();
  const src = photos[item.id];
  return (
    <div className="flex items-center gap-3">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote image
        <img src={src} alt={`Your photo of ${item.name}`} className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-ivory/15" />
      )}
      <div className="flex flex-wrap gap-2">
        <PhotoButton id={item.id} label="Add photo" has={Boolean(src)} />
      </div>
    </div>
  );
}
