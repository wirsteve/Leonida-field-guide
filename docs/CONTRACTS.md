# Shared Contracts — v1

Source of truth: `src/contracts/` (TypeScript types and zod schemas). This page explains intent. If the two disagree, the code wins, and the disagreement is a bug to fix in a contract PR.

`CONTRACT_VERSION = 1`, `PLAYER_STATE_SCHEMA_VERSION = 1`.

## Modules

| File | Contents | Producer → Consumer |
|---|---|---|
| `evidence.ts` | `SourceEvidence`, `Confidence`, `VerificationStatus`, `PublicSourceSummary` | Content (Claude) → engine/gateway (Codex) |
| `guide-record.ts` | `GuideRecord`, `Requirement`, `PublicContent`, `RestrictedResearch`, `StageEditorial`, `GuideDataset` | Content (Claude) → gateway/engine (Codex). **Server-only.** |
| `player-state.ts` | `PlayerState`, `ProgressUpdate`, `TimelineEvent`, `ProgressSnapshot`, `BackupFile`, `ProgressStore` | Persistence (Codex) ↔ UI (Claude) |
| `public-guide.ts` | `PublicGuideRecord`, `Recommendation`, `AdvancementReadiness`, `MoneyAdvice`, `StrategyPlan`, `GuideEvaluation`, `MissionCheckResult` | Gateway (Codex) → UI (Claude) |
| `api.ts` | Endpoint paths and request/response types | Route handlers (Codex) ↔ UI client (Claude) |
| `schemas.ts` | zod schemas for snapshots, updates, player state, backups, records, dataset | Used at every trust boundary |

## Key semantics

### Requirements (server-only)
`Requirement` is a small boolean language over player progress: `completed`, `discovered`, `all`, `any`, `not`, `always`, `never`. A record has:
- `visibleWhen`: may the player know this exists?
- `availableWhen` (defaults to `visibleWhen`): can they do it now?
- `expiresWhen`: once true, it's gone for good (missable).

### Status mapping (visible records)
| Condition | `PublicRecordStatus` |
|---|---|
| marked `complete` | `completed` |
| marked `unsure` | `unsure` |
| `expiresWhen` true and not complete | `closed` (reason never given) |
| otherwise | `available` |

A `closed` record must still pass `visibleWhen`. If `availableWhen` is false while `visibleWhen` is true, the record is not projected at all. That avoids "locked" teasers.

### Last chance
`lastChance = true` only when all of these hold:
1. The record is available and not complete.
2. It has an `expiresWhen` that becomes true if some currently visible story mission is completed (the gateway can test this hypothetically).
3. The record's evidence for the expiry is at least `medium` confidence.

The player sees `lastChanceCopy` (or a generic "Last chance: finish this before continuing."). Never the restricted explanation.

### Readiness
| Status | When |
|---|---|
| `last-chance` | any available record is in a verified last-chance window |
| `complete-these-first` | verified `before-advancing` records remain |
| `safe-to-advance` | nothing blocking AND the current stage's `editorial.verification === "verified"` |
| `not-fully-verified` | nothing *known* to block, but coverage is `partial`, `conflicted` or `unverified` |

### Check Before Starting (`/api/guide/check`)
Input is a record id from suggestions, or free text. Output verdicts:
`go-ahead` (verified, nothing outstanding) · `do-these-first` · `last-chance` · `save-first` (nothing outstanding, but the mission has `saveBeforeStarting`) · `unverified` (no match, or coverage not verified).

`matched: null` with verdict `unverified` is the only response for unknown **and** ineligible text, and it is byte-for-byte identical apart from echoing nothing of the query.

### Mission guides
- `PublicContent.prep`, `.approach` and `.hints` (all optional) carry a mission's spoiler-free guide: what to prepare, how to approach it, and escalating hints.
- They're authored to be safe to read before starting, so the projection includes them even while a story mission's name is withheld. `tips` and `summary` stay withheld, as before.
- Authoring rule, enforced by the content validator: no proper nouns beyond Jason, Lucia, Vice City, Leonida and game systems; no plot; no rewards that reveal later content.
- `PublicGuideRecord.prep/approach/hints` are optional, so cached evaluations from older builds still parse. Additive change: `CONTRACT_VERSION` stays 1.

### Story roster and title reveal
- `GuideEvaluation.roster` lists **every** story mission in the game in story order, each with its chapter and a status: completed, available or upcoming. Upcoming entries carry neutral labels only. The owner asked to see every mission, so the roster deliberately reveals how many chapters and missions there are. It never reveals titles.
- `POST /api/guide/reveal { snapshot, recordId }` returns one withheld title on an explicit tap. It answers for any story mission, or for a visible record shown as "Spoiler". Anything else returns `{ name: null }`, the same as an unknown id.
- Marking a story mission complete implies its story prerequisites (see `withImpliedProgress`).
- `RosterEntry.requires` lists the story missions an entry depends on, transitively. These are opaque roster ids that are already listed. The tracker's catch-up ticks exactly these, then offers to tick the other earlier missions too.
- `ProgressUpdate` gained `set-family-savings` (client-only; `PlayerState.cash.familySavings` is optional and never sent to the server). A build older than this one can't read a timeline that contains it. The service worker replaces old builds on next launch.
- `playAs` (Jason, Lucia or Both) is always safe, because the neutral label already says it. `contact` (who the job is for) follows the title: it's projected only when the name isn't withheld, and the reveal endpoint returns it with the title.

### Player marks
`complete | incomplete | unsure`, or absent. `unsure` is never treated as complete. Onboarding never infers optional completions; it may imply **story** predecessors of an identified story mission (`/api/guide/identify` → `impliedComplete`), and the UI asks the player to confirm before writing them.

### Persistence
- One store (`ProgressStore`), IndexedDB-backed, versioned schema with migrations.
- `apply(update, label)` appends a `TimelineEvent` holding its `inverse`; `undo()` applies the inverse and flags the event `undone`.
- `previewImport` validates without writing; `importBackup(file, "replace" | "merge")`.
- Updates to the guide content never mutate `PlayerState`. Snapshot ids unknown to the dataset are ignored server-side, not deleted client-side.

## Changing a contract
1. Open a PR that touches only `src/contracts/`, `docs/CONTRACTS.md` and the conformance tests.
2. Bump `CONTRACT_VERSION` for breaking changes. Additive optional fields don't need a bump.
3. The other agent reviews before merge. Implementation PRs then follow separately.

## Wardrobe (optional backup field)

`BackupFile.wardrobe?: Wardrobe` (`src/contracts/wardrobe.ts`, schema `wardrobeSchema`) carries the clothes the player typed in on the Wardrobe page, plus their saved looks. It's additive and optional: older backups import as before, and older builds drop the field. The wardrobe lives in localStorage (`lfg:wardrobe:v1`), outside the progress store. The Journal adds it on export and restores it on import (replace or merge by id). It holds only what the player typed: no guide content and nothing that could spoil.

Additive fields since then: `WardrobeItem.favourite?` (favourites get picked more often), `WardrobeItem.wornAt?` (set by "Wore it", so the next ideas rest those pieces), and three theme occasions for saved looks: `mono`, `tourist` and `clash`.

`WardrobeItem.image?` is an https URL of an authentic in-game image of the item. It is set only from an approved source (currently NiaDB, by permission) when the item is added from the Shop catalogue. The Wardrobe credits the source wherever these images appear.
