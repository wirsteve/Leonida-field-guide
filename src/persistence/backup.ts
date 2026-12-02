import { backupFileSchema } from "@/contracts/schemas";
import type { BackupFile } from "@/contracts";

/**
 * Validates a backup (a JSON string or object): schema plus unique note and
 * timeline ids. Pure, so the sync server runs the same check the app does.
 */
export function parseBackup(file: unknown): BackupFile | null {
  if (typeof file === "string") {
    try {
      file = JSON.parse(file) as unknown;
    } catch {
      return null;
    }
  }
  const parsed = backupFileSchema.safeParse(file);
  if (!parsed.success) return null;
  const { notes, timeline } = parsed.data.state;
  if (new Set(notes.map(note => note.id)).size !== notes.length ||
    new Set(timeline.map(event => event.id)).size !== timeline.length) return null;
  return parsed.data;
}
