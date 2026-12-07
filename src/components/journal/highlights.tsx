"use client";

import { useRef } from "react";
import { Camera, PartyPopper, Share2 } from "lucide-react";
import type { PublicGuideRecord } from "@/contracts";
import { useGuide } from "@/components/guide/guide-provider";
import { useActions } from "@/components/shell/actions-provider";
import { Button, SectionLabel } from "@/components/ui/primitives";
import { photos, usePhotos } from "@/components/wardrobe/photos";

/**
 * Viral moments: when the player pulls off a fun item, they can keep their
 * own screenshot of it (on this device only) and share it. Journal shows
 * them as a highlight reel.
 */
export const momentKey = (recordId: string) => `moment:${recordId}`;
export const isFunItem = (r: Pick<PublicGuideRecord, "tags">) => r.tags.includes("try-this");

async function shareMoment(name: string, photo: string | undefined, notify: (m: string) => void) {
  const text = `Pulled it off in GTA VI: ${name}`;
  try {
    if (photo && typeof navigator.canShare === "function") {
      const blob = await (await fetch(photo)).blob();
      const file = new File([blob], "moment.jpg", { type: blob.type || "image/jpeg" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ text, files: [file] });
        return;
      }
    }
    if (typeof navigator.share === "function") {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    notify("Copied");
  } catch (e) {
    if ((e as { name?: string }).name !== "AbortError") notify("Couldn't share that");
  }
}

/** The player's screenshot of a moment, with add/change and share. */
export function MomentPhoto({ record }: { record: PublicGuideRecord }) {
  const all = usePhotos();
  const { notify } = useActions();
  const input = useRef<HTMLInputElement>(null);
  const key = momentKey(record.id);
  const src = all[key];
  return (
    <div className="mt-4 rounded-2xl border border-rule bg-panel/60 p-3.5">
      <p className="eyebrow flex items-center gap-1.5 text-coral">
        <PartyPopper size={14} aria-hidden /> Your moment
      </p>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- the player's own local photo
        <img src={src} alt={`Your screenshot of ${record.name}`} className="mt-2 aspect-video w-full rounded-xl object-cover" />
      ) : (
        <p className="mt-1.5 text-[0.875rem] leading-snug text-ivory-3">Got a screenshot? Keep it here and share it.</p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Button size="sm" variant="quiet" onClick={() => input.current?.click()}>
          <Camera size={14} aria-hidden /> {src ? "Change screenshot" : "Add screenshot"}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => void shareMoment(record.name, src, notify)}>
          <Share2 size={14} aria-hidden /> Share
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Add a screenshot of ${record.name}`}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) notify((await photos.set(key, file)) ? "Screenshot saved" : "Couldn't use that picture");
        }}
      />
    </div>
  );
}

/** Journal: every fun thing pulled off, newest first, with the player's screenshots. */
export function HighlightReel({ onOpen }: { onOpen: (recordId: string) => void }) {
  const { evaluation, state } = useGuide();
  const all = usePhotos();
  const done = (evaluation?.records ?? []).filter((r) => isFunItem(r) && r.status === "completed");
  if (!done.length) return null;
  const at = (id: string) => state?.marks[id]?.at ?? "";
  const ordered = [...done].sort((a, b) => at(b.id).localeCompare(at(a.id)));
  return (
    <section className="mt-8" aria-label="Highlight reel">
      <SectionLabel aside={<span className="text-[0.75rem] text-ivory-3">{done.length} pulled off</span>}>Highlight reel</SectionLabel>
      <ul className="grid grid-cols-2 gap-2">
        {ordered.slice(0, 12).map((r) => {
          const src = all[momentKey(r.id)];
          return (
            <li key={r.id}>
              <button type="button" onClick={() => onOpen(r.id)} className="tap block w-full overflow-hidden rounded-2xl border border-rule bg-panel/60 text-left">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the player's own local photo
                  <img src={src} alt="" className="aspect-video w-full object-cover" />
                ) : (
                  <span className="flex aspect-video w-full items-center justify-center bg-coral/10 text-coral">
                    <PartyPopper size={22} aria-hidden />
                  </span>
                )}
                <span className="block p-2.5 text-[0.875rem] leading-snug text-ivory">{r.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
