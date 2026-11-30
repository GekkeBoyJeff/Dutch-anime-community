---
name: placing-code
description: Decides where a file belongs in this Next.js project (src/app routes, a module folder, src/lib, src/hooks or src/materials) and how it is imported, so a junior finds any code in one guess. Use when creating a new file, a loader, helper, hook or shared part; when moving or splitting code; when one page needs something another page has; or when the user asks "waar hoort dit", "waar staat", "structuur", "helper", "gedeeld", "random in site", or complains that code is hard to find.
paths:
  - src/app/**
  - src/lib/**
  - src/hooks/**
---

# Placing code

The owner's complaint was that nobody understood the structure: shared loaders and parts sat "randomly" inside route
folders (the site even imported from the dashboard editor). One rule set fixes that.

The import rule is checked by `npm run check`, through one ESLint rule (`no-restricted-imports` on `@/app/**`). It
fails with a message that says what to do. These rules replace CLAUDE.md's older "src/lib only when three places need
it": two modules sharing something cannot import each other, so it goes to `src/lib`.

## Where a file goes

Ask who uses it, then pick the first row that fits:

| Used by | It lives in | Imported as |
| --- | --- | --- |
| one page only | that page's folder: `src/app/<route>/<Name>.tsx` | `./Name` |
| several pages of one module (all under `dashboard/evenementen/`, or all of `(site)`) | the module folder: `src/app/dashboard/evenementen/<Name>.tsx` | `../Name` |
| several modules, or the site and the dashboard, and it is logic (load, save, calculate, format) | `src/lib/<verbThing>.ts` | `@/lib/…` |
| several modules, and it is a hook | `src/hooks/use<Thing>.ts` | `@/hooks/…` |
| several modules, and it is UI | `src/materials/dashboard/<Name>/` (or `materials/components/` if the site uses it too), with a story | `@/materials/…` |

Things to keep in mind:
- **Never import `@/app/…`.** A page does not import another page. `npm run check` catches it (one ESLint rule).
  A relative path that climbs into another module (`../dashboard/…` from `(site)`) is the same mistake in disguise:
  the rule cannot see it, so check it by eye.
- **Imports flow one way**: `src/app` → `src/materials` → `src/hooks` / `src/lib`. A component never imports a page.
  `src/lib` never imports a component or a function from `src/materials`. It may import a component's props type
  (`import type`, which does not run in the browser).
- **One place loads and shapes the data.** A loader in `src/lib` may return rows already shaped for the component that
  shows them (`EventListItem`, `RosterDay`), typed with that component's props type. Splitting loading and shaping over
  two files only adds a place to look.
- **Logic a component and a loader share goes down to `src/lib`.** For example, `findPlace` (which page of the
  dashboard an address belongs to) is data logic over the module list, so it lives in `src/lib/dashboardModules.ts`
  and DashboardMenu imports it from there.
- **Move out only on real reuse.** Nothing goes to `lib` "because it might be reused". A file whose only user is one
  page moves next to that page, also out of `src/lib` or `src/hooks`.
- **No helper for what the language does** (`toSorted`, `Intl.DateTimeFormat`), and no barrel `index.ts`.

## The page loads, the component shows

- A page (or its module) loads and saves with `getSupabase()`, checking `error` where it calls:
  `const { data, error } = await …; if (error) throw error;`.
- It passes plain data to components, and handles `onX` callbacks to save.
- A UI part that saves by itself today (CostDrawer, MediaPicker) gets `onSave`/`onPick`. The saving moves to the page,
  or to `src/lib/save<Thing>.ts` when several pages share it.

## Names of files

- A file is named after the one thing it exports: `loadEvents.ts`, `getStanding.ts`, `MoneyList.tsx`.
- Never `utils`, `helpers`, `common`, `data`, `service`, or a bare noun like `navigation.ts` (it held the module list:
  `dashboardModules.ts`).

## Before you create or move a file

1. Who imports it? `grep -rn "<Name>'" src`.
2. Pick the row above. If the answer is "one page", it does not go to `lib`, `hooks` or `materials`.
3. Moving is separate from rewriting: move first (TypeScript checks every import), change logic in another step.
4. Afterwards: `grep -rn "from '@/app/" src` finds nothing, and `npm run check` is clean.
