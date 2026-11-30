# Chapter 4a research notes (story-401 to story-414) — RESTRICTED, contains spoilers

Second pass. Pages were fetched with curl and read in full as extracted text (the first pass only had
search-engine summaries because WebFetch could not resolve these hosts).

## Pages read
PowerPyx index: https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/ (Chapter 4 order and
optional jobs).

| Mission | PowerPyx | TheClick | GTABase |
|---|---|---|---|
| 401 Ocean Beach | gta-6-ocean-beach-walkthrough | gta-6-ocean-beach-walkthrough | missions/ocean-beach (#74) |
| 402 Another Life | gta-6-another-life-walkthrough | gta-6-another-life-walkthrough | missions/another-life (#75) |
| 403 Pool Day | gta-6-pool-day-walkthrough | gta-6-pool-day-walkthrough | missions/pool-day (#76) |
| 404 Company Cars | gta-6-company-cars-speak-to-the-concierge-walkthrough | gta-6-company-cars-walkthrough | missions/company-cars (#77) |
| 405 Lawyer Up | gta-6-lawyer-up-meet-abe-gonzalez-walkthrough | gta-6-lawyer-up-walkthrough | missions/lawyer-up (#78) |
| 406 Heavy Lifting | gta-6-heavy-lifting-bring-raul-the-hard-drive-walkthrough | gta-6-heavy-lifting-walkthrough | missions/heavy-lifting (#80) |
| 407 Party Hard | gta-6-party-hard-work-personal-security-walkthrough | gta-6-party-hard-walkthrough | missions/party-hard (#79) |
| 408 Pay Abe's Fee | gta-6-pay-abes-fee-walkthrough | (no page, 404; fee confirmed on the Lawyer Up page) | missions/pay-abes-fee now 404 |
| 409 Photo/Shoot | gta-6-photoshoot-shoot-a-promo-walkthrough | gta-6-photo-shoot-walkthrough | missions/photo-shoot (#81) |
| 410 Making Gainz | gta-6-making-gainz-walkthrough | gta-6-making-gainz-walkthrough | missions/making-gainz (#82) |
| 411 Blood Sweat and Gear | gta-6-blood-sweat-and-gear-work-out-walkthrough | gta-6-blood-sweat-and-gear-walkthrough | merged into making-gainz; own URL 404 |
| 412 Too Much Baggage | gta-6-too-much-baggage-scope-out-the-airport-walkthrough | gta-6-too-much-baggage-walkthrough | missions/too-much-baggage (#83) |
| 413 Watch It | gta-6-watch-it-walkthrough | gta-6-watch-it-walkthrough | missions/watch-it (#84) |
| 414 Amateur Hour | gta-6-amateur-hour-walkthrough | gta-6-amateur-hour-walkthrough | missions/amateur-hour (#86) |

Hosts: www.powerpyx.com/…/, www.theclick.gg/…/, www.gtabase.com/gta-6/…. PowerPyx and TheClick are
independent and agree on every mission; GTABase now has full walkthroughs that closely copy PowerPyx.
Game8 returned HTTP 202 with an empty body (bot wall), so it was skipped. No Push Square or PC Gamer
mission pages turned up in search.

## Confidence and gaps
- All 14 missions are `high`: each has PowerPyx plus an independent TheClick page, and GTABase for
  13 of them. story-408 is a one-step payment; PowerPyx gives the steps and TheClick independently
  confirms the $75,000 amount.
- `estimatedMinutes` is still `null` for all 14. No page states a mission length.
- PowerPyx's button glyphs are images, so button names come from TheClick.

## Choices and missables
- **story-410 Making Gainz (lasting choice):** during the training montage, Nate offers Lucia steroids.
  Decline is the default; Accept changes Lucia's physique for the rest of the game. All three sources
  agree. Also a **lockout**: after this mission Jason and Lucia can't be together in public until VCIA
  Takedown (story-426), only in the Y Hotel room, so the relationship level is harder to maintain. Prep
  tells the player to do couple activities first.
- **story-404 Company Cars (lasting choice, softer):** pick one car for each character. The cars are
  kept and can be upgraded or sold later; also unlocks a free 2-car garage (TheClick).
- **story-408 cash gate:** $75,000 via BuckMe, mandatory. Prep warning added to 407 and 408.
- Minor, not flagged as missable: the outfit pick in 413 (cosmetic; either is free) and the dialogue
  answers to Kordell in 411 (no reported effect). Abe's offer to Lucia in 405 is scripted, not a
  player choice.
- Chapter-wide optional jobs from the PowerPyx index, outside my range: It's A Date! (after 406);
  Bad Driver!, Attend Eddie Acosta's Party (solo only; invitation given in 403 whatever you answer) and
  Dre'Quan's Gift (after 409). Later in the chapter PowerPyx flags "This is a Free Call From…" as
  time-sensitive and missable (outside this range).

## Conflicts and resolutions
- **406/410 mix-up resolved:** both pages are internally consistent. Heavy Lifting is the first
  scouting of Kordell's crew: Lucia traps Nate in a tanning bed, reads his messages and lets him out
  without befriending him. Making Gainz is the follow-up, where Raul briefs Lucia alone and she
  befriends Nate. PowerPyx's subtitle "Meet Raul / Raul's Plan" refers to Raul's briefing, not a first
  meeting. MISSIONS.txt order is correct.
- **GTABase merges 411 into 410:** its Making Gainz page ends with the Trauma Floor workout, and its
  Blood Sweat and Gear URL returns 404. PowerPyx and TheClick treat them as separate missions. Kept
  separate per MISSIONS.txt.
- **Numbering:** PowerPyx runs #75 to #87, with Making Gainz's number blank on its page. GTABase runs
  #74 to #86 and puts Party Hard (#79) before Heavy Lifting (#80). This doesn't matter for our ids.
- **Another Life reward naming:** the phone message says BuckMe Black, but per TheClick the app labels
  the account BuckMe Premium. Either way it is a $2,000,000 account cap, not cash.
- **Fee recipient spelling:** PowerPyx writes both "Lureatia" and "Lucretia" Law Group.
