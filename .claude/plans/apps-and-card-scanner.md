# Apps and Kaart scannen, as the board shows them

**Status:** approved by the owner (12 December 2026), with the choices listed in "How it is built". Built in three
branches, each mergeable on its own: (1) `Viewfinder` shared by the receipt camera and the scanner, nothing visible
changes; (2) the scanner: migration, data, page, dialog; (3) the Apps page as tiles, with Kaart scannen among them.

The design is the board "Apps: the page and the card scanner" of the design project (`project/DS6-25-Apps.dc.html`,
the link in the owner's to-do). It holds two parts: the Apps page, and Kaart scannen in fourteen states.

## The Apps page

**Now:** two large cards (Anime Pictionary, DAC Photo Booth) with a big picture, tags and an "Openen" button; the
Photo Booth says "Binnenkort".

**The board:** one calm tile per app, in a row of four on a computer, two on a tablet, a list on the phone:
- a small picture of the app's own screen on a cream panel, the name with an arrow, one line about it, and one line
  with where it runs ("Podium, met publieksscherm", "Telefoon, tablet of laptop", "Laptop of tablet met camera");
- the whole tile is the link; the last tile, "Meer apps volgen" (striped, a plus), says to ask Beheer for a new app;
- three apps: Anime Pictionary, **Kaart scannen** (new here) and Fotobooth.

**To build:** AppCard becomes the tile (one component, its story per app); AppsPage gets the row and the last tile; one
picture per app in `public/media` (a screenshot of its screen, through Media, `npm run images`).

## Kaart scannen

**Now:** `/dashboard/evenementen/scannen/?id=…`, for the con's staff on a con day: the camera over the whole screen, a
sheet after a scan ("+1 bezoek" or "Vandaag al gescand", the member's card, a banned member counted), "Dit is geen
DAC-kaart", and a message when the camera is refused. The database decides what a scan counts (`scan_member_card`).

**The board adds:**
1. Reached from Apps too, on a phone, a tablet or a laptop ("now also reachable without a shift").
2. The first time: what the camera is for before the browser asks ("Camera aanzetten").
3. Two tabs at the bottom, "Scannen" and "Vandaag 64": the day's scans, newest first, with a search, each with "+1".
4. After a scan a bar at the top ("+1 bezoek · Noor Bakker") while the camera keeps going; tapping it shows the whole
   card. Not built (the owner's answer): "Ongedaan" and taking a visit back (the board's state 2.5); a scan counts or
   it does not.
5. Already scanned at this con (once per event, also on the second day), not a DAC card, no event today: each a bar.
6. No internet: the scan is kept on the device and counted when the internet is back ("Geen internet · 3 wachten").
7. The camera blocked: the three steps to allow it, "Opnieuw proberen", and "Zoek op gebruikersnaam".
8. Find a visitor by their username when the QR code will not scan, and count them.
9. On a tablet: "Vandaag" under the camera, no tabs. On a laptop: the webcam on the left, "Vandaag" with its search on
   the right.

## How it is built

Reviewed by the architecture-reviewer (12 December); this is the simpler build it pointed to, every part checked in the
code.

**Which con:** Kaart scannen keeps its page (`BadgeScanPage`, subject `events`, because it makes scans) and its
address. The Apps tile links to it without `?id=`: the page then takes the published con that has a day today, and
"Sluiten" without history goes back to Apps. Without a con today it shows "Geen evenement vandaag". A link from a
con's page keeps `?id=`.

**Who may scan: one rule.** `private.can_scan(target_event)`: the event is a published con with a day today, and the
member has "Apps: edit" in `module_access` (stand-staff and higher today, so Beheer's table stays the one source and
the tile and the scanner never drift apart), or is on that con's staff (staff of rank member keep scanning, as now).
Every function below calls it.

**The database** (one migration, `change_card_scanning`, with pgTAP tests):
- **Once per con** (the board's state 2.7): `unique (day_id, member_id)` stays; the one function that writes scans
  first looks for this member's scan at this con, and when there is one the scan does not count and answers when the
  visitor was counted. Nothing existing is removed, so the visits on member cards stay as they are; the unique per day
  still stops two scanners counting one card at the same moment.
- `scan_member_card(target_event, card)` and a new `scan_member(target_event, target_member)` (a visitor found by name)
  share one private function, guarded by `can_scan`.
- `con_scans(target_event)`: the con's scans, newest first, with name, handle, card photo (Amelia where the member
  chose her) and time, guarded by `can_scan`. The read policy of `scans` stays as it is.
- `search_visitors(target_event, search)`, beside `search_hosts`: members with an account by their handle (what the
  card shows), from two letters, at most ten, guarded by `can_scan`.

**The data** (`src/data/events/scan.ts`): one `badgeScanQuery(eventId?)` gives today's con, its day and its scans;
"64 vandaag" and "212 deze con" are counts of that list, the "Vandaag" search a filter on it. `scanCountQuery` goes,
and `pageQueries.ts` prefetches the new query. A scan puts its new row in the cache (setQueryData). The visitor search
is `visitorSearchQuery` in `src/data/members/memberSearches.ts`, where every member search lives.

**No internet** (the owner's answer 4) needs no file of its own: TanStack Query already pauses a save while the browser
is offline and sends it when it is back. `useScanVisitor` has a `mutationKey`, so "3 wachten" counts the paused scans
(`useMutationState`); no `scope`, which would also pause a second quick scan while online. The page calls `mutate` (not
`mutateAsync`, which would stop the camera while offline); online its own callbacks put the answer in the bar, offline
the bar says "telt mee zodra er weer internet is" at once and the hook's own `onError` says in a toast when a queued
scan is refused later (an unknown card, a con day that ended). The queue lives in the open tab only: no card of a
visitor is stored on the device (the service worker promises that), a tab of someone else can never send it, and two
tabs never send one scan twice.

**The page** (`BadgeScanPage`), its parts as functions in the same file, placed per width in its own SCSS:
- the bar at the top after a scan or a problem: the one place a scan's outcome shows (the toasts for "geen DAC-kaart"
  and an unknown card go, except for a queued scan answered later); tapping a counted bar opens the whole card, the
  sheet that exists now;
- the camera help: the first time (EmptyState with "Camera aanzetten", from the browser's own permission state, not a
  flag of ours) and a blocked camera (EmptyState, the three steps, "Opnieuw proberen", "Zoek op gebruikersnaam");
- "Vandaag": its heading, a search field and the rows as `EventPeopleList` (face, name, "@handle · 11:38", "+1");
- on the phone the two tabs as `SegmentedControl` with counts; the camera stops while "Vandaag" is shown;
- `ScanVisitorDialog` (its own folder, because it searches and saves): Modal + `MemberSearch` + "Tellen", with
  "Geteld om 11:42" from the con's scan list. One difference from the board: the board puts a button on each row of
  the results.
- The viewfinder (the bar with close and title, the corner frame, the hint) is drawn by hand in `ReceiptCamera` too:
  it becomes one dashboard component, `Viewfinder`, used by both; the receipt camera must look the same after
  (compare-before-after).

**The Apps page:** `AppCard` becomes the tile: `media`, `title`, `text`, one fact (icon and value), `url`, and `tag`
for "Binnenkort" (passed as data). The whole tile is the link (Interactive). The two drawn scenes and their SCSS go.
"Meer apps volgen" is inline in `AppsPage` (with `AppsPage.scss`). One picture per app in `public/media`, taken from test
data with no real person on it; the Fotobooth's picture is drawn from the board's, as the booth is not built.

**Files:** about seven new (the migration and its test, `ScanVisitorDialog` with its story and stylesheet,
`Viewfinder` with its story and stylesheet, the app pictures) and AppCard, AppsPage, BadgeScanPage, ReceiptCamera,
scan.ts, memberSearches.ts, pageQueries.ts and their stories changed. New stylesheets listed in `dashboardStyles.ts`.

**Checked when built:** pgTAP for `can_scan`, both scan functions (once per con, the guard), `con_scans` and
`search_visitors`; the page's stories (loaded, no con today, failed) and the dialog's; the page on screen at 390, 768 and
1440 wide beside the board (Playwright); the receipt camera before and after. A real scan on test with a phone writes
to a hosted project: asked at that moment.

## Questions for the owner

1. **Who may open Kaart scannen from Apps, without a shift on that con day?** Answered (12 December): **stand-staff and
   higher, any day.** A scan still needs a con to count for: outside a con day the scanner shows "Geen evenement
   vandaag" (the board's state 2.9). The database's rule for who may scan (`scan_member_card`) follows: rank
   stand-staff or higher, on a day of a published con, instead of a shift at that con.
2. **Taking a scan back:** answered (12 December): not at all. "Je hoeft geen scan in te nemen: het telt op of het
   telt niet op." No "Ongedaan", no taken-back state, nothing in the database for it.
3. **The Fotobooth tile:** answered (12 December): it shows with its picture and line, says "Binnenkort" and is not a
   link, until the booth is built.
4. **No internet:** answered (12 December): as the board shows it, kept on the device and counted when the internet is
   back.
5. **Once per con instead of once per day** follows the board; it changes what the numbers on "Start" and a con's
   page count (visitors, not visits per day). Part of the approval.
6. **Two board states, the cheap way:** on a day without an event, the bar says "DAC-kaart · telt niet mee, vandaag is
   er geen evenement" without the visitor's name (naming them needs a lookup the board's case does not justify); without
   internet it says "+1 bezoek · telt mee zodra er weer internet is", without the name (the card's code holds no name).
   Part of the approval.
