"use client";

import { useSyncExternalStore } from "react";
import { openDB, type IDBPDatabase } from "idb";

/**
 * The player's own photos of their clothes and outfits (PS5/Xbox screenshots
 * or a phone photo of the TV), keyed by item or look id. Shrunk to a small
 * JPEG and kept in this device's IndexedDB: nothing is uploaded anywhere.
 */
const DB = "leonida-field-guide-photos";
const STORE = "photos";
const MAX_SIDE = 720;

let db: Promise<IDBPDatabase> | null = null;
const database = () => (db ??= openDB(DB, 1, { upgrade: (d) => void d.createObjectStore(STORE) }));

let cache: Record<string, string> = {};
let loaded = false;
const EMPTY: Record<string, string> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function loadAll() {
  if (loaded || typeof indexedDB === "undefined") return;
  loaded = true;
  try {
    const d = await database();
    const keys = (await d.getAllKeys(STORE)) as string[];
    const values = (await d.getAll(STORE)) as string[];
    cache = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
    emit();
  } catch {
    // Private mode or storage blocked: photos just aren't available.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadAll();
  return () => listeners.delete(listener);
}

/** All photos by id (empty until loaded). */
export function usePhotos(): Record<string, string> {
  return useSyncExternalStore(subscribe, () => cache, () => EMPTY);
}

/** Shrink an image file to a JPEG data URL no bigger than MAX_SIDE on its long side. */
async function shrink(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export const photos = {
  async set(id: string, file: Blob): Promise<boolean> {
    try {
      const url = await shrink(file);
      await (await database()).put(STORE, url, id);
      cache = { ...cache, [id]: url };
      emit();
      return true;
    } catch {
      return false;
    }
  },
  async remove(id: string) {
    try {
      await (await database()).delete(STORE, id);
    } catch {
      // Nothing stored.
    }
    const next = { ...cache };
    delete next[id];
    cache = next;
    emit();
  },
  /** Drop photos whose item or look no longer exists. */
  async prune(keep: Set<string>) {
    const stale = Object.keys(cache).filter((id) => !keep.has(id));
    for (const id of stale) await photos.remove(id);
  },
};
