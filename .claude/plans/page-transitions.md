# Page transitions in the dashboard

**Status:** approved by the owner on 12 December 2026, in two steps. **Step A** (`feature/add-page-transition-hook`):
the frame, the glue and the transition for every page: a fade through between modules and a 16 px slide sideways
between the pages of one module. **Step B** (`feature/change-page-transition-morph-hook`, built): the row that grows
into the detail's header and back.
Research: what makes a page transition feel calm and quick (Material motion, Apple's zoom transition, the Next.js
guide on view transitions, the View Transitions spec), the browser support, and how the browser's view transitions
fit this static export.

## The idea

The page on screen leaves as a picture, and the new page arrives live. On every navigation the browser takes one
picture of the old page (`document.startViewTransition`); that picture leaves quickly. The new page is never a
picture: it is the real page, which can be tapped, and its wave of cards (DashboardPage) plays as it always does, a
moment later. The menu, the bar at the top and the column on a desktop are never in the picture, so they stand still
and can be tapped the whole time.

## The design per navigation (as decided)

| Navigation | Pattern | What moves | Time |
|---|---|---|---|
| Module to module (the menu; not the search ⌘K) | Fade through | The old page fades out. The new header and cards come in 80 ms later. The menu stands still | out 120 ms, in = the wave |
| Pages of one module (the tabs under the title on a phone and a tablet, the column on a desktop) | Shared axis, sideways | The old page fades and slides 16 px against the direction; the new cards come in from 16 px on the other side. Where the header shows the module's tabs, it stands still and the tab's marker slides | out 150 ms, marker 300 ms |
| List to detail (`?id=`, a deeper address) | A light container transform (step B) | The tapped row grows into the detail's header, its photo into the header's photo; the rest of the list fades away; the detail's cards come in | morph 300 ms, out 120 ms |
| Detail back to its list (the back button, the breadcrumb) | The same, reversed (step B) | The header shrinks back into the row, when that row is in view; otherwise a fade through | morph 300 ms |
| `&deel=` tabs inside a detail | none | Their underline already slides | none |
| The browser's back and forward | none | Instant, with the wave | none |
| Reduce motion, no view transitions in the browser, a link in a dialog or a menu, a full-screen tool | none | Instant, with the wave | none |

Where no row and header pair up (the row is out of view, the detail's data is not there yet), list to detail and back
fade through like a module switch.

## Fixed choices

- The browser's back and forward stay instant.
- The floating tab bar on a phone may be untappable for at most 0.3 s while a transition runs.
- No transition for `&deel=` tabs, after the search (⌘K) or a link in a dialog or a menu, for a full-screen tool, or
  under "reduce motion". Without view transitions in the browser: the page appears at once, with today's wave.
- Nothing of today's wave goes; the new page stays live and its wave plays after the old page has mostly gone.
- The page leaves in 120 ms on `cubic-bezier(0.2, 0, 0, 1)`, which starts fast so a tap feels answered at once;
  written in DashboardPage.scss, its only user, not as tokens.

## How step A is built

- **The kind of move**: `getPageTransition(modules, from, to)` in `src/lib`: `switch`, `forward`, `back`, `deeper`,
  `shallower` or `none`, from `findPlace` and the order of a module's pages (the order of its tabs and of the menu),
  the depth of the address and its `id`. Leaving the dashboard, a full-screen tool and the same page with another part
  (`&deel=`) or filter are `none`.
- **The glue**: `usePageTransition` in `src/hooks`. The dashboard's layout makes the function
  (`useCreatePageTransition`) and hands it to the links through a context, like `usePagePrefetch`, so the site's
  links are untouched. Interactive's `<Link onNavigate>` calls it; when it starts a transition, it stops Next.js's own
  navigation and calls `router.push` inside the transition's update, so the picture is always taken before the new page
  is drawn. A small component in the layout, after the frame, says when the new address is on screen (a layout
  effect on the path and the query), which lets the transition go on; after 500 ms without it, the transition is
  skipped. React's `<ViewTransition>` is not used: it does not start one for a navigation here.
- **On `<html>`**: `data-page-transition="<kind>"`, set at the click and kept until the next navigation, which the new
  page's wave reads (taking it off earlier would make the wave jump); a navigation without a transition takes it off.
  `data-page-transition-phase="old"` while the picture is taken, `"new"` until the transition ends. While the phase is
  "old", the entrance is off, so the page on screen is taken as it stands.
- **No root picture**: `:root { view-transition-name: none }` and `::view-transition { pointer-events: none }`, so
  everything that is not named stays live and tappable. Only the old page is named, only for its picture
  (`dashboard-page`), and clipped to what the panel showed (`--dashboard-page-clip`): on a phone the panel scrolls, and
  a picture is never cut off by a parent that scrolls.
- **Held still**: the phone's tab bar (`dashboard-tab-bar`) and the toasts (`notification`), named in their own
  stylesheets, drawn live above the leaving page; the header on a phone and a tablet between pages of one module
  (`dashboard-header`, its old picture hidden), with the marker of its tabs named through Tabs' handle
  `--tabs-marker-name` so it slides. The new page cannot be tapped while the transition runs (at most 0.3 s), against
  a quick second tap landing on a card that is not visible yet.
- **DashboardPage's root** becomes a box (a flex column with the panel's gap) instead of `display: contents`, because
  an element without a box cannot be taken as a picture; it lays out the header and the sections as the panel did.
