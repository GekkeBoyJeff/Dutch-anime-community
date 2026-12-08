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
| the loader, `loadX` | loads what the page shows and returns it in the shape the component that shows it takes (typed with that component's props type); throws when the database answers with an error | beside the page, in its module folder or in `src/lib`, by who uses it |
| the query, `xQuery()` | `queryOptions({ queryKey: ['<domain>', …], queryFn })`, after the loader in its file | with its loader |
| the page, `page.tsx` | `useQuery(xQuery(…))`, and the screen built from components in `src/materials` inside `DashboardPage` | its route folder |
| a save, `useX()` | a hook around `useMutation`: it saves and throws on an error, `onSuccess` refreshes the queries it changed, `onError` says in a toast what did not happen | beside its loader, or where its users are |

## The frame: DashboardPage

`DashboardPage` draws the header with the modules from the layout and the address, and under it the page once its data
has loaded, or the same "niet geladen" with a retry when loading failed (`failedText`). The page passes its query as
`useQuery` gives it, its header's props (`title`, `tabs`, `actions` …), and the page itself as `children`, given the
data. A page never draws its own loading or failure, and never passes `modules`, `ownModule` or the path to a header.

The frame takes one query. A page that shows the data of several queries, a part that loads its own, a detail that may
not exist and a form whose header button depends on what is typed get their way when the first such page is rebuilt;
this rule then says it.

## The cache

- One TanStack Query cache in the dashboard's layout holds the data of every page. Data counts as fresh for 30 seconds:
  coming back to a page within that time shows what it loaded without loading again; later it shows it and loads it
  again behind it. Data no page shows is forgotten after 5 minutes. A failed load is not tried again by itself: the
  page shows its retry. Without a network a page waits, and loads once the network is back.
- **A query's key starts with the English word for its domain** (`['notifications']`, `['events', eventId]`), so one
  word refreshes everything about a domain: `invalidateQueries({ queryKey: notificationsQuery().queryKey })`, never
  state set by hand. A save that two screens share is one hook (`useMarkNotificationsRead`).
- A loader never returns `undefined`: TanStack Query takes that for a failure.
- A page never loads in a `useEffect`, and never keeps loaded data or a `hasFailed` in `useState`: that is the query's
  job.

Build the screen from `src/materials` (the skill component-docs); a list, row or table built by hand next to a component
that does it is a second source.

A page that still loads in a `useEffect` follows this when it is changed, as a whole and in a change of its own: a
rebuilt page must look the same (the skill compare-before-after). The same holds for the layout's own loads (the
access, the menu counts, the search).
