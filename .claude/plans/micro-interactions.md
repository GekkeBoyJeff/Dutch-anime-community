# Micro-interactions and a nicer page entrance in the dashboard

**Status:** approved by the owner (12 December 2026), as written. The owner chose the approach: CSS for almost everything, and the small library
`@formkit/auto-animate` only for list rows that appear, leave or move. Research: what moves today, what is missing, what
the design boards ask for and the library options, with sources.

## Why

The owner: "nicer for every page, but also more micro-interactions, I miss them entirely; an animation library may be
used if it makes it faster or simpler." Today a button has no pressed state and its hover lift jumps, a checkbox's tick
pops in, a switch's thumb jumps on a layout property, Select's popup appears without movement, Menu takes 0.45 s, a toast
shoves the others and does not follow a swipe, a chosen item in a switch fades in place instead of sliding, and list rows
appear, disappear and move in one frame. The design boards ask for a press to 0.97, a sliding marker (0.35 s), an icon
that moves 2–4 px on hover, a tick that fades in and a thumb moved with `transform`, all on the project's own tokens
(`$speed` 0.45 s, `$speed-fast` 0.2 s, `$ease`).

## The rules that hold, and the lines that change

- Movement is built once, in the shared component that draws the control; a page adds none of its own. Only `opacity`
  and `transform` (plus the inset of an absolutely placed marker, see branch 4), never a property that moves other
  content, and everything stops under `prefers-reduced-motion` (the global rule in `base.scss`; auto-animate respects it
  itself).
- `components.md`, "Loading and movement": one sentence more: a control's feedback (a press, a toggle, a popup opening
  and closing, a toast, the marker of the chosen item, a row that enters, leaves or moves) is built once in the shared
  component that draws it; JavaScript movement respects reduced motion.
- `scss.md`: the line "Movement for loading and entering lives only in …" gains "a control's feedback lives in that
  control's own stylesheet"; the token table says a press takes `$speed-fast`.
- CLAUDE.md §1 ("no extra library for what the framework covers"): the owner's go-ahead for auto-animate is written in
  the commit and in `components.md`.
- The existing layout transitions in the dashboard are fixed on the way: the Switch thumb moves by `translate`, and
  Progress slides a bar as long as its track in by `translate` (not `scale`, which would squash its rounded end).

## The branches (each: build, compare before and after in Storybook and on the test site, review, merge)

1. **Press and hover** (`feature/change-interactive-component`): Interactive transitions `transform` too, so Button's
   hover lift glides; one mixin `press` in `_interactions.scss` (`:active` → `scale(0.97)` over `$speed-fast`) used by
   Button, Pill, the round buttons, SegmentedControl's items and the phone menu's tabs (instead of their own 0.92); an
   icon after a button's words moves 2 px on hover. The rule lines above.
2. **Toggles** (`feature/change-checkbox-component`, merged): Checkbox keeps its tick mounted, so the tick fades and
   scales in and out; Switch's thumb slides by `translate`; Progress slides its bar by `translate`.
3. **Popups and toasts** (`feature/change-popup-movement-component`): Select gets the shared `popup-enter-exit(0.96)`;
   Menu grows from 0.96 at its anchor over `$speed-fast`; the Modal dialog grows from 0.96; a toast rises while it fades
   in, follows a swipe, and the older toasts slide aside instead of jumping.
4. **A sliding marker** (`feature/change-segmented-control-component`): one marker slides to the chosen item in
   SegmentedControl and in the tabs of a detail (`&deel=`), through CSS anchor positioning (88% of browsers; elsewhere
   it jumps, as today). Module tabs are different pages and keep their fade.
5. **Lists** (`feature/add-list-motion-hook`): `@formkit/auto-animate` (~4 kB) behind one hook in `src/hooks`
   (`useListMotion`) with the dashboard's duration and easing, in the shared list components (MessageList,
   NotificationList, MoneyList, QuoteList, EventList, Roster, Timeline, and the lists of survey questions and of the
   programme), so a row that enters, leaves or moves glides, also on "Omhoog"/"Omlaag"; DataTable's row hover fades;
   an empty list cross-fades into its first row.
6. **The page entrance** (`feature/change-dashboard-page-component`): a calmer entrance in DashboardPage (fade and a short
   rise, the page's sections one after another), and Apps inside DashboardPage so it enters like every page (DashboardPage
   can then frame a page without a query).
7. **Small things** (`feature/change-copy-link-component`): a count that changes in CountBar and NumberTile ticks;
   CopyLink goes back to "Kopiëren" after 2 seconds (the owner chose it) and its icon animates in at every swap. The
   counts in switches and tabs tick too (`feature/change-segmented-control-count-component`, after branch 4).

8. **A button that saves** (`feature/change-button-busy-component`, decided by the owner on 12 December: "keeping it
   yellow without a status is illogical; show something turning or a text, animated, so the user gets good
   feedback"): Button gets a busy state with the existing Spinner, stays in its own colour and cannot be pressed while
   it saves; every save button passes that state instead of `disabled`; `components.md` names this spinner beside the
   loading places. Built after branches 4–6, because it touches many screens.
9. **Cards one by one** (`feature/change-dashboard-page-cascade-component`, merged as #302): a page's cards and tiles
   enter as a wave in reading order, 40 ms apart, through the mixin `children-enter-in-turn` in DashboardPage and
   OwnCardStatus, instead of the page's sections entering as blocks.
10. **Page transitions** (`feature/add-page-transition-hook`, then the morph from list to detail in a branch of its
    own): `page-transitions.md`.

## For the owner, when the branch comes

- CopyLink: back to "Kopiëren" after 2 seconds (decided).
- A saving button: a spinner while it saves (decided, branch 8).

## Checked per branch

`npm run check`; Storybook before and after for every component the branch touches (screenshots of rest, hover, press
and open states, and a short recording of the movement); a pass under `prefers-reduced-motion: reduce` (nothing moves);
the test site after the merge.
