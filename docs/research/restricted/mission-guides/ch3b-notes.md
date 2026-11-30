# ch3b notes: story-315 to story-327 (RESTRICTED, contains spoilers)

Checked 2026-11-30. 13 missions are covered in `ch3b.json`.

## How pages were read

- **Today (2026-11-30):** I fetched every page below with `curl` and extracted the text locally. The raw HTML is in the session scratchpad (`ch3b-raw/`) and the text in `ch3b-txt/`.
- **Earlier copies:** I also compared each page with the copy fetched on 2026-11-21 in `scratchpad/research/full/`.
- **WebFetch failed:** the WebFetch tool could not resolve powerpyx.com or game8.co, so I used curl instead.
- **TheClick:** I saw TheClick only as search-result summaries and did not use it as a source.

| Page | URL | State on 2026-11-30 |
|---|---|---|
| PPX Crosstown Traffic (Meet Raul) | https://www.powerpyx.com/gta-6-crosstown-traffic-meet-raul-walkthrough/ | unchanged since Nov 18 |
| PPX Credit Check (Meet Raul's Crew) | https://www.powerpyx.com/gta-6-credit-check-meet-rauls-crew-walkthrough/ | unchanged |
| PPX Clonin' Keys, Makin' Gs (Steal the Zorrusso for Randy) | https://www.powerpyx.com/gta-6-clonin-keys-makin-gs-steal-the-zorrusso-for-randy-walkthrough/ | unchanged |
| PPX Ride Or Die (Meet Dre'Quan) | https://www.powerpyx.com/gta-6-ride-or-die-meet-drequan-walkthrough/ | unchanged |
| PPX Sinfrontera National Bank (Scope Out the Bank) | https://www.powerpyx.com/gta-6-sinfrontera-national-bank-scope-out-the-bank-walkthrough/ | unchanged |
| PPX Security Expert | https://www.powerpyx.com/gta-6-security-expert-walkthrough/ | unchanged |
| PPX Company Property | https://www.powerpyx.com/gta-6-company-property-walkthrough/ | modified Nov 20; content same as the Nov 21 copy |
| PPX The Missing Link (Meet Andrea) | https://www.powerpyx.com/gta-6-the-missing-link-meet-andrea-walkthrough/ | unchanged |
| PPX Safe Word (Steal the Practice Safe) | https://www.powerpyx.com/gta-6-safe-word-steal-the-practice-safe-walkthrough/ | unchanged |
| PPX Cooties (Shoot the Music Video) | https://www.powerpyx.com/gta-6-cooties-shoot-the-music-video-walkthrough/ | unchanged |
| PPX Hidden Charges | https://www.powerpyx.com/gta-6-hidden-charges-walkthrough/ | modified Nov 22; only the objective headings were renamed |
| PPX Bricked Up (Return to the Apartment) | https://www.powerpyx.com/gta-6-bricked-up-return-to-the-apartment-walkthrough/ | unchanged |
| PPX The Cartel Heist | https://www.powerpyx.com/gta-6-the-cartel-heist-walkthrough/ | unchanged; has **no** perfect-heist branch |
| PPX Raul's Next Job, Heist Planning | https://www.powerpyx.com/gta-6-rauls-next-job-walkthrough/ , https://www.powerpyx.com/gta-6-heist-planning-walkthrough/ | Nov 21 copy only (waiting and tracker tasks) |
| GTABase pages for all 13 missions | https://www.gtabase.com/gta-6/missions/<slug> | **all modified today**; see the new content below |
| Game8 Chapter 3 Walkthrough | https://game8.co/games/GTA-6/archives/639173 | upd. Nov 26 |
| Game8 List of All Choices and Consequences | https://game8.co/games/GTA-6/archives/638542 | upd. Nov 26 |
| Game8 What to Do Before The Cartel Heist | https://game8.co/games/GTA-6/archives/639182 | upd. Nov 25 (body still the same as Nov 21) |
| Game8 Missables and Points of No Return | https://game8.co/games/GTA-6/archives/638531 | read |
| Game8 How to Save Nicole Park (**new**) | https://game8.co/games/GTA-6/archives/640724 | upd. Nov 26 |

## Main finding: The Cartel Heist has a "perfect heist" outcome

Since the Nov 21 research pass, two sources now describe a second ending to the heist: GTABase (Nov 30) and Game8 (Nov 26).

**Perfect heist:**
- Felipe arrives with the getaway truck, so you skip the whole police fight and the bus chase.
- Nicole survives. Raul is not shot. Malik does not appear.

**Otherwise:**
- You get the combat escape that PowerPyx documents.
- Nicole dies.

**What triggers it differs between the two sources:**
- **GTABase:** bag all 10 big stacks (worth $1M each) before the alarm.
- **Game8:** a checklist across the whole prep chain:
  - keep all the cargo in Company Property;
  - get all of Monty's info in The Missing Link;
  - master the safe in Safe Word;
  - plant all 3 towers in Hidden Charges;
  - in the heist, secure every hostage and stop the rooftop alarm;
  - crack the safe with no mistakes (55 s of looting instead of 40);
  - loot $10M or more.

**Payout:**
- PowerPyx: $120k.
- GTABase: $150k for a perfect heist, $100k otherwise.

PowerPyx has not been updated, so treat the branch as **medium** confidence: two sources agree, but the details differ.

**Player-facing wording:** the guide says only that a fast, flawless run "changes how the job plays out and pays more". It also tells the player which earlier missions feed the heist: cargo, the full interrogation, safe practice and charges.

## Other new details from GTABase today (single source unless noted)

- **Company Property:** leaving Pete behind permanently locks you out of some optional content later. That is probably Pete's "The Last Mile" side line, which Game8 lists as four Pilot Pete optional missions.
- **Hidden Charges:** dying or being arrested while carrying a charge loses that charge for good.
- **The Cartel Heist:**
  - Knocking Lex out before he disables security trips the alarm, so you end up with less money.
  - Lost cargo can mean the crew's guns have no mods, and you get an LMG instead of a grenade launcher on the bus.
- **Credit Check:** too big a police response (from killing civilians or loitering) can make Raul call off the job.
- **Ride or Die:**
  - A couple in the store also has sneakers (shame them to get the pair).
  - If you have no sneakers, a $250 bouncer bribe works.
  - Answering "For Me" shortens the window to take the keys, but you get two more chances.
  - There is a collectible card in the staff room.
- **Security Expert:**
  - Going loud is possible.
  - There is a collectible watch in the bedroom.
- **Safe Word:**
  - You can postpone the practice until before the heist.
  - A failed step resets.
  - There is a Simplified Mini Games setting.
- **Steal the Zorrusso:** if the tracker fires, you get a 2-star wanted level centred where it fired. Change district to clear it.
- **Cooties:** the car breaks down in a cutscene before reaching the studio.
- **Bricked Up:**
  - Leaving your partner behind hurts the relationship.
  - An alternative roof route lets you steal a police helicopter.
- **The Missing Link:** Game8 (Nicole page) also says getting all of Monty's information gives more vault time.

## Conflicts

1. **Heist timer with 3 towers:**
   - About 11 minutes: PPX ("just under 11"), GTABase ("almost 11") and Game8's Nicole page ("11").
   - 12 minutes: Game8's older prep page.
   - The player-facing text gives no number.
2. **Heist reward:** PPX $120,000, against GTABase $150,000 or $100,000.
3. **Order of Bricked Up and Hidden Charges:**
   - PPX and GTABase: Bricked Up unlocks after Hidden Charges and all other remaining missions.
   - Game8's list: Bricked Up (#25) comes before Hidden Charges (#26).
4. **Ride or Die position:** Game8 lists it after Security Expert. PPX and GTABase put it right after Credit Check, waiting on Dre'Quan's text.
5. **Cooties character:** PPX says either character; GTABase and Game8 say Lucia.
6. **Bricked Up character:** Game8's icon shows Lucia; the others say both.
7. **The Missing Link pistol name:** PPX says "Monty's 1992 Pistol", GTABase says "1922".
8. **Mission 317 title:** GTABase's page title changed to "Clonin' Keys, Makin' Gs" (matching PowerPyx). The slug and MISSIONS.txt keep "Steal the Zorrusso for Randy".
9. **GTABase numbering:** most mission numbers moved by one or two between Nov 18 and Nov 30, for example Crosstown Traffic #58 → #59 and The Cartel Heist #71 → #73.
10. **The Missing Link final choice:** Game8 says Monty dies either way, so I did not flag it as a lasting choice. Its effect on the criminal profile is not stated anywhere.

## Decisions on the player-facing text

- **No `estimatedMinutes`:** no source gives a duration for any of these missions, so per the brief I left the field out.
- **Safe Word save line:** it says "There's a choice partway through that matters", not "near the end", because the choice comes mid-mission.
- **The Cartel Heist `missable` field:** it warns, without naming the move, that some extras at the current home (the laptop puzzle) can't be done once the next chapter starts. The Y Hotel driveway detail for Randy's Wish List is kept in `restrictedNotes` only.
- **Saves:** `saveBefore` is true for 321 (cargo and the pilot), 323 (relationship choice), 325 (charges can be lost) and 327 (finale).

## Not found

- How long each mission takes.
- Whether Felipe showing up (perfect heist) changes the Ch4 optional "Bad Driver!" mission.
- Whether the collectible watch (Security Expert) and the card (Ride or Die) can be missed.
- What the "optional content" locked by leaving Pete behind actually is.
