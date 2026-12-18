---
paths:
  - src/app/dashboard/layout.tsx
  - src/materials/dashboard/**
  - src/data/**
---

# Dashboard pages

Every page of the dashboard is built the same way, so a newcomer who knows one page knows them all: it asks a query for
its data, draws it in the same frame, and refreshes that data after it saves. The order of work for a new page is the
skill new-dashboard-page.

## The parts of a page

| Part | What it does | Where it lives (`placing-code.md`) |
| --- | --- | --- |
| the loader, `loadX` | loads what the page shows and returns it in the shape the component that shows it takes (typed with that component's props type); throws when the database answers with an error (`.throwOnError()`) | `src/data/<subject>/<topic>.ts` (below) |
| the query, `xQuery()` | `queryOptions({ queryKey: ['<subject>', …], queryFn })`, after the loader in its file | with its loader |
| its address, fetched ahead | the page's address with the query (and arguments) it passes to `DashboardPage`, so a link to it loads its data while the pointer rests on it or a finger touches it, and the dashboard the first page of each module a moment after it opens | `PAGE_PREFETCHES` in `src/data/pageQueries.ts` |
| the page, `<Name>Page` | `useQuery(xQuery(…))`, and the screen built from components in `src/materials` inside `DashboardPage` | `src/materials/dashboard/<subject>/<Name>Page/`; its route file `page.tsx` is one line: `export { default } from '@/materials/dashboard/<subject>/<Name>Page/<Name>Page';` |
| a save, `useX()` | `useSave({ save, success, failure, refresh })` (below): it saves, says in a toast what happened (when the screen says so) or what did not, and loads again the queries in `refresh` | in the topic file, after the loader and its query |

`'use client'` stands at the top of every page component, and of the layout: it makes the page also run in the
browser, where it loads with the member's session. Nothing else of the dashboard has it (a subject's component, a hook,
a data file), because it runs in the browser with the page that imports it; the tiers of `src/materials` keep their
own, because the site's pages, which the build draws, use them too. A page that reads its address
(`useSearchParams`) needs no `<Suspense>` around it: the layout draws a page only in the browser, once it knows who is
signed in, so the build never reaches it.

The save is called where the state it ends lives: a dialog the page opens gets `onConfirm` and `isPending`, and the
page saves and closes it in `mutate`'s `onSuccess`; a part with its own form (a dossier's "Notities") calls its save
hook itself. A loader that needs only the signed-in member's id or roles takes them from `useDashboard().own` as an
argument, instead of looking up their row again.

A load that a click starts (who a change of access affects, a mail's file from its mailbox) is awaited in the click's
handler, which says in a toast when it fails; the dialog it opens gets what it loaded as a prop, so it does not change
while open. A save that follows from what is on screen instead of from a click (a mail you open is read) is a save
hook whose `mutate` a `useEffect` calls, without toasts; a save a `useEffect` calls runs once per opening, keyed on
what opened.

## The files in `src/data`

`src/data/<subject>/` (`placing-code.md`, "The subjects") has one file per topic, named after the noun its exports
share: `notes.ts` holds `useAddNote` and `useRemoveNote`. A list and one item of it share a file: `posts.ts` holds
`postsQuery()` and `postQuery()`. A loader, its query and the saves on what it loads sit together, so everything
about a topic is one file. A check or calculation about what is stored is a plain function in `src/lib/<subject>/`,
named after what it does (`findPathProblem.ts`, `getCostGroup.ts`).

**One helper for every save**, `useSave` (`src/data/useSave.ts`), so saving, the toast and loading again are written
once:

```ts
export const useRemoveNote = () => useSave({
	save: (noteId: number) => getSupabase().rpc('remove_member_note', { target_note: noteId }).throwOnError(),
	success: 'Notitie verwijderd.',
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
```

`success` is a text, or a function of what was saved and what the save returned (undefined for no toast), which may
also return a whole toast (`{ title, onUndo }`) when the save can be undone (`useChangeMessage`); `failure` is a text,
or a function of the error and what was saved; without one there is no toast.
`refresh` lists the query keys that load again, and the save stays pending until they have. A switch that saves by
itself, a save that loads again after a failure too, and a save written with `useMutation` itself: under "The cache".

**Types come from the database.** A row is `Tables<'incomes'>` and an enum `Enums<'income_kind'>`
(`src/types/database.types.ts`), written where it is used; a name of its own only for a type with one owner and many
importers. What a `select` with joined tables returns is `QueryData<typeof query>`. A type is written by hand only for
a shape the database does not have: what a loader hands to a component, named and exported. No private type that only
restates a function's own `return`.

## The frame: DashboardPage

`DashboardPage` draws the header with the modules from the layout and the address, on the page colour, and under it,
in the page's white panel (`DashboardPanel`), the page once its data has loaded, or the same "niet geladen" with a retry
when loading failed (`failedText`); the dashboard's frame (`DashboardShell`) only gives the page its place. The page passes its query
as `useQuery` gives it, its header's props (`title`, `tabs`, `actions` …), and the page itself as `children`, given
the data. A page whose header has the look `hero` may also pass `heroContent`, given the same data, for what stands on
the page colour under that header; the frame draws it there once the data has loaded, and the shape of a page there
while the first load runs. That shape is a few cards; a page shaped otherwise names its shape, `loadingShape`, which
the frame draws (`'inbox'`: the rows of a list beside an open conversation, "Berichten › Mail" and "Formulieren").
A page never draws its own loading or failure, and never passes `modules` or `ownModule` to a header, nor the
path, except as below. Everything a page shows is in its `children`: nothing beside `DashboardPage` stands in the
panel.

- **One query per frame**: the page's main query, the data it cannot show without. A page without data (Apps, a page
  whose screen is not built yet) passes no query, and the page itself as plain `children`, which the frame shows at
  once. The elements a page returns at its top level are its sections; they and the cards in the Columns and Stacks
  among them enter as a wave in reading order (`components.md`, "Loading and movement"); a page that wraps them in
  another element enters as one. A page that needs two things at once
  loads them in one loader; a page whose data is made of queries other pages already hold (Start: the events list, the
  member's cons, today's scans) reads them in one hook in its data file (`useStartFrame`) and combines them with
  `combineQueries` (`src/lib/combineQueries.ts`), so it shares their cache instead of loading a bundle of its own.
  Parts of its first screen that show their own failure in their place start in that same hook and are passed to
  `combineQueries` as the parts it waits for (not fails with), so the page loads in one round and enters at once; the
  page draws the parts it places itself from the frame's data, and a part deeper down reads the same query itself. A
  part that shows data of its own ("Badges" on "Jij › Overzicht") reads its own query with `useQuery(xQuery())`
  in its own file and draws it inside `QueryContent`, DashboardPage's lower half: nothing while it loads, an
  `InlineError` with a retry when that fails. A part that shows something in the meantime (a receipt's file name), keeps
  its filters on screen when loading fails, or loads page by page ("Meer laden") draws those states itself.
- **Controls that change a query's key stay outside the frame of that query**: "Leden › Iedereen" frames the counts
  beside its filters, and its list, which changes with every search, is a part with its own query (`MemberList`).
- **A detail that may not exist** (`?id=`): its loader returns `null` when nothing is found, and the page passes
  `missing`, the EmptyState the frame then shows under the header.
- **A detail with tabs in its address** (`&deel=`, a member's dossier) passes `currentPath` with that query, so the
  header marks the tab; every other page leaves it to the frame, which reads the path.
- **A page with styles of its own** keeps its main class on a wrapper around the frame, with `display: contents`
  (`scss.md`, rule 2): `<div className="own-details"><DashboardPage …>…</DashboardPage></div>`. DashboardPage takes
  no `className`.
- **The same header on every page of a module** comes from one helper in `src/lib/<subject>/`, spread into the frame
  beside the page's own `actions`: `<DashboardPage {...getMeHeader(own)} actions={…}>` on every page in the menu of
  "Jij" (a detail such as one claim has its own title).
- **A greeting, or only a breadcrumb**: the header's `variant` (`DashboardHeaderVariant`). Every header stands on the
  page colour above the white panel, with the title large and heavy (Title's `headline`). `'hero'` has no breadcrumb,
  its facts as one line and its buttons under them, for a page that opens with the member's name or a greeting
  ("Jij › Overzicht").
  What the page puts on the page colour under it comes in as `heroContent` (a member's Start: the next shift, "Te doen"
  and "Op de planning"); a standard card there is white (`--card-background`), and its cards enter in reading order
  like the panel's. `'breadcrumb'` shows only the way back and the breadcrumb, for a page whose own content names it ("Jij › Supporter",
  whose dark block says "Supporter"); its title is then only read out, as the page's heading.
- **A header that depends on the loaded data** (a detail's title, its tag, its buttons) comes from one
  `get…Header(data)`, spread into the frame the same way, instead of a ternary on the data per prop. It sits in the
  page component's own file (`getRoleHeader`), or in `src/lib/<subject>/` when several pages use it.
- **A full-screen tool for the stand** (`fullScreenUrls`, its bar is ToolBar), **the page editor** and **the survey
  editor**, which cover the whole panel, draw their own bar instead of DashboardPage: each reads its query itself and
  shows its own loading and its own failed state with a retry.

## A form

What the member types is a draft over the loaded data, never a copy of it in state:

```ts
const [draft, setDraft] = useState<OwnProfile>();
// in the children of DashboardPage, given the loaded details:
const profile = draft ?? details.profile;
// on every change:
setDraft({ ...profile, ...change });
```

Its save is a `useSave` as above, which stays pending until the queries in `refresh` have loaded. The page saves with `save.mutate(draft, { onSuccess: () => setDraft(undefined) })`: the form then
shows the saved data without flashing back to the old values. The header's button shows its spinner while it saves
(`isPending: save.isPending`). No `useEffect` copies loaded data into state.

A form that asks before its unsaved changes are lost ("Berichten › Afsluiting") turns the guard on with
`useLeaveGuard(draft !== undefined)` (`src/hooks/useLeaveGuard.ts`): while there is a draft, a link of the dashboard
does not move, and the page asks in a Modal (`open={leaveGuard.isAsking}`, `onClose={leaveGuard.stay}`) whose save and
"Niet opslaan" call `leaveGuard.leave()` once the draft is saved or dropped.

## The cache

- One TanStack Query cache in the dashboard's layout holds the data of every page. Data counts as fresh for 30 seconds:
  coming back to a page within that time shows what it loaded without loading again; later it shows it and loads it
  again behind it. Data no page shows is forgotten after 5 minutes, in the dashboard after a day. A failed load is not
  tried again by itself: the page shows its retry. Without a network a page waits, and loads once the network is back.
  The screens outside the dashboard (the survey page, the preview, the site's live numbers) read the root layout's
  cache (`src/app/QueryCacheProvider.tsx`); the dashboard keeps a cache of its own inside it, so a member's data leaves
  with the dashboard when they sign out. Both are made by `createQueryClient()` (`src/data/createQueryClient.ts`),
  which holds these defaults.
- **The dashboard's cache is kept on the device** (`src/data/dashboardCache.ts`, in IndexedDB), so the app opens with
  the data it showed last time and loads it again behind it. It is written when the page is hidden (the app goes to
  the background, the tab closes), never while the dashboard is in use, because writing copies the whole cache on the
  main thread and would make a page's entrance stutter. The copy holds the member's Auth user id and comes back
  only to them, for at most a day, and only in the build that wrote it. It holds the queries that loaded, but none that
  loads once per opening (`staleTime: 'static'`) except the viewer, which is loaded again behind its copy; and no save.
  It is removed when the session ends (`forgetDashboardCopy`: signing out, a session found gone, a deleted account).
  A page needs nothing for it, but its data must survive a structured clone (no functions).
- **A query's key starts with its subject** (`placing-code.md`, "The subjects": `['notifications']`,
  `['events', eventId]`; what only "Jij" has under `me`: `['me', 'claims']`, but the member's own events are the events
  list `['events', 'list']` narrowed with `select`), so one word refreshes everything about a subject:
  `refresh: [notificationsQuery().queryKey]`, never state set by hand. A save that two screens share is one hook
  (`useMarkNotificationsRead`). A list whose key holds what was searched or filtered keeps its last result on screen
  while the next one loads (`placeholderData: keepPreviousData`), so it never empties in between.
- **A query that does not fit those defaults says so in its options, with a line why.** One that no save refreshes
  loads again on every opening (the search: `staleTime: 0`). One that must not change under an open screen loads once
  (the layout's own load of who you are, the page editor: `staleTime: 'static'`). One that a copy on the device answers
  (Anime Pictionary at the stand: its catalog, its hints) is also tried without a network
  (`networkMode: 'offlineFirst'`).
- **A save that `useSave` alone does not cover.** A switch or tick that saves by itself is a `useSaveSwitch` (beside
  `useSave` in `src/data/useSave.ts`): it puts the new value in the cache at once, puts it back with a toast when saving
  fails, and loads the query again after the last of several quick switches (`useSavePushChoice`), so the switch moves
  at once. A save that must load again after a failure too is a `useSave` with `refreshAfterFailure: true`
  (`useTakeOfferedSpot`). A save whose answer is the new value is written with `useMutation` itself: it puts that
  value in the cache with `setQueryData` in `onSuccess` (a counted visitor in the scanner's list, `useScanVisitor`).
- A loader never returns `undefined`: TanStack Query takes that for a failure.
- A page never loads in a `useEffect`, and never keeps its data or a `hasFailed` in `useState`: that is the query's
  job. What a click loaded for a dialog is not the page's data but a snapshot of one question, and is kept in state
  while the dialog is open.

Build the screen from `src/materials` (the skill component-docs); what a part may still draw itself is in
`placing-code.md`, "A shape, or a subject's part".
