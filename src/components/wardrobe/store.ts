"use client";

import { useSyncExternalStore } from "react";
import { wardrobeSchema } from "@/contracts/schemas";
import { EMPTY_WARDROBE, guessItem, mergeWardrobes, type OccasionId, type Wardrobe, type WardrobeItem, type Who } from "./outfits";

const KEY = "lfg:wardrobe:v1";

/**
 * The player's wardrobe, on this device (localStorage), shared by every
 * component through one external store. Backups carry it (Journal → Backup).
 */
let current: Wardrobe | null = null;
const listeners = new Set<() => void>();

function load(): Wardrobe {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? wardrobeSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : EMPTY_WARDROBE;
  } catch {
    return EMPTY_WARDROBE;
  }
}

export function wardrobeSnapshot(): Wardrobe {
  if (typeof window === "undefined") return EMPTY_WARDROBE;
  current ??= load();
  return current;
}

function set(next: Wardrobe) {
  // Saved looks only keep pieces that still exist; a look with no pieces goes.
  const ids = new Set(next.items.map((i) => i.id));
  const looks = next.looks
    .map((l) => ({ ...l, itemIds: l.itemIds.filter((id) => ids.has(id)) }))
    .filter((l) => l.itemIds.length > 0);
  current = { items: next.items, looks };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage blocked: keep it for this session.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const wardrobe = {
  add(names: string[], who: Who): WardrobeItem[] {
    const added = names.map((raw) => {
      const name = raw.trim().slice(0, 80);
      return { id: newId("w"), who, name, ...guessItem(name) };
    });
    const now = wardrobeSnapshot();
    set({ ...now, items: [...now.items, ...added] });
    return added;
  },
  update(id: string, patch: Partial<Omit<WardrobeItem, "id">>) {
    const now = wardrobeSnapshot();
    set({ ...now, items: now.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  },
  remove(id: string) {
    const now = wardrobeSnapshot();
    set({ ...now, items: now.items.filter((i) => i.id !== id) });
  },
  saveLook(who: Who, itemIds: string[], occasion: OccasionId) {
    const now = wardrobeSnapshot();
    const key = [...itemIds].sort().join();
    if (now.looks.some((l) => [...l.itemIds].sort().join() === key)) return;
    set({ ...now, looks: [{ id: newId("l"), who, itemIds, occasion }, ...now.looks] });
  },
  removeLook(id: string) {
    const now = wardrobeSnapshot();
    set({ ...now, looks: now.looks.filter((l) => l.id !== id) });
  },
  /** From a backup: replace this device's wardrobe, or merge the two. */
  restore(incoming: Wardrobe, mode: "replace" | "merge") {
    set(mode === "replace" ? incoming : mergeWardrobes(wardrobeSnapshot(), incoming));
  },
};

export function useWardrobe(): Wardrobe {
  return useSyncExternalStore(subscribe, wardrobeSnapshot, () => EMPTY_WARDROBE);
}
