# Chapter 3, first half (story-301 to story-314): research notes (RESTRICTED, spoilers)

Companion to `ch3a.json`. Checked on 2026-11-30.

## How pages were read

- WebFetch could not resolve the guide hosts in this session. Every page below was fetched with `curl` on 2026-11-30, and the text was extracted with a local parser.
- **PowerPyx:** all 14 per-mission pages were fetched live. Their walkthrough text is identical to an earlier capture from 2026-11-21, which was diffed line by line.
- **GTABase:** all 14 per-mission pages were fetched live. Several were edited after 2026-11-21. The newer details are folded into the JSON and tagged "GTABASE UPDATE" in `restrictedNotes`.
- **Game8:** the live pages returned HTTP 202 with an empty body (a bot check). The Choices, Missables and Chapter 3 pages were read from the 2026-11-21 capture instead.
- **Dubious Provenance:** VGC, GamesRadar+ (two pages) and PC Gamer were fetched live because the choice consequences conflict.
- Web-search summaries were used only to spot conflicts. Nothing that rests on a summary alone is stated as fact in the player-facing fields.

## Pages read

| Publisher | Page | URL |
|---|---|---|
| PowerPyx | Welcome to Vice City | https://www.powerpyx.com/gta-6-welcome-to-vice-city-walkthrough/ |
| PowerPyx | Dealer's Choice (Go See Dre'Quan) | https://www.powerpyx.com/gta-6-dealers-choice-go-see-drequan-walkthrough/ |
| PowerPyx | Meet the Heders | https://www.powerpyx.com/gta-6-meet-the-heders-walkthrough/ |
| PowerPyx | Dubious Provenance (Visit the Antique Store) | https://www.powerpyx.com/gta-6-dubious-provenance-visit-the-antique-store-walkthrough/ |
| PowerPyx | Mami Knows Best (Catch Up With Mia) | https://www.powerpyx.com/gta-6-mami-knows-best-catch-up-with-mia-walkthrough/ |
| PowerPyx | South Leonida Real Estate (Meet Mia) | https://www.powerpyx.com/gta-6-south-leonida-real-estate-meet-mia-walkthrough/ |
| PowerPyx | Here, Kitty Kitty (Speak with Tyrone) | https://www.powerpyx.com/gta-6-here-kitty-kitty-speak-with-tyrone-walkthrough/ |
| PowerPyx | Send Money to Lorena | https://www.powerpyx.com/gta-6-send-money-to-lorena-walkthrough/ |
| PowerPyx | Car Service (Steal The Car for Raul) | https://www.powerpyx.com/gta-6-car-service-steal-the-car-for-raul-walkthrough/ |
| PowerPyx | Send More Money to Lorena | https://www.powerpyx.com/gta-6-send-more-money-to-lorena-walkthrough/ |
| PowerPyx | Top Billing (Watch the Real Dimez) | https://www.powerpyx.com/gta-6-top-billing-watch-the-real-dimez-walkthrough/ |
| PowerPyx | Boobie Time (Talk to Boobie) | https://www.powerpyx.com/gta-6-boobie-time-talk-to-boobie-walkthrough/ |
| PowerPyx | First Impressions (Meeting with Raul) | https://www.powerpyx.com/gta-6-first-impressions-meeting-with-raul-walkthrough/ |
| PowerPyx | Caught Slipping | https://www.powerpyx.com/gta-6-caught-slipping-walkthrough/ |
| GTABase | All 14 matching mission pages | https://www.gtabase.com/gta-6/missions/<slug> (slugs: welcome-to-vice-city, dealers-choice, meet-the-heders, dubious-provenance, mami-knows-best, south-leonida-real-estate, here-kitty-kitty, send-money-to-lorena, car-service, send-more-money-to-lorena, top-billing, boobie-time, first-impressions, caught-slipping) |
| Game8 | List of All Choices and Consequences (2026-11-21 capture) | https://game8.co/games/GTA-6/archives/638542 |
| Game8 | Missables and Points of No Return (2026-11-21 capture) | https://game8.co/games/GTA-6/archives/638531 |
| Game8 | Chapter 3 Walkthrough and All Missions (2026-11-21 capture) | https://game8.co/games/GTA-6/archives/639173 |
| VGC | GTA 6 Dubious Provenance walkthrough: Should you trust Halifax? | https://www.videogameschronicle.com/guide/gta-6-dubious-provenance-walkthrough-should-you-trust-halifax/ |
| GamesRadar+ | GTA 6 Benedict Halifax: Should you trust the art dealer? (upd. 2026-11-24) | https://www.gamesradar.com/games/grand-theft-auto/gta-6-give-statue-trust-benedict-halifax-or-not/ |
| GamesRadar+ | Should you kill Benedict Halifax in GTA 6? | https://www.gamesradar.com/games/grand-theft-auto/gta-6-shoot-spare-kill-benedict-halifax/ |
| PC Gamer | Should you give the statue to Benedict Halifax? (2026-11-19) | https://www.pcgamer.com/games/grand-theft-auto/gta-6-give-statue-to-benedict-halifax-or-not/ |

