---
name: new-dashboard-page
description: Adds a page to the dashboard step by step — its route folder, its place in the menu, its loader and query, the page in the DashboardPage frame, its saves and its stylesheet — so it is built like every other dashboard page. Use when adding a page or a detail (?id=) to the dashboard, or when the user says nieuwe pagina in het dashboard, dashboardpagina, nieuw scherm in Beheer/Leden/Geld/Evenementen/Inhoud/Berichten/Jij.
---

# A new dashboard page

How a dashboard page is built (the loader, the query, the frame, the cache) is in `.claude/rules/dashboard-pages.md`;
where each file goes is in `.claude/rules/placing-code.md`. This skill is the order of work. Notifications is the
example: `src/app/dashboard/meldingen/page.tsx` for the page and the frame, `src/app/dashboard/_data/notifications.ts`
for the loader, its query and a save on `useSave`.

1. **The address and the names.** The route folder is the address, in Dutch (`src/app/dashboard/leden/bans/`);
   everything inside it is English (`BansPage`): `readable-code.md` ("Language") and `scss.md` (rule 2). A detail of
   one thing is a page with `?id=` (`leden/lid/?id=15`), because the site is a static export.
2. **Its place in the menu.** A page of a module goes in that module's `pages` in `MODULES`
   (`src/lib/dashboardModules.ts`): its Dutch label, its icon, its url, and `shows` when not everyone with access to the
   module sees it. A detail is not in the menu; an address that belongs under a page of the menu (the plan form under
   "Concepten") goes in that page's `otherUrls`. The database decides who may read the data (RLS); the menu only
   decides what is offered.
3. **The loader and its query**, in the module's `_data/`, in the file of their subject (a new file only for a new
   subject), **and the page**, as `dashboard-pages.md` says. Reuse a query another page already has for the same data:
   the cache then shares it.
4. **The saves**, each a `useSave` in the file of its subject, as `dashboard-pages.md` says.
5. **The stylesheet**, only when the page has styles of its own: `scss.md`, on a wrapper as `dashboard-pages.md` says.
6. **Check.** `npm run check`, then open the page in the dev server: as a member who may edit, one who may only read,
   and one without access (the layout then says the page does not exist). Then the skill review-changes.
