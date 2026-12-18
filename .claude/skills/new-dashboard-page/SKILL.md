---
name: new-dashboard-page
description: Adds a page to the dashboard step by step — its route folder, its place in the menu, its loader and query, the page in the DashboardPage frame, its saves and its stylesheet — so it is built like every other dashboard page. Use when adding a page or a detail (?id=) to the dashboard, or when the user says nieuwe pagina in het dashboard, dashboardpagina, nieuw scherm in Beheer/Leden/Geld/Evenementen/Inhoud/Berichten/Jij.
---

# A new dashboard page

How a dashboard page is built (the loader, the query, the frame, the cache) is in `.claude/rules/dashboard-pages.md`;
where each file goes is in `.claude/rules/placing-code.md`. This skill is the order of work.

1. **The subject, the address and the names.** The subject is one word of "The subjects" in `placing-code.md`
   (`members`); the route folder is the address, in Dutch (`src/app/dashboard/leden/bans/`); everything else is
   English (`BansPage`): `readable-code.md` ("Language") and `scss.md`. A detail of one thing is a page with
   `?id=` (`leden/lid/?id=15`), because the site is a static export.
2. **Its place in the menu.** The page's address is a constant in its subject's url file
   (`src/lib/urls/build<Subject>Urls.ts`), beside the builder of its detail when it has one. A
   page of a module goes in that module's `pages` in `MODULES` (`src/lib/dashboardModules.ts`): its Dutch label, its
   icon, its url from that file, and `shows` when not everyone with access to the module sees it. A detail is not in
   the menu; an address that belongs under a page of the menu (the plan form under "Concepten") goes in that page's
   `otherUrls`. The database decides who may read the data (RLS); the menu only decides what is offered.
3. **The loader and its query**, in `src/modules/<subject>/data/`, in the file of their topic (a new file only for a new
   topic). Reuse a query another page already has for the same data: the cache then shares it. Add the page's address
   to `PAGE_PREFETCHES` in `src/modules/dashboard/data/pageQueries.ts`, with the query and arguments the page passes to `DashboardPage`,
   so a link to it fetches its data ahead (or say in that file's header why it is left out).
4. **The page**: `src/modules/<subject>/pages/<Name>Page/<Name>Page.tsx` with `'use client'`, inside
   `DashboardPage`, as `dashboard-pages.md` says; its route file `page.tsx` is one line that re-exports it.
5. **The saves**, each a `useSave` in the file of its topic, as `dashboard-pages.md` says.
6. **The stylesheet**, only when the page has styles of its own: `<Name>Page.scss` in its folder, listed in
   `dashboardStyles.ts` (`scss.md`), on a wrapper as `dashboard-pages.md` says.
7. **The story**: the page with its requests answered through `parameters.msw`, in the dashboard's frame
   (`dashboardFrame: true`), and one story per state it draws (`components.md`, "Stories"). Run `/component-docs` and
   `/write-stories` first (`AGENTS.md`).
8. **Check.** Its story (`npx vitest run --project stories <Name>Page`), then open the page in the dev server: as a member
   who may edit, one who may only read, and one without access (the layout then says the page does not exist). Then
   `npm run check`, just before the commit.
