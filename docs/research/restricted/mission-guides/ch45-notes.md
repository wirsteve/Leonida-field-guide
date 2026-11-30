# Chapter 4 (second half) and Chapter 5: research notes (RESTRICTED, spoilers)

Covers story-415 to story-428 and story-501 to story-508 (22 missions). Data file: `ch45.json`.

## How the research was done

- WebFetch could not resolve the guide hosts in this session. The first draft was written from web-search
  result summaries only and was then fully re-verified. I fetched the real pages with `curl` through the
  session proxy and extracted the text locally.
- **Read in full (PowerPyx):** the all-missions index, one walkthrough page for each of the 22 missions,
  the All Endings Guide, Bad Driver! (Find Felipe), This is a Free Call From... (Pick up Shayna) and
  Pay Abe's Fee (Chapter 5).
  - URL pattern: `https://www.powerpyx.com/gta-6-<slug>-walkthrough/`. The exact slugs are in each
    entry's `sources`.
- **Read in full (GTABase):** `https://www.gtabase.com/gta-6/missions/<slug>` for all 22 missions. These
  pages now carry full walkthroughs; the "coming soon" placeholders seen in search results are out of date.
- **Not readable:** Game8 returned an empty HTTP 202 (a bot check) for all 10 URLs tried. I did not try
  pushsquare.com or pcgamer.com.
- **Third-party sources** in `sources` (TheClick, MetaForge, Output Lag, VICE, Rare Thief, Kotaku and
  others) were seen only as search-result summaries. Their entries are labelled that way. They agreed with
  PowerPyx and GTABase on core steps, and that agreement is why most entries are rated `high`, on top of
  the brief's "about 1.5 sources" for PowerPyx plus GTABase.
- `estimatedMinutes` is `null` everywhere: no source gives durations. The one exception is GTABase's
  "about 25 minutes before the final choice" for The End of the Road. That figure is used in a tip but is
  not turned into a range.

## Corrections made after reading the real pages

The search-only draft had these errors or unverified claims:

| Mission | Draft claim (search only) | Verified |
|---|---|---|
| story-506 Honest Abe | Move money to Family Savings; checking balance is lost | Not in PowerPyx or GTABase: the mission is a single cutscene. Dropped from player-facing fields. |
| story-428 Starting From Zero | Shoot-or-spare Mattia choice, "unconfirmed" | The prompt exists, but the gun is unloaded (a loyalty test) and the choice has no effect. |
| story-422 Delivery Method | First hack fails (IGN) vs. works | PowerPyx: the reception hack completes, but the objective then needs a database-access computer upstairs. Same route either way. |
| story-420 Power Play | Optional Felipe mission is missable (single source) | Confirmed by PowerPyx's Bad Driver! page: permanently unavailable after Power Play. |
| story-426 VCIA Takedown | LMG-6 pickup timing disputed | PowerPyx: pick it up during "Defend Andrea"; it is a reward only if picked up then. |
| story-426 VCIA Takedown | No timer mentioned | Jason's rooftop section has a 5-minute timer (PowerPyx and GTABase). |
| story-427 Sunset | Marina location disputed | Ocean Beach Marina, south Vice Beach (both sources agree). |
| story-508 The End of the Road | Bridge choice only | Two decision points. The other is "Shoot" vs. "Take Deal" at the end of Protective Custody (507). |

## Conflicts that remain

- **Mission numbering.**
  - PowerPyx counts optional missions in its numbering: Cash Injections is the 89th mission, The End of
    the Road the 117th.
  - GTABase counts story missions only: #85 to #109.
  - Search results showed many other numbers. Ignore all of them; use the ids.
- **Chapter 5 extra steps.** PowerPyx and GTABase list two story steps that are not in `MISSIONS.txt`.
  Consider adding them to the mission list:
  - Unfinished Business, where the Postpone prompt appears.
  - Pay Abe's Fee (Chapter 5): $150,000 via BuckMe to Lucretia Law Group.
- **Chapter 4 extra steps.** PowerPyx lists four more Chapter 4 story steps that are not in
  `MISSIONS.txt`: Nate Will Be in Touch, Rafa's Kidnapping, Heist Plans in Place, and Tie Up Loose Ends /
  Call Valentina Back.
