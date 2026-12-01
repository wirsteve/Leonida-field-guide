# Viral and adventure "things to try", pass 3: Vice City and Chapter 3+ (researched 2026-12-01)

Companion to `VIRAL_VICE_CITY.json` (37 items). The scope is free-roam fun for a player in Chapter 3 who is based in Vice City. Everything in the "already covered" list from passes 1 and 2 is skipped (see `VIRAL_STUNTS.md` and `VIRAL_STUNTS_2.md`), and so are 100% checklist items and trophies.

## Method

- Pages were fetched with `curl`, and their text was extracted with a `python3 -I` script kept outside the download folder. Raw files are in `scratchpad/vvc_raw/` and the scripts in `scratchpad/vvc_scripts/`. All page text was treated as data.
- Every candidate was checked against the PowerPyx 100% checklist and its challenges list. These were excluded: the 80 Challenges (they count toward 70/80 for 100%), which rules out the Oceanarium parachute jump, the train landing, helipad flyovers, the skyscraper climb, drawbridge jumps and the Waning Sands run. Also excluded: Stunts (base jumps, knife flights, under-the-bridge), WAiNK scans (including No Flusher tags and Peewee's billboards), styles and magazines, and meditation spots.
- **Confidence:** **high** = two or more independent pages read directly. **medium** = one reputable page read directly, or two sources that conflict on a key fact. **low** = a single GTABase interactive-map entry. Those entries are user-suggested and then moderated, so show them as "spotted by players".
- **unlockAfter:** `chapter-1` is used only where a source says "Chapter: Any" or "as early as Chapter 1". Vice City items with no stated gate use `chapter-3-start`. A source in a pass-2 note says there are no hard region locks after Chapter 1, so some of these may be possible earlier. The one item gated by a side job uses that job's title (hurricanes).

## Sources read (fetched directly)

| Publisher | Page | Used for |
|---|---|---|
| Game8 | All Easter Eggs and Secrets (upd. Nov 30), plus the guides for Fake Tunnel, Marbelle Hotel, Tommy Vercetti egg, Manhunt, Giant Crab, Super Mario, Breaking Bad, Nudist Beach, Hurricane, Helicopter Locations, Jets, Military Base, Airports, Auto-Drive/Cinematic, Whistle, Weather, Provoke, Drunk, Casino, Vespucci Island, Standout Vehicles (tables are rendered by JS, so unusable) | tunnel, hotel, time warp, couch/manhunt, swamp lab, ruins, beach, hurricane, chopper, autopilot |
| GTABase | Interactive map lists: Easter Eggs (130), Random Events (493), Car Meet, Helipads, Vehicle Rental, Message in a Bottle, Ferry, Gang Compound. Articles: Satan random event, hurricanes, underglow/windows, home burglaries, best things outside the story. The Random Events guide page is still a pre-launch stub | many low items, corroboration |
| PowerPyx | 100% Checklist, All Challenges, 1010 Murals, Hyde Island Kidnapping, Mushroom, Dumpster Man, Autodrive, Ferry Terminals, Military Tank, Tips | exclusions, murals, couch, mushroom, lawyer, autopilot |
| Push Square | Vice City Easter Egg walkthrough, Satan walkthrough, Secret Controls | time warp, metalheads, convoy, windows |
| Game Rant | Robot Warehouse, 1010 murals giveaway, Scarface egg, Domestobot, Sahara Driver, Fountain of Youth, Exploding Whale, Four Horsemen, "Trolling players" (tunnel) | as named |
| Kotaku | Looney Tunes tunnel, PS2 Vice City egg, 18 coolest details, launch live blog, Bimyou restaurant pun, 3 AM haircut (with a Rockstar designer quote), giant balloon, spaghetti, pacifist | tunnel, time warp, lawyer, crab, cafe, makeover, chopper |
| TheGamer | Burned Man encounter, six-star escapes | witness for hire, time-warp bonus |
| Dexerto | VTuber escapes six stars via the portal | time-warp bonus |
| GamesRadar+ | Coolest Easter egg (Vice City portal), "brilliant little details" | time warp |
| PC Gamer | "GTA 6 is a cozy game" | witness for hire (corroboration) |

Search snippets only, not fetched: Red Bull Easter eggs list (piano), the Game Rant Tommy substation guide, and TheGamer's power station guide. GamePro's dumpster-lawyer article came back empty.

## Conflicts and caveats

1. **Vice City time-warp egg.** Game8 puts T.H. Power Station in South Vice-Dale County, while a Game Rant snippet says "east of Hamlet". Game8 names the reward bike the "Western Malibu Zombie Bobber"; the Game Rant snippet says "American Glory". TheGamer says the egg can only be done once. The six-star wipe comes from one VTuber video, reported by Dexerto and TheGamer.
2. **Hyde Island reward.** Game8 says $25,000; PowerPyx says $30,000 ($15k BuckMe plus $15k cash). GTABase also has a couch event in Capri (#162) that leads to a Saw-style trap rather than Hyde Island. It's unclear whether this is the same event with a different outcome.
3. **Giant crab lab.** Game8 gives the password CLEAVES, $10,000 in marked bills and $1,100 cash. A GTABase entry gives safe code 0072 and "$18,000 looted".
4. **Exploding whale location.** Game Rant says it's southwest of the Port Gellhorn raceway; GTABase files it under Capri. Only GTABase mentions a gun in the loot.
5. **Mushroom.** PowerPyx documents a maze in a container at Millport. GTABase lists a different "lick a mushroom" spot in Waning Sands, which may be a second encounter.
6. **Four Horses cabin payout.** Game Rant says $67,200, and a reader comment says $76,800. The globe-entry step comes only from GTABase.
7. **1010 murals are missable.** PowerPyx says the Snapmatic post disappears later in the story. Game Rant reports players couldn't trigger it after Chapter 4 began. This is the most time-sensitive item for a Chapter 3 player.
8. **Collectible overlap.** A few items drop 100%-adjacent collectibles: a luxury watch from the hotel safe and from Domestobot, and a collectible card in the robot warehouse. The activities themselves are not on the checklist.
9. **Satan gate.** Push Square says "any time after Chapter 2". GTABase gives about 1 AM, Push Square "after 8pm".
10. **Low-confidence items** come from single GTABase map entries: snitching car, sewer voice, elevator clown, freezer photoshoot, choke dare, ex-CEO, garage piano, car meet, pawn ceiling, vineyard storyteller and fog road. Web searches found no corroboration for any of them (as of Dec 1).

## Considered and rejected

| Candidate | Reason |
|---|---|
| Oceanarium orca-tank parachute jump, train landing, helipad flyovers, skyscraper climb, drawbridge jump | These are Challenges, which count toward 100% |
| Base jumps, knife flights, under-the-bridge | Stunt category (100%) |
| Military tank | Trophy ("Challenging Tank") |
| Sacrificial ritual / "Lucia possessed" factory | Trophy ("The Truth Is Out There", per Game8) |
| Capri Cops secret mission, Wanted Posters, No Paws Clause | Mission-like secret missions; the furry event is already covered |
| Ferry to Dalton Island | It's a $50 fast-travel prompt, not a scenic ride (PowerPyx) |
| Giant spy balloon in the Keys | You can't interact with it (Kotaku); the chopper part is folded into "Rooftop Chopper Grab" |
| Casino | Its interior is inaccessible (Game8) |
| Bunker that clears six stars | One tweet, reported by TheGamer; needs six stars, which needs a tank (a trophy) |
| Spaceship House | WAiNK curiosity (100%); the rooftop-chair sighting is only on GTABase |
| Pink leopard dog, painted cat, Halloween house car, living statue, Bayside gossip, drag-queen sobriety test, cops tasering each other | Single GTABase entries with little detail, or scripted scenes with no reliable trigger |
| Breaking Bad rooftop pizza, Grey Matter trucks | Static sightseeing with little payoff |
| Polar bear / bear truck protests | Rejected in pass 2 (scripted satire, unreliable trigger) |
| Tony the Bird cameo | Kotaku mention only, with no location |
| Purple drank in the storage units | GTABase only says it "triggers a scene", which is too vague |