- **The wave** waits `--enter-delay` (80 ms, in `children-enter-in-turn`), the header fades in with it, and between
  pages of one module the cards come in from the side (`--dashboard-page-enter-from`). All of it lives in
  `DashboardPage.scss`; `components.md`, "Loading and movement", describes it once.

## How step B is built

- **Only a real detail**: `getPageTransition` gives `deeper` and `shallower` only into and out of a detail (`findPlace`'s
  `isDetail`). A page that opens one of its items beside its list with `?id=` on its own address (the inbox) keeps its
  header, so it fades through.
- **The subject**: on the way in, the row or card of the tapped link. A link stretched over its row or card (an
  absolutely placed `::after`, as DataTable's, EventList's and the cards' titles) stands for the nearest placed
  ancestor, which its `::after` covers; any other link is the row itself (MessageList, MoneyList, ListItem). On the way
  out, the detail's header. Its picture is the one face (Avatar) or photo (Media) in it that shows; a row with several
  faces (who was in a ticket) has none.
- **When a pair forms**: the subject shows whole inside the window and the panel (a picture is never cut off by the
  panel) and a row is at most 40 % of the window high. At the click it is marked `data-page-transition-subject="old"`
  (its picture `data-page-transition-picture="old"`); once the old picture is taken the marks go. When the new address
  is on screen and the page's data is there (no `.dashboard-page-loading`), the answer is marked `"new"`: the detail's
  header on the way in; on the way out, the row or card of the first link in view whose address is the detail's,
  without `&deel=`. A picture is marked on the new page only when the old one had one. `DashboardPage.scss` names a
  mark only in its own phase (`dashboard-subject`, `dashboard-subject-picture`), so two elements never share a name;
  the new page's marks go when the transition ends.
- **What is in the picture**: the old page as in step A, but without the subject and its picture, which are pictures of
  their own; of the new page only the subject and its picture, as live images of the real elements. The rest of the
  new page stays live underneath, as in step A.
- **The movement**: the subject's group moves and resizes from the row to the header in 0.3 s with `$ease` (the same as
  the tab marker, and within the 0.3 s the tab bar may stay untappable), clipped with the card's corners; both images
  keep their size, anchored top left, so nothing stretches and the growing clip reveals the header. The old image
  leaves with the page (`--dashboard-page-leave-animation`: 120 ms, `cubic-bezier(0.2, 0, 0, 1)`), the new one fades
  in over 60–200 ms. The pictures fly in their own group and cross-fade, blurred to 2 px at 40 % of the move; a
  picture without a partner on the new page fades out with the page.
- **Without a pair** (out of view, too high, the data not there yet, no link back on the list): the row and the
  header fade with their pages, as in step A.

## Checked per step

`npm run check`; on the test site in Chrome, Safari (18.x and 26.2 or later) and Firefox, on a phone and a desktop:
every kind of move, a quick second tap, the tab bar and the toasts during a move, the back button, the search, a link
in a menu, a page that is not fetched ahead, and "reduce motion"; and a long list on a slow phone. For step B also: a
DataTable row (a table row as the subject), a card, a row that is the link itself, a detail opened before its data is
there, back by the button, the breadcrumb and a link to the list, with the row in and out of view.
