---
paths:
  - src/app/dashboard/**
  - src/materials/dashboard/DashboardPage/**
---

# Dashboard pages

Every page of the dashboard is built the same way, so a newcomer who knows one page knows them all: it asks a query for
its data, draws it in the same frame, and refreshes that data after it saves. The order of work for a new page is the
skill new-dashboard-page.

## The parts of a page

| Part | What it does | Where it lives (`placing-code.md`) |
| --- | --- | --- |
| the loader, `loadX` | loads what the page shows and returns it in the shape the component that shows it takes (typed with that component's props type); throws when the database answers with an error | in `_data/` of the page's or the module's folder, or in `src/lib`, by who uses it |
| the query, `xQuery()` | `queryOptions({ queryKey: ['<domain>', …], queryFn })`, after the loader in its file | with its loader |
| the page, `page.tsx` | `useQuery(xQuery(…))`, and the screen built from components in `src/materials` inside `DashboardPage` | its route folder |
| a save, `useX()` | a hook around `useMutation`: it saves and throws on an error, `onSuccess` says in a toast what happened (when the screen says so) and refreshes the queries it changed, `onError` says in a toast what did not happen | in `_data/` beside its loader, or where its users are |

The save is called where the state it ends lives: a dialog the page opens gets `onConfirm` and `isPending`, and the
page saves and closes it in `mutate`'s `onSuccess`; a part with its own form (a dossier's "Notities") calls its save
hook itself. A loader that needs only the signed-in member's id or roles takes them from `useDashboard().own` as an
argument, instead of looking up their row again.

A load that a click starts (who a change of access affects, a signed link to a mail's file) is awaited in the click's
handler, which says in a toast when it fails; the dialog it opens gets what it loaded as a prop, so it does not change
while open. A save that follows from what is on screen instead of from a click (a mail you open is read) is a save
hook whose `mutate` a `useEffect` calls, without toasts; a save a `useEffect` calls runs once per opening, keyed on
what opened.

## The frame: DashboardPage

`DashboardPage` draws the header with the modules from the layout and the address, and under it the page once its data
has loaded, or the same "niet geladen" with a retry when loading failed (`failedText`). The page passes its query as
`useQuery` gives it, its header's props (`title`, `tabs`, `actions` …), and the page itself as `children`, given the
data. A page never draws its own loading or failure, and never passes `modules` or `ownModule` to a header, nor the
path, except as below.

- **One query per frame**: the page's main query, the data it cannot show without. A page that needs two things at
  once loads them in one loader. A part that shows data of its own ("Je evenementen" on "Jij › Overzicht") reads its
  own query with `useQuery(xQuery())` in its own file, shows its own `InlineError` with a retry when that fails, and
  nothing while it loads.
- **Controls that change a query's key stay outside the frame of that query**: "Leden › Iedereen" frames the counts
  beside its filters, and its list, which changes with every search, is a part with its own query (`MemberList`).
- **A detail that may not exist** (`?id=`): its loader returns `null` when nothing is found, and the page passes
  `missing`, the EmptyState the frame then shows under the header.
- **A detail with tabs in its address** (`&deel=`, a member's dossier) passes `currentPath` with that query, so the
  header marks the tab; every other page leaves it to the frame, which reads the path.
- **A page with styles of its own** keeps its main class on a wrapper around the frame, with `display: contents`
  (`scss.md`, rule 2): `<div className="own-overview"><DashboardPage …>…</DashboardPage></div>`. DashboardPage takes
  no `className`.
- **The same header on every page of a module** comes from one helper in the module folder, spread into the frame
  beside the page's own `actions`: `<DashboardPage {...getMeHeader(own)} actions={…}>` on every page in the menu of
  "Jij" (a detail such as one claim has its own title).
- **A full-screen tool for the stand** (`fullScreenUrls`) draws its own bar instead of DashboardPage: it reads its
  query itself and shows its own `InlineError` with a retry.

## A form

What the member types is a draft over the loaded data, never a copy of it in state:

```ts
const [draft, setDraft] = useState<OwnProfile>();
// in the children of DashboardPage, given the loaded details:
const profile = draft ?? details.profile;
// on every change:
setDraft({ ...profile, ...change });
```

Its save is a hook as above, whose `onSuccess` returns the `invalidateQueries(…)`, so the save stays pending until the
new data has loaded. The page saves with `save.mutate(draft, { onSuccess: () => setDraft(undefined) })`: the form then
shows the saved data without flashing back to the old values. The header's button is off while `save.isPending`. No
`useEffect` copies loaded data into state.

## The cache

- One TanStack Query cache in the dashboard's layout holds the data of every page. Data counts as fresh for 30 seconds:
  coming back to a page within that time shows what it loaded without loading again; later it shows it and loads it
  again behind it. Data no page shows is forgotten after 5 minutes. A failed load is not tried again by itself: the
  page shows its retry. Without a network a page waits, and loads once the network is back.
- **A query's key starts with the English word for its domain** (`['notifications']`, `['events', eventId]`; what only
  "Jij" has under `me`: `['me', 'claims']`, but the member's own events are the events list `['events', 'list']`
  narrowed with `select`), so one word refreshes everything about a domain:
  `invalidateQueries({ queryKey: notificationsQuery().queryKey })`, never state set by hand. A save that two screens
  share is one hook (`useMarkNotificationsRead`). One exception is a switch that saves by itself: its hook puts the new
  value in the cache in `onMutate`, puts it back in `onError`, and loads the query again after the last save
  (`useSavePushChoice`), so the switch moves at once. A save whose answer is the new value puts it in the cache with
  `setQueryData` in `onSuccess` (a scan's count, `useScanCard`).
- A loader never returns `undefined`: TanStack Query takes that for a failure.
- A page never loads in a `useEffect`, and never keeps its data or a `hasFailed` in `useState`: that is the query's
  job. What a click loaded for a dialog is not the page's data but a snapshot of one question, and is kept in state
  while the dialog is open. The one exception is a load the address starts once, for a dialog ("Geld › Kosten" with
  `?bijlage=` opens the cost panel with a mail's invoice): a one-shot `useEffect`, guarded against running twice.

Build the screen from `src/materials` (the skill component-docs); a list, row or table built by hand next to a component
that does it is a second source.

A page that still loads in a `useEffect` follows this when it is changed, as a whole and in a change of its own: a
rebuilt page must look the same (the skill compare-before-after). The same holds for the layout's own loads (the
access, the menu counts, the search).
