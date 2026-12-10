# Restructure the dashboard: smaller, and one shape everywhere

Written on 9 December 2026. This file is the record of what is changed and why. It lives in the repository as
`.claude/plans/restructure-dashboard.md`.

**Status.** Each phase adds a line here when it is merged. Until Phase 4 was done, `placing-code.md` pointed at this
list ("While the code is being moved"); that section is gone now that every module has the shape.

- **Continued in `.claude/plans/move-to-materials-and-data.md`** (from 10 December 2026): every file gets one fixed
  place by what it is and what it is about, instead of by who uses it. D1 (the module as the unit in `src/app`), D5 and
  phases 6 to 8 continue there; D2, D3, D4 and D6 hold.
- The rules were changed on 9 December 2026 (section 4, column "now").
- Phase 1: measured, and not chosen by the owner (D7). Nothing was installed; one key and one prop per line stay.
- Phase 2: `src/app/dashboard/_data/useSave.ts`, `src/app/dashboard/_data/notifications.ts` (the example in the new
  shape), `src/lib/downloadFile.ts`, `src/lib/formatEuros.ts`, `src/lib/formatDates.ts` (which replaces
  `src/lib/formatWhen.ts` and the date formats of `loadMoney.ts`); the 17 `<Suspense>` wrappers are gone. The owner
  chose Dutch time for every date, one time format ("09:07") and one "Vandaag / Gisteren" (D4).
