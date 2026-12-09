---
paths:
  - src/**
---

# Placing code

Who uses a piece of code decides where it lives. With one rule set, a newcomer finds any file in one guess; without
it, shared loaders and parts end up "randomly" inside route folders, and the site imports from the dashboard editor.

## While the code is being moved

The rules describe the shape the code is moving to; most of it does not have that shape yet. "Status" at the top of
`.claude/plans/restructure-dashboard.md` lists the modules that have it and the shared files that exist (`useSave.ts`,
`formatDates.ts`, `formatEuros.ts`, `downloadFile.ts`). Until a module is listed, a change in it keeps the module's
own shape: a new part or save goes beside the others and is written like them, and nothing is moved or rewritten in
passing. Converting a module is a change of its own, of the whole module.

## Where a file goes

Ask who uses it, then take the first row that fits:

| Used by | It lives in | Imported as |
| --- | --- | --- |
| one module: one page of it or several (`(site)` is one module, and so is each app under Apps) | that module's folder: a part of a screen in `_parts/`, loading and saving in `_data/` (below) | a relative path: `./_parts/Name` from the module's first page, `../_parts/Name` from a page one folder down; a part reaches its data as `../_data/notes` |
| several modules, or the site and the dashboard, and it is logic (load, save, calculate, format) | `src/lib/<verbThing>.ts` | `@/lib/…` |
| several modules, and it is a hook | `src/hooks/use<Thing>.ts`; a save of several dashboard modules in the dashboard's own `_data/` (`costs.ts`), because `src/hooks` may not import `notify` | `@/hooks/…`, `../_data/costs` |
| several modules, and it is UI | `src/materials/dashboard/<Name>/`, or `src/materials/components/` when the site uses it too, with a story | `@/materials/…` |

A part in `src/app` (the first row) has no story; only a component in `src/materials` has one.

**A module folder has one shape, and a route folder below it is only an address.**
- The module folder (`src/app/dashboard/geld/`) holds its first page with that page's stylesheet (`costs.scss`), the
  stylesheet its pages share (`money.scss`), and two private folders:
  - `_parts/`: what the module's screens are made of: their parts (`.tsx`), and the hooks and helpers about a screen
    (`useDragOrder`, `useEditHistory`, `getMeHeader`). One flat list.
  - `_data/`: what the module loads and saves, and the rules about what is stored (`pageBlocks`, `findPathProblem`).
    One flat list; which files the `_data/` of a dashboard module holds is in `dashboard-pages.md`.
- Every route folder below it holds `page.tsx` and, when the page has styles of its own, its stylesheet
  (`claims.scss`). Nothing else.

The first folder of the address is the module, so a file is found without knowing which page uses it, and it does not
move when a second page starts to use it. Which page shows a part is read from the page's imports. A name carries its
domain word, because `_parts/` holds the parts of every page of the module: `SurveySettingsDialog`, never
`SettingsDialog`.

A folder starting with `_` is never an address (Next.js private folders), and `_parts/` or `_data/` only exists when
something is in it. The dashboard's own folder has the same shape: the layout, and `_data/` for what the whole
dashboard shares (`notifications.ts`, `useSave.ts`); Start, the page at `/dashboard/`, sits in the route group
`(start)/`, which adds nothing to the address, so it does not mix with the layout.

- **Two modules that share something cannot import each other**, so it goes to `src/lib` (or `hooks`, `materials`),
  even when only two places use it.
- **Move out only on real reuse.** Nothing goes to `lib` "because it might be reused". A file whose only users are in
  one module moves into that module's `_parts/` or `_data/`, also out of `src/lib` or `src/hooks`.

## A part places, a component draws

A part in `_parts/` is one section of one screen: it picks components from `src/materials`, gives them their data, and
holds that screen's state and handlers. Its styles place those components (a grid, a gap, an order). When a part needs
markup and style rules of its own to draw something (a row with a face and a tag, a list of labels and values, a bar
with a search field), take the first that fits:

1. A component draws it: use it (the skill component-docs lists them).
2. A component nearly draws it, and a second place needs the same: add it to the component (`components.md`, "Before
   adding a prop"). With one place, go on.
3. Something else already draws it by hand. A page or part of another module: make it one component in
   `src/materials`, with a story, and use it in both. A part of this module: one part in `_parts/`, used by both.
4. Nothing like it exists: it stays in the part. A one-off (the roles matrix, the busiest-hours chart) is not a
   component, and neither is a shared part that only fills a component with data (`TicketRows` fills DataTable).

No tool checks step 3: look through the module's `_parts/` and the stylesheets before drawing, and the review of a
change looks again.

## Imports

- **Never import `@/app/…`.** A page never imports another page; a component never imports a page. `npm run check`
  fails on it (ESLint `no-restricted-imports` on `@/app/**`, with a message that says what to do). A relative path that
  climbs into another module (`../dashboard/…` from `(site)`) is the same mistake in disguise; the rule cannot see it,
  so check it by eye.
- **Imports flow one way:** `src/app` → `src/materials` → `src/hooks` / `src/lib`. `src/lib` never imports a component
  or a function from `src/materials`; it may import a component's props type (`import type`, which never runs in the
  browser), so a loader can return its data in the shape that component shows.
- **No barrel files** (`index.ts` that re-exports): import the file that defines the thing.
- **`import/order`**: packages first, then `@/…`, then `./…`, each group alphabetical, and a page's own stylesheet last.

## The page loads, the component shows

- A module loads and saves with `getSupabase()`, in its `_data/`. A query or RPC ends in `.throwOnError()`: a database
  error is thrown where it happens, so `data` is `null` only where the query asks for a row that may not exist
  (`.maybeSingle()`): `const { data } = await getSupabase().from('incomes').select('*').throwOnError();`. No
  `if (error) throw error` by hand; only a call the client gives no `.throwOnError()` for checks its `error` where it
  calls.
- A page passes plain data to components and handles their `onX` callbacks to save.
- A UI part never saves by itself: a picker (MediaPicker) gets `onPick`, a dialog or panel that asks (CostDrawer)
  `onConfirm` and `isPending`, as `dashboard-pages.md` says, and the page saves with a save from its module's
  `_data/`; when several modules share it, from the dashboard's own `_data/` (`costs.ts`), because `src/hooks` may not
  import `notify`.
- **One place loads and shapes the data.** A loader in `src/lib` may return rows already shaped for the component that
  shows them (`EventListItem`, `RosterDay`), typed with that component's props type. Splitting loading and shaping over
  two files only adds a place to look.
- **Logic a component and a loader share goes down to `src/lib`**: `findPlace` (which dashboard page an address belongs
  to) is data logic over the module list, so it lives in `src/lib/dashboardModules.ts` and DashboardMenu imports it.

## Names of files

- A file is named after the one thing it exports or does: `loadEvents.ts`, `getStanding.ts`, `MoneyList.tsx`. A file
  in a dashboard module's `_data/` is named after its subject (`notes.ts`), because it holds that subject's loader,
  query and saves (`dashboard-pages.md`).
- Never `utils`, `helpers`, `common`, `misc`, `view`, `data`, `queries`, `mutations`, `api`, `manager`, `service`, or
  a bare noun that says nothing about what is inside: `navigation.ts` held the module list, so it is
  `dashboardModules.ts`. A subject in `_data/` is not such a noun: the folder says it loads and saves, the name says
  what.
- **A call that works the same wherever it stands is written inline:** `toSorted`, `filter`, a plural, a capital. No
  `groupBy.ts`, `plural.ts` or `capitalize.ts`.
- **A call whose options must be the same wherever it shows is written once, as a function in `src/lib`:** how a date
  reads and in which time zone (`formatDates.ts`), how an amount reads (`formatEuros.ts`), how a file is downloaded
  (`downloadFile.ts`). Nothing else in `src` builds an `Intl.DateTimeFormat` or a currency format; a count
  (`new Intl.NumberFormat('nl-NL')`) and the number in an amount field are written where they stand.

## Before you create or move a file

1. Does it exist already? For UI, look in `src/materials` (the skill component-docs) and in the module's `_parts/`;
   for loading or saving, in the module's `_data/` file of that subject; for logic, in `src/lib`.
2. Who imports it? `grep -rn "<Name>'" src`.
3. Take the row above. If the answer is "one module", it does not go to `lib`, `hooks` or `materials`.
4. Moving is separate from rewriting: move first (TypeScript checks every import), change logic in another step
   (the skill compare-before-after).
5. Afterwards `grep -rn "from '@/app/" src` finds nothing, and `npm run check` is clean.