- **Order of Doggie Bag and VC Baby.** The player can do them in either order. `MISSIONS.txt` and PowerPyx
  put Doggie Bag first, and GTABase numbers them in that order too. Dexerto (search only) listed VC Baby
  first.
- **Ending count.**
  - PowerPyx's endings guide says "13+".
  - GTABase describes 8 numbered endings.
  - Search results claimed 8, 9 or 20.
  - PowerPyx's own End of the Road walkthrough describes only two outcomes (simplified).
- **Hitman identity in Taking Liberties (502).** PowerPyx's walkthrough doesn't name him. PowerPyx's
  character index lists Niko Bellic, and a search-summary source names him as the hitman. Treat it as
  likely but not confirmed from a page I read.
- **Headliners reward.** Both sources say "up to around $50,000", depending on the VIP choices. One search
  result (GTA Scoop) said there was no cash reward.

## Lasting choices (details)

- **story-504 VC Baby.** The choice is to help Mattia or refuse.
  - Refuse: the mission ends at once, and Mattia jumps off the balcony and breaks his leg.
  - Help: you play the rest of the mission, including a timed drive to the hospital.
  - The choice changes a scene in the credits and nothing else. It comes early in the mission, not near
    the end, but the standard warning sentence is used anyway.
- **story-507 Protective Custody.**
  - At the start, a couple at the worst relationship level breaks up.
  - At the end you can shoot Méndez straight away, or wait about a minute for the "Take Deal" prompt.
  - Shoot leads to the bridge path. If the couple has broken up, it leads to the tower endings (Defend
    Jason / Stay Down) instead.
  - Take Deal while still together: Méndez double-crosses them, and the swamp execution ending follows.
  - Take Deal after a break-up, with Professional profiles and at least $500,000 saved: "Jason Escapes
    with Rocco".
- **story-508 The End of the Road.** The bridge choice is "Swim for It" or "No Surrender".
  - The outcome of Swim for It depends on Criminal Profile, relationship and the $2,000,000 Family
    Savings target.
  - Best ending: Professional profile, "Hot Together" relationship and $2M saved. Jason is released two
    years later.
  - GTABase tip: if Jason's first line at the roadblock is "Don't draw your weapon", the save qualifies
    for a good ending.
- After the credits, the game returns you to before Protective Custody, so you can replay the finale for
  other endings and top up savings in free roam.

## Choices with no lasting effect (player-facing fields say so)

- **Adventures in Babysitting (417):** the drug offer. He doses Jason whatever you answer.
- **Child's Play (419):** shoot or spare Gustavo. He dies either way.
- **Headliners (425):** dance or watch, stay or leave. The VIP picks only change the cash.
- **Starting From Zero (428):** the unloaded gun.

## Missables

- **story-420 Power Play.** The optional "Bad Driver! (Find Felipe)" becomes permanently unavailable once
  Power Play starts.
  - Killing Felipe pays $20,000; sparing him unlocks "Collect Felipe's Gift", a vehicle.
  - In the same stretch, "This is a Free Call From... (Pick up Shayna)" (Lucia only) is time-sensitive
    during Chapter 4. The exact cutoff isn't stated.
  - Neither mission counts toward trophies or 100%.
- **story-426 VCIA Takedown.** Francisco's LMG-6 weapon variant is obtained only if you pick it up during
  the final defense.
- **story-427 Sunset.** This is the Chapter 4 point of no return, so chapter-only content closes.
  - Unverified: a Washington Beach Ultimate Edition boat may be Chapter 4-only (thegameswiki, via search,
    reports it both ways).
- **Chapter 5.** Nothing is reported missable. Strangers & Freaks, collectibles and robberies all remain
  after the story.

## Notes for the guide

- Child's Play shows a timer on the map, but it isn't a real deadline (PowerPyx and GTABase). This is
  covered in its prep.
- Operation Savage Glory returns all weapons, equipment and outfits taken at the start of Chapter 5. It
  also gives a penthouse and $50,000.
- Starting From Zero opens with the couple's bank accounts frozen. That is why the Sunset prep says to
  carry cash: it pays for a clothing-store disguise. The reason is kept out of player-facing text.
