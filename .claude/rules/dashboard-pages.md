---
paths:
  - src/app/dashboard/layout.tsx
  - src/materials/dashboard/**
  - src/modules/**
  - src/data/**
---

# Loading, saving and dashboard pages

Every page is built the same way, so who knows one knows them all. How the cache works, with examples, is in Storybook, "For
developers › Data and the cache".

## A data file

One file per topic in the module's `data/`, with the loader, its query and its saves together:

- **The loader** returns rows in the shape the component shows, typed with that component's props. A data file
  imports nothing from a page's folder (`pages/`), not even a type. Every request ends in `.throwOnError()`, so there
  is no `if (error)`. It never returns `undefined`.
- **In `members`, `access`, `surveys`, `messages`, `content`, `start`, `dashboard`, `me`, `notifications` and `apps`**
  the type of what a loader returns, and of what a save takes, stands in the data file, not in the component, and the
  screen and its parts import it from there. Their data files import no type from a part that only one screen draws. A
  type of a component that more than one screen, another subject, a block or a route draws (`MemberCardProps`,
  `AuditLogItem`), or of a shape in `src/materials`, may be used as it is.
- **The query** is `xQuery()`, `queryOptions` with a key that starts with the subject: `['members', 'bans']`.
- **A save** is `useX()`, built with `useSave({ save, success, failure, refresh })`. `refresh` names the keys that load again, usually
  the whole subject: only what is on screen loads. A switch that saves by itself is `useSaveSwitch`. `useMutation` itself only when
  the answer is the new value.
- **A search while typing** hands `signal` to `.abortSignal(signal)`, and keeps the last result with `keepPreviousData`.
- **Types** come from the database: `Tables<'incomes'>`, `Enums<…>`, `QueryData<typeof query>`.
- A query that does not fit the defaults of `createQueryClient` says why beside the option.

Nothing loads in a `useEffect`, and loaded data is never copied into `useState`. What a click loads for a dialog is awaited in the
click's handler, and kept as long as the dialog is open.

## A page

- `useQuery(xQuery(…))` and everything inside `DashboardPage`, which draws the header, the waiting, the failure with its retry, and
  `missing` for a detail that does not exist. One query per frame; a page that needs two things at once loads them in one loader or
  joins them with `combineQueries`.
- What changes a query's key (a search, a filter) stands outside the frame of that query.
- `'use client'` stands in a page component, in the layout, and in what a route or a block of the site draws and that needs the
  browser (`SignIn`, `Button`). Not in what only other client components use, and never in a hook or a data file.
- In the menu a page says `shows` when not everyone with access to the module sees it. RLS decides who may read the
  data; the menu only decides what is offered.
- The same header on every page of a module is one `get<Subject>Header` in `lib`.
- The page editor, the survey editor and the tools for the stand cover the screen and draw their own bar.

## A form

What someone types is a draft over the loaded data, never a copy of it:

```ts
const [draft, setDraft] = useState<OwnProfile>();
const profile = draft ?? details.profile;
save.mutate(profile, { onSuccess: () => setDraft(undefined) });
```

A button that saves shows its spinner (`isPending`), never a disabled look. A form that must not be lost uses `useLeaveGuard`.

## The cache on the device

The dashboard's cache is kept in IndexedDB for at most a day, for one member, and removed when they sign out. So loaded data must
survive a structured clone: no functions.

## Adding a page

1. The address: a route folder with its Dutch name in `src/app/dashboard/`, whose `page.tsx` re-exports the page in one
   line, and a constant in `src/lib/urls/build<Subject>Urls.ts`. A detail of one thing is a page with `?id=`.
2. The menu: the page in its module's `pages` in `MODULES` (`src/lib/dashboardModules.ts`). A detail is not in the menu;
   an address whose screen belongs under a page of the menu goes in that page's `otherUrls`.
3. The loader, its query and the saves in the file of their topic in `data/`. Reuse a query that exists for the data.
4. Loading ahead: its constant and its query in `PAGE_PREFETCHES` (`pageQueries.ts`), or in that file's header why not.
5. The page: `pages/<Name>Page/<Name>Page.tsx` with `'use client'`, inside `DashboardPage`, with its story in the
   dashboard's frame (`dashboardFrame: true`; `components.md`, "Stories"); a stylesheet, listed in `dashboardStyles.ts`,
   only when it has styles of its own. `NotificationsPage` is the smallest page.
6. Open it as a member who may edit, one who may only read, and one without access.
