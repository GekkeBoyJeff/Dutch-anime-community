---
paths:
  - src/**
---

# Placing code

Who uses a piece of code decides where it lives. With one rule set, a newcomer finds any file in one guess; without
it, shared loaders and parts end up "randomly" inside route folders, and the site imports from the dashboard editor.

## Where a file goes

Ask who uses it, then take the first row that fits:

| Used by | It lives in | Imported as |
| --- | --- | --- |
| pages of one module: one page, a page and its sub-pages, or the whole module (`(site)` is one module) | the nearest route folder above all of them, in `_parts/` or `_data/` (below) | `./_parts/Name`, `../_data/loadX` |
| several modules, or the site and the dashboard, and it is logic (load, save, calculate, format) | `src/lib/<verbThing>.ts` | `@/lib/…` |
| several modules, and it is a hook | `src/hooks/use<Thing>.ts`; a save hook (around `useMutation`, with its toasts) of several dashboard modules in the dashboard's own `_data/` (`useSaveCost`), because `src/hooks` may not import `notify` | `@/hooks/…`, `../_data/useX` |
| several modules, and it is UI | `src/materials/dashboard/<Name>/`, or `src/materials/components/` when the site uses it too, with a story | `@/materials/…` |

A part in `src/app` (the first row) has no story; only a component in `src/materials` has one.

**Every route folder has the same shape**, so you see at once what is an address and what a file is for:
- `page.tsx` (and `layout.tsx`), and the page's stylesheet beside it;
- `_parts/`: what the screen is made of: its parts (`.tsx`), and the hooks and helpers about the screen
  (`useDragOrder`, `useEditHistory`, `getMeHeader`);
- `_data/`: what loads or saves, and the rules about what is stored: loaders with their queries, save hooks, checks
  (`loadDossier`, `useSubmitClaim`, `pageBlocks`, `findPathProblem`);
- the folders of its sub-pages, which are addresses.

A folder starting with `_` is never an address (Next.js private folders), and `_parts/` or `_data/` only exists when
something is in it. A module folder has the same shape for what its pages share. The dashboard's own folder holds the
layout and what the whole dashboard shares (`_data/loadNotifications.ts`); Start, the page at `/dashboard/`, sits in
the route group `(start)/`, which adds nothing to the address, so it does not mix with the layout.

- **Two modules that share something cannot import each other**, so it goes to `src/lib` (or `hooks`, `materials`),
  even when only two places use it.
- **Move out only on real reuse.** Nothing goes to `lib` "because it might be reused". A file whose only user is one
  page moves next to that page, also out of `src/lib` or `src/hooks`.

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

- A page (or its module) loads and saves with `getSupabase()`, and checks `error` where it calls:
  `const { data, error } = await …; if (error) throw error;`.
- It passes plain data to components and handles their `onX` callbacks to save.
- A UI part never saves by itself: a picker (MediaPicker) gets `onPick`, a dialog or panel that asks (CostDrawer)
  `onConfirm` and `isPending`, as `dashboard-pages.md` says, and the page saves with a hook around `useMutation` in
  the nearest `_data/` above its users; when several modules share it, in the dashboard's own `_data/`
  (`useSaveCost`), because `src/hooks` may not import `notify`.
- **One place loads and shapes the data.** A loader in `src/lib` may return rows already shaped for the component that
  shows them (`EventListItem`, `RosterDay`), typed with that component's props type. Splitting loading and shaping over
  two files only adds a place to look.
- **Logic a component and a loader share goes down to `src/lib`**: `findPlace` (which dashboard page an address belongs
  to) is data logic over the module list, so it lives in `src/lib/dashboardModules.ts` and DashboardMenu imports it.

## Names of files

- A file is named after the one thing it exports or does: `loadEvents.ts`, `getStanding.ts`, `MoneyList.tsx`.
- Never `utils`, `helpers`, `common`, `misc`, `view`, `data`, `manager`, `service`, or a bare noun that says nothing
  about what is inside: `navigation.ts` held the module list, so it is `dashboardModules.ts`.
- **No helper for what the language already does:** `toSorted`, `filter`, `Intl.DateTimeFormat` and
  `Intl.NumberFormat` inline. No `groupBy.ts`, `plural.ts`, `capitalize.ts` or `formatDate.ts`.

## Before you create or move a file

1. Who imports it? `grep -rn "<Name>'" src`.
2. Take the row above. If the answer is "one page", it does not go to `lib`, `hooks` or `materials`.
3. Moving is separate from rewriting: move first (TypeScript checks every import), change logic in another step
   (the skill compare-before-after).
4. Afterwards `grep -rn "from '@/app/" src` finds nothing, and `npm run check` is clean.