## Confidence

- **high:** story-301, 302, 303 and 311, where PowerPyx, GTABase and Game8 agree. story-304 is also high, because seven pages agree on the route; its trust-choice conflict is noted below.
- **medium:** all other missions (story-305 to 310 and 312 to 314), where only PowerPyx and GTABase cover them. GTABase mirrors PowerPyx, so the pair counts as about 1.5 sources.
- **No source gives a play time.** `estimatedMinutes` is null everywhere except the two phone-only payments, which are set to 1–2 minutes as a trivial estimate.

## Choices and missables

- **story-301 (missable, after the mission):** the laptop password puzzle in Boobie's Bayside apartment gives the free Del Rio Boulevard Garage and Vanessa's Growler, a Standout car. It is lost for good when you leave the apartment in Chapter 4's "Ocean Beach" (story-401). Source: Game8 Missables.
- **story-302 (cosmetic, lasting):**
  - The hook choice sets which lyric plays in the Real Dimez song "Cooties" from then on (Game8).
  - Asking to see Boobie early skips the recording session, and with it the choice (GTABase).
  - Cut or Pure affects this mission only (PowerPyx, GTABase).
- **story-304 (lasting choices, and missable content):**
  - Declining to give Halifax the statue loses the Crowex Octane "Bobby Ambrose" watch for good, because it is offered only once (GTABase, updated).
  - If you decline and never call Halifax back, the follow-up objective vanishes at the end of Chapter 3. Parts 2 and 3 are then lost, along with about $2,500 in loot and the '32 Hustler (PowerPyx, GTABase, VGC).
  - Shooting Halifax is a significant hit to your criminal profile, and criminal profiles feed into the ending. It also draws the police (GamesRadar+).
- **story-305 (world change):** the damage you do with the excavator to the M7 house is permanent (GTABase, updated). It is cosmetic.
- **story-303:** pushing Lucia to hurry up too often lowers your relationship level, as does the dinner order. These are small, soft effects.

## Conflicts

1. **Trusting Halifax (story-304):**
   - PowerPyx and VGC say you must trust him, or Part 3 won't become available.
   - GTABase (updated), GamesRadar+ (updated 2026-11-24) and Game8's Choices page say both answers lead to the same Part 3 chase. If you don't trust him, he takes you straight to the store, knocks Evelyn out and runs. GamesRadar+ calls this the faster route.
   - Game8's Chapter 3 overview also recommends "don't trust".
   - No source says trusting loses anything, so the player-facing text steers toward saying yes.
2. **Shoot or spare Halifax:**
   - Game8 and GTABase say his stash is available either way.
   - VGC says sparing him gets the "full reward". GamesRadar+ says sparing lets you loot "without consequence".
   - Unresolved, so the player-facing text does not tie the loot to the choice.
3. **Halifax's motel room:** GTABase says room 111 of the Sweet Bay Inn. GamesRadar+ says room 110.
4. **Dealer's Choice money:**
   - PowerPyx's header gives $1,500 for Pure, but its body says you gain no money either way.
   - Game8 Choices says Cut pays half. Game8's Chapter 3 page says Cut pays more.
   - GTABase now says that in a Cut shootout you still get paid if you grabbed the money.
   - The cash amount is left out of the player-facing fields.
5. **Send Money to Lorena:**
   - PowerPyx says Lucia only. Some web summaries say Jason.
   - GTABase now says the $5,000 can be sent all at once or in smaller payments. One web summary says you can't send less.
6. **Kamal or Kaamal (Top Billing):** GTABase switched to "Kamal". Some summaries say he confronts Lucia instead of being knocked out. PowerPyx and GTABase both say to melee him.
7. **Mission numbering and order:** GTABase renumbered some missions after 2026-11-21: South Leonida Real Estate is now #70, First Impressions #57 and Caught Slipping #58. Game8 lists extra "Tyrone" and "Kitty Litter Labs" main entries. Chapter 3 is largely open, so the order isn't fixed.
8. **Unverified (web summaries only), and left out of the player-facing fields:**
   - The default hook if the timer runs out.
   - A November 23 patch fixing Lorena's call.
   - Caught Slipping sometimes failing to trigger.
   - The Big House Storage locker number (A726, 7th floor).
   - A "Buck Yourself" button that moves money into Family Savings. Only "savings can't be withdrawn" is used, which repo research supports from GTABase's endings article.