- Modules in the new shape: Leden (Phase 3), Beheer, Berichten, Jij, Geld, Start, Apps, the dashboard's own folder,
  Evenementen, Inhoud, the site (`(site)`), the survey page (`e`) and Pictionary (Phase 4, done); the layout's own loads
  followed in Phase 5. Beheer: 18 files in 9 folders → 13 in 6, 2,108 lines → 1,938. Berichten: 18 files in 7 folders →
  12 in 5, 1,772 lines → 1,549. Jij: 30 files in 15 folders → 23 in 8, 2,829 lines → 2,609. Geld: 38 files in 17 folders
  → 27 in 8, 3,819 lines → 3,366. Evenementen: 66 files in 17 folders → 45 in 10, 10,499 lines → 9,671; `useSave`'s
  `success` also reads what the save returned (a sign-up's place on the list). Inhoud: 64 files in 17 folders → 53 in
  10, 14,748 lines → 14,259. The site's four parts moved into `(site)/_parts/` (`DragLabel` as `PreviewDragLabel`), the
  preview's loaders into `(site)/_data/loadPreview.ts` and the survey page's into `e/_data/loadSurveyFill.ts`; the
  site's parts keep `'use client'`, because the site's pages are drawn by the build; the parts of `e` and Pictionary
  lost theirs.
- Phase 5, one page per branch. Start: its five loaders left the page for `(start)/_data/start.ts`, and it loads
  through `startQuery` inside `DashboardPage`. Start loads again every time it opens (`refetchOnMount: 'always'`),
  because the saves of the other modules refresh only their own data, as it did before. "Mee naar huis" on a con day
  saves through `useTickTakeHomeItem`, so its ticks live in the cache instead of in the card.
  Enquêtes: `inhoud/_data/surveys.ts` loads and saves everything of the three survey pages and their parts, and each
  page stands in `DashboardPage`. The survey page holds the header and the dialogs its buttons open ("Voorbeeld",
  "Versturen", "Exporteren", "Sluiten"); `SurveyEditor` and `SurveyResults` draw the rest, the results with their own
  query. The answers to one question are `OpenAnswerList`, with an infinite query for "Meer laden".
  The page editor: `sitePageQuery` in `inhoud/_data/sitePages.ts` loads the page with the one `OPEN_STATUSES`; the
  editor reads the member from `useDashboard().own`, so `loadContentViewer` is gone. The editor keeps its own bar, pale
  shape and error outside `DashboardPage`, and starts its draft from the loaded page, again after every step. The query
  loads once per opening (`staleTime: 'static'`) and is forgotten when the editor closes (`gcTime: 0`), so a draft
  never starts from an older load. `EventField` reads `eventChoicesQuery`, which now also holds each event's slug and
  status. The editor's autosave and its four steps still call Supabase in the page (section 8).
  The layout: `dashboardQuery` (`_data/dashboard.ts`) loads who is signed in and their map once (`staleTime: 'static'`);
  the search is `SearchDialog` in the layout file, with `searchResultsQuery` under what was typed, only while it is
  open, so an older answer no longer shows over a newer one. The menu counts were queries already; the effect that marks
  them to load again on another page stays. With that, the paragraph in `dashboard-pages.md` about pages that still load
  in an effect is gone.
  The header helpers: `DashboardPage` exports `DashboardPageHeader`, the header as a page gives it, and every
  `get…Header` returns it (`getStartHeader`, `getMeHeader`, `getTicketHeader`, `getSurveyHeader`,
  `getOpenAnswersHeader`, `getPostHeader`, and new: `getEventHeader`, `getPlanHeader`, `getConSurveyHeader`,
  `getDossierHeader`, `getOwnClaimHeader`, `getClaimHeader`, `getEventCostsHeader`); a page's buttons built from its own
  state stand beside the spread. Left as they are, for the owner: "Meenemen" (two props on the loaded con), "Mijn
  blokken" (one), and buttons that only wait for the data ("Jij › Gegevens", "Inhoud › Pagina's", a post); the rule
  gives no threshold, so a line in `dashboard-pages.md` ("two or more header props, or one that is more than the data
  having loaded") would settle it. `ConSurvey`'s `buildSurveyTag` does the job of `getSurveyStatusTag`
  (`src/lib/surveyStatus.ts`) from an `isOpen` its loader works out. The rest of Phase 5 is done.

## 1. Why

The dashboard (`src/app/dashboard`) holds 334 files, 55,081 lines and 109 folders for 48 pages. It grew faster than it
can be followed. The owner's questions were:

- Is keeping everything in the route folder the right structure, if the price is duplication?
- Is the code DRY, and are shared components actually in `src/materials`?
- Is logic written by hand where a package or the framework already does it?
- Are hooks and Next.js used the way they are meant to be, for a dashboard?
- How much smaller can it get while it looks and works the same?

## 2. What the research found

File, folder and occurrence counts were counted in the code. Library behaviour was read in the documentation that
ships with the installed packages. Shares of lines come from a script that sorts every line into a kind, so they are
close, not exact. Everything called "about" is an estimate.

### Where the lines are

| Part of the dashboard | Files | Lines |
| --- | --- | --- |
| Inhoud (the page editor is about 8,000 of it) | 64 | 14,846 |
| Evenementen | 66 | 10,657 |
| Apps (Pictionary) | 48 | 10,359 |
| Leden, Geld, Start, Jij, Beheer, Berichten | 144 | 17,926 |
| The layout and what the dashboard shares | 12 | 1,293 |

By kind of file: 135 files in 37 `_data/` folders (11,857 lines), 112 files in 23 `_parts/` folders (22,267 lines),
48 pages and 38 stylesheets.

What the lines of a page are made of:

| | Share of the lines in pages |
| --- | --- |
| a single prop on its own line | 13% |
| a line holding only brackets | 15% |
| blank lines | 11% |
| imports | 7% |
| comments | 6% |
| everything else (the logic, the markup and the types) | 48% |

### The answers

| Question | Answer | Evidence |
| --- | --- | --- |
| Is it copy-paste? | No. | 0.6% of the lines repeat literally. |
| Is it DRY? | Not in shape. The same shape is written again and again under different names. | 62 save hooks (3,748 lines) all do the same three things: save, show a toast, load again. `if (error) throw error` is written about 130 times. 87 hand-written type aliases restate the generated database types (`programme_items` nine times). The dashboard builds 67 date formats in 43 files; across `src` there are 38 different sets of options, and about two thirds set no time zone. |
| Are shared components in `src/materials`? | The frame of every page is. What is inside the cards often is not. | 25 of the 26 components in `src/materials/dashboard` are used. But pages and parts hold 681 plain HTML elements against 1,033 components, with 474 style rules of their own. The same row (face, name, sub line, tag) is built by hand in 12 places, a filter bar with a search field in 15. |
| Is the route folder the right unit? | No. The module is. | 80 of the 97 parts have one importer, so every route folder is an island and nobody sees that six islands built the same row. A part has to move when a second page starts using it. Data already belongs to the module: a save loads the whole domain again (`['events']` 23 times, `['money']` 12 times). |
| Is logic reinvented where a package exists? | Hardly. | Modal, Menu, the form controls and the carousel already sit on Base UI and embla. Two features of installed packages are unused: `.throwOnError()` in the Supabase client and the generated `Tables<>` types. `QueryData`, which types what a query returns, is used in 4 places. A form library, a page-builder library, a drag library and a gesture library were each judged to add more code than they remove. |
| Are hooks used well? | Yes. | 138 `useState`, 42 `useEffect`, 19 `useCallback`. No effect derives state or copies props. The only wrong ones are 8 effects that load data, in 6 files that were already known to be behind. Shared hooks for dialog state, filters or drafts would each save about one line per use. |
| Is Next.js used as intended? | Mostly, within what a static export allows. | Next calls its project structure "unopinionated" and lists private folders inside `app` as one supported way (`node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`). `loading.js` does not work in a static export (`03-api-reference/03-file-conventions/loading.md`). A layout cannot pass data to its pages (`layout.md`), so a layout per module would save 33 lines in Jij and nothing in Geld. Next already splits the code per route. One thing is done 17 times that is needed once: a `<Suspense>` around a page that reads the address. |
| Did TanStack Query make it smaller? | Not yet. | Since it came in, the dashboard went from 219 to 334 files (a mail page was added in the same days). The cause is not the library but the shape chosen around it: one file per save. |

### What "much smaller" can honestly be

Structure and reuse remove about 15% of the lines. A formatter removes roughly another 10%. The number of folders drops
by 38% and the number of files by about 20%. What remains is the features themselves: Dutch wording, rules per
audience, forms. Getting below that means removing features, which this plan does not do.

## 3. The decisions

Each decision names the cause it removes and the rule that changes, so the old shape does not grow back.

### D1. The module is the unit, a route folder is only an address

Today every route folder has its own `_parts/` and `_data/`. From now on a module has one of each, at its root, and a
route folder below it holds only `page.tsx` and that page's stylesheet.

```
leden/                                     today 34 files in 13 folders, then 27 in 8
  page.tsx  members.scss
  bans/page.tsx
  lid/page.tsx  dossier.scss
  logboek/page.tsx
  tickets/page.tsx
  tickets/ticket/page.tsx  ticket.scss
  _parts/  BanDialog  LinkDialog  LinksTab  MemberHistory  MemberList  MemberOverviewTab  NotesTab
           RevokeWarnDialog  TicketRows  WarnDialog
  _data/   bans.ts  dossier.ts  links.ts  log.ts  members.ts  notes.ts  tickets.ts  warns.ts
```

Why: a file is found by knowing the module, without knowing which page uses it, and a part's file never moves when a
second page starts using it. All parts of a module sit in one list, so a second version of the same thing is seen. The
code stays inside `src/app`: moving it to a folder of its own would add 48 files that only point at it.

What it does not do:

- Moving parts changes no line of code. It removes folders and makes files findable; the smaller file count comes
  from D2.
- A part's styles stay where `scss.md` puts them: in the stylesheet of the page that shows it, or in the module's
  stylesheet when several pages show it. So styles still follow the page. A page keeps its own stylesheet because Next
  splits CSS per route.

A name carries its domain word, because the folder no longer says which page it is for. A part that lacks one gets it
when it moves, as a step of its own: `History` becomes `MemberHistory`, `RevokeDialog` becomes `RevokeWarnDialog`,
`SettingsDialog` becomes `SurveySettingsDialog`. Its CSS classes do not change. Each app under Apps is a module of its
own (`apps/pictionary/`). The public site (`(site)`) and the survey page (`e`) get the same shape; that moves six
parts.

### D2. One helper for every save, one file per subject

A save becomes a few lines instead of a file:

```ts
export const useRemoveNote = () => useSave({
	save: (noteId: number) => getSupabase().rpc('remove_member_note', { target_note: noteId }).throwOnError(),
	success: 'Notitie verwijderd.',
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
```

- `useSave` is one file, `src/app/dashboard/_data/useSave.ts`, about 30 lines around `useMutation`. `success` and
  `failure` are a text, or a function of what was saved or of the error. `refresh` lists the query keys that load
  again; the save stays pending until they have.
- A save that does more (a switch that moves at once, an answer put straight into the cache, loading again after a
  failure too) keeps `useMutation`. That is 7 to 10 of the 62.
- A module's `_data/` has one file per subject, named after the noun its exports share: `notes.ts` holds `useAddNote`
  and `useRemoveNote`. A list and one item of it share a file: `tickets.ts` holds `ticketsQuery()` and
  `ticketQuery()`. A loader, its query and the saves on what it loads sit together. A check or calculation about what
  is stored keeps a file named after what it does (`findPathProblem.ts`).
- A query or RPC ends in `.throwOnError()`. The installed types confirm that the answer is then never an error
  (`node_modules/@supabase/postgrest-js`, `PostgrestBuilder`); `data` is `null` only where the query asks for a row
  that may not exist (`.maybeSingle()`).

The appendix lists every data file of today and the file it goes into.

Why a helper of our own and not TanStack's global callbacks with `meta`: typing `meta` needs `interface Register`
(TanStack's TypeScript guide), and this project's ESLint forbids `interface`. A toast text could not be a typed
function of what was saved, and the toast would live in the layout, far from the save.

### D3. Types come from the database

The generated file (`src/types/database.types.ts`) already exports `Tables<>` and `Enums<>`; they are used nowhere.

- A row is `Tables<'incomes'>` where it is used. A named alias stays only where it has one owner and many importers.
- What a `select` with joined tables returns is `QueryData<typeof query>` from the Supabase client (used in 4 places
  today), instead of a type that describes the same columns by hand.
- A type is written by hand only for a shape the database does not have: what a loader hands to a component, named and
  exported. A private type that only restates a function's own `return` goes.

One limit, found in the generated file: the result of an RPC is typed as never `null` in any column, also where the
database can return `null`. So reads are not moved into RPCs to save code.

### D4. A call that must be the same everywhere is written once

`placing-code.md` forbids a helper "for what the language already does", and names `formatDate.ts` as an example. That
produced the 67 date formats, three versions of "Vandaag / Gisteren", and `EUROS.format(x / 100)` 44 times. The rule
becomes:

- A call that works the same wherever it stands is written inline: `toSorted`, `filter`, a plural, a capital.
- A call whose options must be the same wherever it shows is written once, as a function: how a date reads and in
  which time zone, how an amount reads, how a file is downloaded.

The date functions grow from what exists: `src/lib/formatWhen.ts` (three formats and "Vandaag / Gisteren") and the
formats in `src/lib/loadMoney.ts` become one `src/lib/formatDates.ts`. Functions, not format constants, so the
`new Date(value)` and the `.replace('.', '')` after it are written once too. Amounts get `formatEuros(cents)`.

Decided in Phase 2: every date shows Dutch time, every time reads "09:07", one `formatWhen` writes "Vandaag 09:07 /
Gisteren / 5 mrt / 5 mrt 2025" everywhere, and of two shapes that differed only in "mrt" or "maart" after a weekday the
short one stays ("do 5 mrt", "donderdag 5 mrt"). Every event runs on Dutch time whatever the device's time zone, so the
date and time fields of a form read and save in Dutch time too (`parseDutchDateTime`, `getDutchDay`), and so do a
con's days, a survey's closing moment and the day number in a date tile.

The owner decided one thing here: whether every date shows Dutch time. Today about two thirds of the formats follow
the viewer's own time zone and one third the Dutch one, so someone abroad sees two clocks. The recommendation is Dutch
time everywhere, because every event is in the Netherlands. This is the one place where Phases 1 to 6 can change what
is on screen, and only for a device that is not on Dutch time.

### D5. A part places, a component draws

This is the check that was missing. It is in `placing-code.md` under the heading "A part places, a component draws",
and only there. In short: a part picks components from `src/materials` and places them. When it needs markup and
styles of its own to draw something, it first uses the component that draws it; adds to a component that nearly does,
when a second place needs the same; makes one component in `src/materials` when another module already draws it by
hand, or one shared part when its own module does; and keeps it in the part only when nothing like it exists.

"Move out only on real reuse" stays. Step 3 cannot be checked by a tool; it holds through review. With D1 it becomes
easier to see, because a module's parts are one list.

What moves into `src/materials` now:

| Shape | Built by hand today | Becomes |
| --- | --- | --- |
| Row with an icon or face, title, sub line, tag | 12 places in 6 modules, and `Person.tsx` | `basics/ListItem`, with a face, a tag and a count |
| Filter bar with a search field | 15 places, 7 copies in SCSS, 11 identical search inputs | new: `dashboard/FilterBar` |
| Label with a value | 8 lists in 3 stylesheets | `components/FactList`, with a variant for amounts |
| Table with a second line or a tick box | the staff tab, the packing list | `dashboard/DataTable`, two kinds of cell |
| Search for a member and pick one | 5 copies with three behaviours | new: `dashboard/MemberPicker` |
| Number tiles in a row | 19 tiles, each in its own Column, in 7 files | new: `dashboard/NumberTiles` |
| A part that loads by itself: nothing while loading, an error with a retry | 12 parts and 7 pages | the lower half of `DashboardPage` as a component of its own; its name is chosen then |
| A list, or "nothing here" | 52 switches in 43 files | the list components show their own empty text |
| One choice as pills | 4 places | `dashboard/SegmentedControl` |
| A member's standing over time | `StandingHistory` | the existing `components/Moment`, which nothing uses yet |
| A message with a face, name and time | the ticket page | the existing `components/ChatMessage` |

The rows will look slightly different (ListItem is a card on hover, the hand-built rows have a hairline). That is shown
to the owner in screenshots before any place is converted.

### D6. Ceremony that is written once

| Today | Then | Places |
| --- | --- | --- |
| Each page that reads the address wraps itself in `<Suspense>` | No `<Suspense>` at all. Next asks for "the closest Suspense boundary" only when a page is prerendered (`03-api-reference/04-functions/use-search-params.md`), and the layout draws a page only in the browser, once it knows who is signed in. Phase 2 proved it: `npm run build` passes without any boundary in the dashboard. | 17 pages, about 160 lines |
| `'use client'` with a comment that explains it, in parts and data files too | Every dashboard `page.tsx` starts with `'use client'`; nothing it imports from the dashboard does; `src/materials` keeps its own. Next needs the directive only where the server hands over to the browser (`01-directives/use-client.md`). Four pages lack it today, two of which show a part with hooks; they get it. The rule explains it once. | the directive in about 125 files, its comment in 106 |
| A What / Why / Use header on every save | One header per subject file: the subject, who may read or change it. Each export gets one to three sentences: where on screen, what the database does beyond the call, what it returns. A file with one export keeps What / Why / Use. | 62 files |
| A comment line on every prop of a part | A part's prop gets a comment only where its name and type do not say it. A component in `src/materials` keeps one line per prop, as `components.md` says: its props are read in Storybook. | 70 comment lines in two modules alone |
| Header props computed per prop with a ternary on loaded data | One `get…Header(data)`, spread into the frame: in the page's own file (`getTicketHeader`), or in the module's `_parts/` when several pages use it (`getMeHeader`) | 37 props in 20 files |
| Six files that load in a `useEffect` | A query and the frame, as the rule already asks. This also fixes a race in the search, where an older answer can arrive last. | Start, three survey pages, the page editor, the layout |

### D7. A formatter instead of formatting by hand (the owner decides after seeing it)

There is no formatter. The rules ask for one key per line and one prop per line, written by hand, and that is 28% of
the lines in a page. Prettier with a width of 120, tabs, single quotes and `objectWrap: "collapse"` (in its
documentation since version 3.5) folds what fits on a line. An estimate, made by folding the groups that fit: the
dashboard's TypeScript 13% shorter, stories 25%, the `.editor.ts` files 33%. It would also break the lines that are
longer than 120 today (290 to 470, depending on how wide a tab counts), so the net is nearer 10%. Prettier is not
installed, so this is an estimate until Phase 1 measures it.

**Measured in Phase 1, and not chosen.** Prettier 3.10.2 on a copy of `src`, with the settings above and a tab counted
as 4: the dashboard 11.5% shorter (46,845 to 41,454 lines), all of `src` 15.1%, stories 23.8%, the `.editor.ts` files
33.5%; 648 of 699 files change; `tsc` and ESLint stay clean on the result; SCSS would grow by 205 lines. The owner
keeps one key per line for an object with more than one key. `objectWrap: "preserve"` would keep that for objects,
but Prettier puts the props of a JSX element on one line when they fit, and no option stops it, so the rules on
formatting stay as they are and the column "With the formatter" in section 6 no longer applies.

It changes no behaviour and it is not less logic; it is less scrolling. It also makes D5 pay off: an item of a
`FactList` costs four lines as data today, the same as the hand-built row it replaces.

It takes over four lines of `readable-code.md` ("Formatting") and "more than two props one per line" in `CLAUDE.md`.
Arrow-function components, `import/order` and "no intermediate JSX variables" stay with ESLint and the rules. The
generated `src/types/database.types.ts` is left out of it.

### D8. A file has one job

Some files are hard to follow because they hold several jobs, not because they are long. They are split inside their
module. This adds a few files and is worth it.

| File | Jobs in it |
| --- | --- |
| `evenementen/evenement/page.tsx` (641 lines) | Who is looking is worked out three times (tabs, buttons, ten conditions); the sign-up state twice. One `getEventAudience`, one table of tabs, one header builder bring the page to about 200 lines. |
| `evenementen/evenement/_parts/RosterTab.tsx` (529) | Three components for two audiences behind one `canEdit`. |
| `evenementen/evenement/_parts/SignUpCard.tsx` (397) | A calendar-file builder, the card and five dialogs. |
| `evenementen/evenement/_parts/AfterCon.tsx` (438) | Numbers, a hand-drawn chart and the survey flow. |
| `geld/_parts/YearOverview.tsx` (312) | Loading, the screen, a dialog that saves, and a print copy. |
| `(start)/_parts/ConDay.tsx` (800), `LeadersStart.tsx` (612), `(start)/page.tsx` (703) | Five cards, three builders and formatters; two start pages in one file; five loaders inside the page. |
| `src/lib/loadMoney.ts` (447) | Two loaders among 20 exports. |

## 4. What changes in the rules

The rules that are decided were changed first, on the owner's instruction, so every later session builds to them. They
ran ahead of the code until Phase 4 was done. `placing-code.md` said so under "While the code is being moved": until a
module was listed under "Status" above, a change in it kept the module's own shape, and converting it was a change of
its own. That section went when the last module was converted. What is not yet decided or proven changes with its phase.

| File | Changed now | Changes later, with its phase |
| --- | --- | --- |
| `.claude/rules/placing-code.md` | The section "While the code is being moved". The first row of "Where a file goes". "Every route folder has the same shape" becomes "A module folder has one shape". "Move out only on real reuse": a file whose users are in one module lives in that module. "The nearest `_data/` above its users" becomes "the module's `_data/`". The error check becomes `.throwOnError()`. "Names of files": a subject file is not a bare noun. "No helper for what the language already does" becomes D4. The new heading from D5. "Before you create or move a file" starts with "does it exist already?". | Phase 4: the section "While the code is being moved" goes. |
| `.claude/rules/dashboard-pages.md` | The table "The parts of a page" (loader, query, save). The subject files. `useSave`, and the existing exceptions (`useSavePushChoice`, `useScanCard`) reworded as "when `useMutation` itself"; no second paragraph. Types from the database (D3). `'use client'` and the header helper (D6). Its last sentence, about hand-built lists, becomes a pointer to D5. | Phase 2: the `useSave` example checked against the helper as built (the Supabase call it returns is awaited by the helper); a page that reads its address needs no `<Suspense>` (the build proved it). Phase 5: the paragraph about pages that still load in a `useEffect` goes. |
| `.claude/rules/readable-code.md` | "Names": a data file is named after its subject. "Comments": the header of a subject file; a part's props, with a pointer to `components.md` for a component's; `'use client'` explained in the rule instead of in each file. | Phase 1: nothing; D7 was not chosen. |
| `.claude/rules/scss.md` | "Where a stylesheet is loaded", the line "A page's own parts are styled in the page's stylesheet": a part is styled in the stylesheet of the page that shows it, or in the module's stylesheet when several pages show it. | |
| `.claude/rules/database.md` | Line 41 points to `placing-code.md` for the error check. It keeps "no helper layers", and still governs the Edge Functions, which do not change. | |
| `.claude/rules/components.md` | | Phase 7, only if the owner agrees: rule 6, Modal reports closing through `onClose`, because it has no trigger and never opens itself (about 14 adapters of five lines become one line each). |
| `.claude/agents/architecture-reviewer.md` | Question 1: "A route folder holds its page and its page-local parts" and "`'use client'` only where there is browser state" follow D1 and D6. | |
| `CLAUDE.md` | Section 2: "Where code lives" (with D4 and D5 in a line each), "Names and comments", "Dashboard pages". | Phase 1: nothing; D7 was not chosen. |
| `README.md` | "Where things are": the shape of a module folder. "Rules": the plans in `.claude/plans/`. "How do I add a page to the dashboard", step 3. | Phase 1: nothing; D7 was not chosen. |
| `.claude/skills/new-dashboard-page/SKILL.md` | Steps 3 and 4 follow D2. Notifications is named as the example for the page and the frame only. | Phase 2: `_data/notifications.ts` becomes the example for the data too, when that file exists. |

The texts themselves are in the rule files and are not repeated here.

## 5. The work, in phases

Every phase is its own branch and pull request, started by the owner with `/commit-and-merge`. Merging subject files
creates more than six new files per module, because new files replace old ones; the total goes down.

**Done first: this plan and the rules.** This file, and the rule changes in the column "now" of section 4.

**Phase 1. The formatter: measure, then decide (D7).** Installing Prettier as a development package needs the owner's
approval at that moment. Then the whole of `src` is formatted into a temporary folder, the lines are counted, and three
files are shown before and after. If the owner says yes: the configuration (with the tab width and the file left out),
`npm run format`, a check in `npm run check`, one commit for all files, and the rule text. If no: this phase ends, and
nothing else depends on it.

**Phase 2. The foundations, before any module changes.** `useSave`, and `_data/notifications.ts` as the example the
skill points at. `src/lib/formatDates.ts` and `formatEuros`, after the owner's answer on the time zone; every date and
amount in `src` goes through them. `downloadFile` in `src/lib` (it exists in `berichten/_data/openAttachment.ts` and is
rebuilt in five places). The 17 `<Suspense>` wrappers gone, proven by `npm run build`; if the build refuses, the
wrappers stay and the rule is not written. (Done: the build needs no boundary at all, see D6.) `formatEuros` covers
every amount in euros; a count (`new Intl.NumberFormat('nl-NL')`) and the number in an amount field (AmountPicker,
PostSettings) stay where they are, because they are not an amount in euros and changing them would change the screen;
`placing-code.md` says so.

**Phase 3. Leden as the example.** Leden in its new shape: parts and data moved first (a pure move), then renamed
where a name lacks its domain word, then the saves on `useSave`, queries on `.throwOnError()`, types from the
database, `'use client'` only in pages, the lighter comments. Then the real numbers for Leden are put beside the
estimates of section 6, and the estimate for the rest is corrected.

**Phase 4. The other modules, each converted once**, smallest first: Beheer, Berichten, Jij, Geld, Start and the
dashboard's own folder, Evenementen, Inhoud, then `(site)` and `e`. Pictionary only loses `'use client'` where it is
not needed. After the last module the section "While the code is being moved" in `placing-code.md` goes.

**Phase 5. Loading the same way everywhere (D6).** The six files that load in an effect get a query and the frame, one
page per change. Enquêtes gets its data file. The header helpers.

**Phase 6. One source for what exists twice.** The two log pages: one loader with one sentence builder (eight actions
are written out twice). The two "to arrange" lists of a con: one `buildConTasks` in `src/lib/loadConvention.ts`; they
disagree today (another icon, another count), so the owner picks the wording. The event's costs are loaded by two
loaders; one stays. The copy of `toArticle` in the preview goes.

**Phase 7. Reusable shapes into `src/materials` (D5), one branch per shape.** The component first, with its story
(`/component-docs` before, `/write-stories` with it), then the places that use it.

**Phase 8. One job per file (D8).**

## 6. Expected result

Estimates, except the column "today".

**Measured in Phase 3, Leden:** 34 files → 27 and 13 folders → 8 (the estimate of D1), 4,213 lines → 3,781 (−10.3%); its
data files 1,281 → 990 lines (−23%), its parts 1,533 → 1,436. That is in line with the estimate for the whole
dashboard after Phase 4 (about −9%), so the estimate for the other modules stays as it is.

| | Today | After Phase 4 | After Phase 8 | With the formatter |
| --- | --- | --- | --- | --- |
| Folders in the dashboard | 109 | 68 | 68 | 68 |
| Files in `_data/` | 135 | about 68 | about 68 | about 68 |
| Files in the dashboard | 334 | about 270 | about 270 | about 270 |
| Lines in the dashboard | 55,081 | about 50,000 | about 47,000 | about 42,500 |

How the 8,000 lines are made up: saves 3,000; types 550; error checks 500; `'use client'` and its comment 450;
comments 500; shapes into `materials` 2,000 (the least certain figure: it is carried over from two modules);
Suspense, loading, dates, costs, thin files 1,000. Phase 7 adds four components to `src/materials` (twelve files), and
Phase 8 adds about as many files to the dashboard as Phases 6 and 7 remove.

## 7. How each phase is checked

1. `node -v` (26), then `npm run check`, and the whole output is read. Every phase also runs `npm run build`, because
   `'use client'` and `<Suspense>` only fail there.
2. Phases 1 to 6 must not change what is on screen, with the one exception named in D4.
   - Phase 1: a build before and after; the files in `out/_next/static/chunks` must be the same, or each difference is
     explained.
   - Phases 2 to 6: every page of the module is opened in a dev server of its own on another port, on the test
     project, as a member who may edit. Each save is run once; that writes to the test project, so the owner is asked
     at that moment.
3. Phases 7 and 8: the skill compare-before-after (computed styles and screenshots before and after), with every
   difference explained. After a visible change the skill `/ui-review` shows the changed components in Storybook.
4. Every phase goes through the skill review-changes; every "must" and "should" is fixed or put to the owner.

## 8. Not in this plan

- Removing components that nothing uses. They stay; two of them are put to use (`Moment`, `ChatMessage`).
- The inside of the page editor: shared field fragments in the `.editor.ts` files, one validation rule per field; and
  its autosave and four steps (send, publish, approve, send back), which still call Supabase in `pagina/page.tsx`. Once
  those are saves in `sitePages.ts` that put the saved version into the cache (as `useSavePost` does), the editor's
  draft can be a draft over the query, and its copy of the loaded page, `applyLoadedPage`, `staleTime: 'static'` and
  `gcTime: 0` go. It needs a plan of its own.
- Pictionary's inside.
- Other packages: Tiptap for the post text, the search on Base UI, the receipt photo through the phone's camera.
- Removing features.

Found on the way, for the owner to decide separately:

- There is no `error.tsx`. A crash while a page renders has no boundary; one `src/app/dashboard/error.tsx` would show
  it inside the panel with the menu intact.
- Every dashboard page has the same `<title>`. Next announces a navigation to a screen reader only when the title
  changes, so navigation is never announced.
- Every story repeats its component's meaning sentence as a description (141 of 141): the same sentence in two places.
- Linking a Ko-fi name and the balance on 1 January could each be one `upsert` on their primary key, which would remove
  `hasLink`, `hasStartBalance` and a query of the year overview; the update grants (`member_id`, `start_balance_cents`)
  probably need widening for that, so it is a migration of its own.
- Apps has no data, so it draws its own `DashboardHeader` (with `modules`) instead of the frame, because
  `DashboardPage` requires a `query`: one sentence in `dashboard-pages.md`, or `query` made optional.
- One receipt upload is written twice (`dashboard/_data/costs.ts`, `jij/_data/ownClaims.ts`), the result of
  `survey_results()` is typed by hand three times, and Start loads the claims to pay its own way beside Geld's
  `claims.ts`: for Phase 6.
- Three saves are written with `useMutation` only because they load again after a failure too (taking an offered spot,
  choosing blocks, moving a programme part). If `useSave` loaded again in `onSettled` instead of `onSuccess`, they
  would be `useSave` calls; every other save would then also load again after a failure (one request more). A change
  to "The cache" in `dashboard-pages.md`, for the owner.
- Three switches that save by themselves are the same skeleton (`jij/_data/push.ts`, `evenementen/_data/packing.ts`,
  `(start)/_data/start.ts`): show the change in `onMutate`, put it back with a toast in `onError`, load again after the
  last one. A `useSaveSwitch` beside `useSave` would make each about ten lines; a change to "The cache" in
  `dashboard-pages.md`, for the owner.
- `queryClient.fetchQuery` is deprecated in the installed TanStack Query ("Use queryClient.query(options) instead",
  `node_modules/@tanstack/query-core/src/queryClient.ts`). New code uses `client.query`; eight loaders still call
  `fetchQuery` (`eventCosts.ts`, `scan.ts`, `event.ts`, `posts.ts`, `media.ts` twice, `incomes.ts`, `costsOfYear.ts`),
  and so does the `Use:` line of `src/lib/loadMoney.ts`: a one-word change each, in a change of its own.
- Inhoud: `PostRow` and `PostChange` are names for `Tables<'posts'>` and `TablesUpdate<'posts'>`
  with three importers; `QuestionList`, `QuestionDialog`, `QuestionBars`, `TypedField` and `ImageField` could carry
  `Survey` and `Block`; `MediaPicker` uploads by itself, while `placing-code.md` names it as a part that never saves.
- For Phase 6: `getFirstName` in `inhoud/_data/sitePages.ts` does the job of `getFirstName` in `src/lib/loadMoney.ts`;
  `PartProps` and `toPartProps` (`sitePages.ts`) describe the menu bar and footer, whose `PartId`, `toPartBlock` and
  `PageContent` live in `inhoud/_data/pageBlocks.ts`.
- The page editor covers the frame (`position: fixed`) and draws its own bar, loading and error, but is not in
  `fullScreenUrls`, the exception `dashboard-pages.md` names: list it there (the layout then drops the search and the
  offline line behind it), or widen that sentence to the page editor.
- Pictionary still loads in effects (the events, an anime's description from AniList, its catalog, the pictures of
  `useWikiPictures`), while `dashboard-pages.md` now says no page does; its inside is outside this plan (section 8).
  Convert it, or name it as the exception in the rule.
- The site: the preview fills its blocks with a copy of the loop in `fillPageBlocks` (`loadPage.ts`), one place for
  Phase 6; and the preview's `content_people` lookup has no error check, so a failure shows "Verwijderd lid" instead
  of a retry (Phase 6, with `toArticle`). `FrameMessage` and `EditorMessage` are written on both sides of the frame
  (`SitePreview.tsx` and `Preview.tsx`); shared, they would go to `src/lib`. `voorbeeld/Preview.scss` is named after a
  part, not its class.
- Two rule sentences the code already follows but no rule says: where `'use client'` stands outside the dashboard (in
  `(site)`, on the part a server page shows that runs in the browser), and that a save outside `useSave` that turns
  its error into text on screen checks `error` itself (the survey page, `ConDay`). For the owner.
- The search decides whether to offer "Warn geven aan …" by comparing a Dutch button text; it can decide from the
  member's standing and the access instead.
- The ban and warn dialogs of a dossier draw the same ticket block by hand (`BanDialog`, `WarnDialog`): one part in
  Leden's `_parts/` for both, with D5.
- Calendar sums that still use the device's clock (`getFullYear`, `getDay`, `new Date(y, m, d)`): "this year" in Geld
  and Jij, the start of the week for the tickets count, the start of the month on Start, Pictionary, the site's weekly
  evenings (`WeeklyEventTabs`), `EventTimeline` and the weekly repeat in `loadEvents.ts` (which runs in the build, on a
  server in UTC). On a device in the Netherlands they are right; elsewhere a day or a year can slip at its edges.

## 9. What was considered and not chosen

| Idea | Why not |
| --- | --- |
| Code out of `src/app` into feature folders, with route files that only point | 48 extra files and a fourth layer, for what private folders already give. |
| A layout per module | A layout cannot pass data to its pages; the header already comes from the module list. |
| `loading.tsx`, `error.tsx` with `useSuspenseQuery` instead of the frame | `loading.js` is not supported in a static export; both replace the whole page, header included; `useSuspenseQuery` has no `enabled` or `placeholderData`, which 10 queries use. |
| One stylesheet per module | Three modules would get a file of 1,200 to 2,400 lines, and CSS would no longer be split per route. |
| The React Compiler | It removes no existing code by itself, and needs a new package. |
| Shared hooks for dialog state, filters, drafts, the id in the address | Each saves about one line per use. |
| TanStack Form, React form actions | About eight more lines per field than today. |
| A page-builder library, a drag library, a gesture library, a search library | Each replaces less than it asks, or is no longer maintained. |
| Reads moved into database views or RPCs | A function per screen that restates what RLS already decides, each with a migration and a test, and worse types. |

## Appendix. Every data file, and where it goes

A proposal per module; it is confirmed when the module is converted. File names are given without their folder.

| Module | New file | Holds what is today in |
| --- | --- | --- |
| The dashboard | `useSave.ts` | new |
| | `dashboard.ts` | `loadDashboard` (named after what its exports share, not `access.ts`, which Beheer has for the access table) |
| | `menuCounts.ts` | `loadMenuCounts` |
| | `notifications.ts` | `loadNotifications`, `useMarkNotificationsRead` |
| | `searchResults.ts` | `loadSearchResults` |
| | `costs.ts` | `useSaveCost`, `useRemoveCost` |
| Start | `leadersStart.ts` | `loadLeadersStart` |
| | `start.ts` | the five loaders that are inside `(start)/page.tsx` today (Phase 5) |
| Beheer | `access.ts` | `loadAccessCells`, `loadAffectedMembers`, `useSaveAccess` |
| | `internalRoles.ts` | `loadInternalRoles`, `searchMembersWithAccount`, `useGiveRole`, `useRemoveRole` |
| | `auditLog.ts` | `loadAuditLog` |
| Berichten | `forms.ts` | `loadForms`, `useDeleteForm`, `useMarkFormRead` |
| | `messages.ts` | `toAnswerItem`, `useChangeMessage`, `useSendReply`: what a form and a mail conversation share (built so in Phase 4) |
| | `mail.ts` | `loadMail`, `useMarkMailRead` |
| | `mailboxes.ts` | `loadMailboxes`, `useAssignMailbox` |
| | `openAttachment.ts` | itself; its `downloadFile` moves to `src/lib` in Phase 2 |
| Evenementen | `event.ts` | `loadEventDetails`, `usePublishEvent`, `useDeleteEvent` |
| | `hosts.ts` | `searchHosts` |
| | `staff.ts` | `toStaffRow`, `useAddStaff`, `useRemoveStaff` |
| | `signups.ts` | `useSignUp`, `useCancelSignup`, `useTakeOfferedSpot` |
| | `programme.ts` | `useSaveProgrammeItem`, `useMoveProgrammeItem`, `useRemoveProgrammeItem` |
| | `roster.ts` | `useAssignToBlock`, `useReopenRoster`, `useChooseBlocks`, `useRequestWithdrawal`, `useDecideWithdrawal` (asking out of blocks is about the roster, not about signing up for the event) |
| | `eventCosts.ts` | `loadEventCosts`, `loadEventCostsTab` |
| | `afterCon.ts` | `loadAfterCon`, `loadConSurvey`, `loadSurveyToSend`, `useCreateConSurvey`, `useSendConSurvey` |
| | `packing.ts` | `useAddPackingItem`, `useRemovePackingItem`, `useTickPackingItem` |
| | `eventDraft.ts` | `loadEventDraft`, `useSaveEventDraft` |
| | `scan.ts` | `loadScanCount`, `useScanCard` |
| Geld | `costsOfYear.ts` | `loadCostsOfYear`, and `loadMoneyEventCosts` until Phase 6 leaves one loader for an event's costs |
| | `getCostGroup.ts` | itself: a calculation, named after what it does |
| | `claims.ts` | `loadClaims`, `loadClaim`, `loadReceiptUrl`, `useApproveClaim`, `usePayClaims`, `useRejectClaim` |
| | `incomes.ts` | `loadIncomes`, `searchMoneyMembers`, `useLinkKofiName`, `useRemoveIncome`, `useSaveIncome` |
| | `yearOverview.ts` | `loadYearOverview`, `useSaveStartBalance` |
| Inhoud | `sitePages.ts` | `loadSitePages`, `useAddSitePage`, `useRemoveSitePage` |
| | `findPathProblem.ts` | itself |
| | `media.ts` | `loadMedia`, `loadMediaWithEvents`, `useUploadMedia`, `useSaveMedia`, `useRemoveMedia`; also `getMediaUrl` and what an upload may be |
| | `siteLinks.ts` | `loadSiteLinks` |
| | `contentPeople.ts` | `loadContentPeople`, `loadWebDeveloperName` |
| | `eventChoices.ts` | `loadEventChoices` |
| | `pageBlocks.ts` | itself |
| | `posts.ts` | `loadPosts`, `loadPost`, `useAddPost`, `useSavePost`, `usePostAutosave`, `usePublishPost` |
| | `thanks.ts` | `loadThanks`, `loadStaff` |
| | `surveys.ts` | what the three survey pages and their parts load and save by themselves today (Phase 5) |
| Jij | `ownEvents.ts` | `loadMyEvents` |
| | `ownClaims.ts` | `loadOwnClaims`, `loadOwnClaim`, `loadClaimForm`, `useSubmitClaim` |
| | `ownDetails.ts` | `loadOwnDetails`, `useSaveOwnDetails` |
| | `account.ts` | `useDeleteAccount`, `useDownloadOwnData` |
| | `push.ts` | `loadPushChoices`, `useSavePushChoice`, `useSubscribeToPush` |
| Leden | `members.ts` | `loadMembers`, `searchMembers` |
| | `tickets.ts` | `loadTickets`, `loadTicket` |
| | `bans.ts` | `loadBans`, `useBanMember` |
| | `dossier.ts` | `loadDossier` |
| | `notes.ts` | `useAddNote`, `useRemoveNote` |
| | `links.ts` | `useAddLink`, `useRemoveLink`, and `linkKinds` from `_parts/` |
| | `warns.ts` | `useGiveWarn`, `useRevokeWarn` (`useBanMember` went into `bans.ts`, beside the list it changes) |
| | `log.ts` | `loadLog` |
| Pictionary | 14 files | unchanged: calculations without saves, each named after what it does |
