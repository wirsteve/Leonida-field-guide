"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { useGuide } from "@/components/guide/guide-provider";
import { guideClient } from "@/components/guide/guide-client";

const KEY = "lfg:revealed-titles:v1";
const CONTACT_KEY = "lfg:revealed-contacts:v1";

interface Revealed {
  titles: Record<string, string>;
  contacts: Record<string, string>;
}

function read(key: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function write(key: string, value: Record<string, string>) {
  try {
    if (Object.keys(value).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or blocked storage: keep it for this session only.
  }
}

/**
 * One shared store for titles the player chose to reveal, so revealing or hiding
 * in one place (a list row, a mission sheet) updates everywhere at once.
 * Only what the player asked for is remembered, and only on this device.
 */
const EMPTY: Revealed = { titles: {}, contacts: {} };
let current: Revealed | null = null;
const listeners = new Set<() => void>();

function snapshot(): Revealed {
  if (typeof window === "undefined") return EMPTY;
  current ??= { titles: read(KEY), contacts: read(CONTACT_KEY) };
  return current;
}

function set(next: Revealed) {
  current = next;
  write(KEY, next.titles);
  write(CONTACT_KEY, next.contacts);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRevealedTitles() {
  const { snapshot: progress } = useGuide();
  const { titles, contacts } = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const reveal = useCallback(
    async (recordId: string) => {
      if (!progress) return;
      setPending(recordId);
      setFailed(null);
      try {
        const { name, contact } = await guideClient.reveal(progress, recordId);
        if (!name) {
          setFailed(recordId);
          return;
        }
        const now = snapshot();
        set({
          titles: { ...now.titles, [recordId]: name },
          contacts: contact ? { ...now.contacts, [recordId]: contact } : now.contacts,
        });
      } catch {
        setFailed(recordId);
      } finally {
        setPending(null);
      }
    },
    [progress],
  );

  /** Hide one revealed title again. */
  const hide = useCallback((recordId: string) => {
    const now = snapshot();
    const nextTitles = { ...now.titles };
    const nextContacts = { ...now.contacts };
    delete nextTitles[recordId];
    delete nextContacts[recordId];
    set({ titles: nextTitles, contacts: nextContacts });
  }, []);

  /** Hide every revealed title again. */
  const hideAll = useCallback(() => set({ titles: {}, contacts: {} }), []);

  return { titles, contacts, reveal, hide, hideAll, pending, failed };
}

export type RevealedTitles = ReturnType<typeof useRevealedTitles>;
