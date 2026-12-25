---
paths:
  - src/app/dashboard/DashboardLayout.jsx
  - src/materials/dashboard/**
  - src/modules/**
  - src/data/**
---

# Loading, saving and dashboard pages

Every page is built the same way, so who knows one knows them all. How the cache works, with examples, is in Storybook, "For
developers › Data and the cache".

## A data file

One file per topic in the module's `data/`, with the loader, its query and its saves together:

- **The loader** returns rows in the shape the component shows. Every request ends in `.throwOnError()`, so there is no
  `if (error)`. It never returns `undefined`.
- **The query** is `xQuery()`, `queryOptions` with a key that starts with the subject: `['members', 'bans']`.
- **A read through a database function** is a GET, `.rpc(name, args, { get: true })`, with `undefined` as `args` when it
  takes none: the Supabase client sends a GET again when the connection of the request breaks, a POST never. A function
  that writes stays a POST (a GET runs in a read-only transaction, which refuses it), and so does a read whose arguments
  a URL cannot carry, with the reason beside the call: the client writes a list there as `{a,b}` without quotes, so JSON
  or a list of free text breaks, and a URL past about 8,000 characters is refused.
- **A save** is `useX()`, built with `useSave({ save, success, failure, refresh })`. `refresh` names the keys that load again, usually
  the whole subject: only what is on screen loads. A switch that saves by itself is `useSaveSwitch`. When a part on screen does
  not load again after either, it keeps its old data and one toast says so, after the save's own when it has one; a failed save
  shows only its failure. An editor without "Opslaan" (pages, posts, surveys) saves what is typed with `useAutosave`, through a
  hook of its own in the data file (`usePostAutosave`) that hands it the draft and the function that saves it; a step after it
  (the preview, sending, publishing) awaits `flush` first, and the editor itself shows `hasSaveFailed`, not a toast.
  `useMutation` itself only when the answer is the new value.
- **A search while typing** hands `signal` to `.abortSignal(signal)`, and keeps the last result with `keepPreviousData`.
- **Types** come from the database: `Tables<'incomes'>`, `Enums<…>`, `QueryData<typeof query>`. The type of what a
  loader returns or a save takes stands in its data file, also when it is the props of a part, a block or a route the
  loader fills (`MemberCardProps` in `team.ts`); the props of a shape stand in `src/types`, written from its schema
  (`shapes.ts`). A value from a JavaScript file whose type the check needs gets it with `as`
  (`getTeamGroup(rank, roles) as TeamGroup | undefined`), which the check then trusts without proof.
- A query that does not fit the defaults of `createQueryClient` says why beside the option.

Nothing loads in a `useEffect`, and loaded data is never copied into `useState`. What a click loads for a dialog is awaited in the
click's handler with `loadForDialog(load, open, failure)`, which opens the dialog with it, or leaves it closed and says `failure`
in a toast; what it loaded is kept as long as the dialog is open.

## A page

- `useQuery(xQuery(…))` and everything inside `DashboardPage`, which draws the header, the waiting, the failure with its retry, and
  `missing` for a detail that does not exist. One query per frame; a page that needs two things at once loads them in one loader or
  joins them with `combineQueries`.
- What changes a query's key (a search, a filter) stands outside the frame of that query.
- `'use client'` stands in a page component, in the layout (`DashboardLayout.jsx`), and in what a route or a block of the site
  draws and that needs the browser (`SignIn`, `Button`). Not in what only other client components use, and never in a hook or a
  data file.
- In the menu a page says `shows` when not everyone with access to the module sees it. RLS decides who may read the
  data; the menu only decides what is offered.
- The same header on every page of a module is one `get<Subject>Header` in `lib`.
- The page editor, the survey editor and the tools for the stand cover the screen and draw their own bar.

## A form

What someone types is a draft over the loaded data, never a copy of it:

```js
const [draft, setDraft] = useState();
const profile = draft ?? details.profile;
save.mutate(profile, { onSuccess: () => setDraft(undefined) });
```

A button that saves shows its spinner (`isPending`), never a disabled look. A form that must not be lost uses `useLeaveGuard`.

When a form's fields are columns of one table, its draft holds that row under the column names (`ConDraft` in
`events/data/editionDraft.ts` holds the row of `con_editions`, with the con's days and staff beside it). A form whose fields are
not columns (a date and two times that become `starts_at` and `ends_at`) has a draft type of its own (`EventDraft`, with
`toEventDraft` and `buildEventRow`).

A dialog that saves calls the save of its data file itself and closes once it is done; its page only says when it is open and
what it is about (`IncomeDialog`, `CostDrawer`, `WarnDialog`). A new dialog is built this way; some older ones still get
`isPending` and `onConfirm` from their page. `Modal` keeps a dialog open while its save runs, so it cannot be opened again
with the values from before that save and write them back. The handler of its main button or its `action` returns that save
(`mutateAsync`, which takes the same callbacks as `mutate`): Modal waits for any promise it returns. A save started inside
the dialog, such as a removal in its form, passes its `isPending` as `isSaving`. A handler that also sits on a button outside
a dialog catches the failure there, as nothing waits for it and the save's toast already says it (`PlanEventPage`).

What must happen after a save is a callback given to `mutate()` or `mutateAsync()`, which runs only while the part that
called it is drawn. When the refresh after the save takes that part off the screen (`SendSurveyDialog`: a sent survey closes
its editor), await `mutateAsync` and act after it.

## The cache on the device

The dashboard's cache is kept in IndexedDB for at most a day, for one member, and removed when they sign out. So loaded data must
survive a structured clone: no functions.

## Adding a page

1. The address: a route folder with its Dutch name in `src/app/dashboard/`, whose `page.jsx` re-exports the page in one
   line, and a constant in `src/lib/urls/build<Subject>Urls.js`. A detail of one thing is a page with `?id=`, and gets
   an entry in `DETAILS` of `e2e/addresses.spec.js`, the test that opens every address, on a row that test makes
   (`e2e/makeRows.js`). A page whose address picks a part (`&deel=`, `?stap=`) keeps the list of those parts as one
   exported constant in its urls file (`MEMBER_TABS`), and `PARTS` of that test names each: its first test compares
   the two, and takes every list a urls file exports for such a list. A list the page keeps of its own steps or tabs
   follows that constant.
2. The menu: the page in its module's `pages` in `MODULES` (`src/lib/dashboardModules.js`). A detail is not in the menu;
   an address whose screen belongs under a page of the menu goes in that page's `otherUrls`.
3. The loader, its query and the saves in the file of their topic in `data/`. Reuse a query that exists for the data.
4. Loading ahead: its constant and its query in `PAGE_PREFETCHES` (`pageQueries.ts`), or in that file's header why not.
5. The page: `pages/<Name>Page/<Name>Page.jsx` with `'use client'`, inside `DashboardPage`, without a story
   (`components.md`, "Stories"); a stylesheet, listed in `dashboardStyles.js`, only when it has styles of its own.
   `NotificationsPage` is the smallest page.
6. Open it as a member who may edit, one who may only read, and one without access.
