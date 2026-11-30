"use client";

import { useCallback, useState } from "react";
import { useGuide } from "@/components/guide/guide-provider";
import { guideClient } from "@/components/guide/guide-client";

const KEY = "lfg:revealed-titles:v1";

function load(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/**
 * Titles the player chose to reveal, one tap at a time. The server decides what
 * may be revealed (current chapter, or a visible "Spoiler" record). Only what the
 * player asked for is remembered on this device.
 */
export function useRevealedTitles() {
  const { snapshot } = useGuide();
  const [titles, setTitles] = useState<Record<string, string>>(load);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const reveal = useCallback(
    async (recordId: string) => {
      if (!snapshot) return;
      setPending(recordId);
      setFailed(null);
      try {
        const { name } = await guideClient.reveal(snapshot, recordId);
        if (!name) {
          setFailed(recordId);
          return;
        }
        setTitles((prev) => {
          const next = { ...prev, [recordId]: name };
          try {
            window.localStorage.setItem(KEY, JSON.stringify(next));
          } catch {
            // Private mode or blocked storage: keep it for this session only.
          }
          return next;
        });
      } catch {
        setFailed(recordId);
      } finally {
        setPending(null);
      }
    },
    [snapshot],
  );

  return { titles, reveal, pending, failed };
}

export type RevealedTitles = ReturnType<typeof useRevealedTitles>;
