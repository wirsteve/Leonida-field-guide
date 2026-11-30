# Mission guide research brief (RESTRICTED)

You are researching GTA VI (released 2026-11-19) story missions for a **spoiler-free** strategy guide.
The owner is playing through the story and must never be spoiled. Research freely, but anything you
put in the player-facing fields must follow the writing rules below exactly.

## Sources
Read real walkthrough pages, not just snippets. Prefer powerpyx.com, game8.co, gtabase.com,
pushsquare.com and pcgamer.com. PowerPyx's index of every mission is
https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/. Per-mission pages usually follow the
pattern https://www.powerpyx.com/gta-6-<slug>-walkthrough/. GTABase copies PowerPyx closely, so
GTABase + PowerPyx counts as about 1.5 sources. Some hosts are blocked by the network policy; skip
those. Never invent facts. If something is unknown, leave it out.

## Output
Write ONE JSON file (path given in your task): an array with one object per mission, in this shape:

```json
{
  "id": "story-301",
  "title": "Canonical mission title (restricted, never shown before completion)",
  "confidence": "high | medium | low",
  "sources": [{ "url": "https://...", "publisher": "PowerPyx", "title": "Page title", "supports": "what this page supports" }],
  "estimatedMinutes": { "min": 10, "max": 20 },
  "saveBefore": false,
  "prep": ["0–4 bullets: what to do or bring BEFORE starting"],
  "tips": ["1–4 bullets: how to approach it, spoiler-free"],
  "hints": ["tier 1: vague nudge", "tier 2: more specific", "tier 3: exactly what to do at the hardest part"],
  "missable": "null, or a spoiler-free sentence about something that can be lost permanently in or after this mission",
  "restrictedNotes": "Free text, spoilers allowed: what actually happens, rewards, choices, conflicts between sources"
}
```

Also write a short companion markdown file (path given in your task) listing the pages you read
and any conflicts. It may contain spoilers.

## Writing rules for player-facing fields (prep, tips, hints, missable)
The player reads these just BEFORE playing the mission, or when stuck in it. They must not spoil it.

1. **No proper nouns** except: Jason, Lucia, Vice City, Leonida, and game systems/brands the player
   already uses (BuckMe, WAiNK, Pay 'n' Spray, Ammu-Nation, the phone, the map). Use neutral roles
   instead: "your contact", "the target", "the crew", "your partner", "the buyer", "the building",
   "the boat", "the club".
2. **No plot.** Don't mention who betrays, dies, gets arrested, reveals or is revealed. No twists, no
   outcomes, no "after this, X happens". Describe objectives and mechanics only.
3. **No rewards that reveal future content** (new contacts, new areas, new characters). Plain cash
   amounts are fine.
4. **Choices:** if a mission has a choice with lasting effects, say only "There's a choice near the
   end that matters. Save before you start." Put the details in restrictedNotes.
5. **Prep must be actionable:** save advice, cash needed, weapons/armor/ammo, a vehicle to bring,
   time of day, "do X side job first because it closes".
6. **Tips** describe how to approach the mission: "a long chase on foot, so keep your stamina up",
   "stealth is optional; going loud works but is harder", "a timed section, so don't stop to loot".
7. **Hints** escalate. Tier 1 is a gentle nudge, tier 2 points at the solution, tier 3 says exactly
   what to do at the hardest or most-failed part. Each hint is one or two sentences. Omit hints for
   trivial missions (cutscene or drive only): use an empty array.
8. Plain, friendly language. No em dashes. Write "Vice City", not "VC".

## Self-check before finishing
- Grep your player-facing fields for capitalised words. Every one must be on the allowed list in rule
  1, a game system, or the first word of a sentence.
- Make sure no hint names another mission or reveals a character.
- Validate that the JSON parses.
