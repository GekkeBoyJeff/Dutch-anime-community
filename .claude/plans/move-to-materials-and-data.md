# Every file in one fixed place: data in `src/data`, every screen in `src/materials`

This file is the plan for the next restructuring of `src`, and the record of how far it has come. It is written for a
session that has not seen the conversation in which it was decided: everything it needs is here or in a file this plan
names. The research behind it is summarised in section 1; the owner keeps the full report outside the repository. The
plan was reviewed by the architecture-reviewer agent before the owner approved it; its findings are worked in.

**Status.** Each sub-phase adds a line here when its branch is merged. `placing-code.md` ("While the code is being
moved") points at this list.

- Phase 0, 10 December 2026: proven. A dashboard route of one line (`export { default } from …`) with a `'use client'`
  page component that reads `?id=` through `useSearchParams`, without `<Suspense>`, builds and works signed in on the
  built site (`out/`). Nothing stayed.
- Phase 1: the rules, skills and documents of section 5 in the target shape; `notify` in `src/lib/notify.ts`; `useSave`
  in `src/data/useSave.ts`; both Supabase clients in `src/data/supabase.ts` (no `'use client'`); the materials ban on
  Supabase points at `@/data/supabase`.
- Phase 2: the survey page is `/enquete/` (`src/app/enquete/`); `send_survey()` writes `/enquete/?id=` into its
  notifications (`20261210110000_change_survey_address.sql`, its pgTAP checks with it); `public/.htaccess` sends an old
  `/e/?id=` on to `/enquete/` (301).
- Phase 3, part 1: a picture fades in once it has loaded (`Media`, `data-loading`); one that is already complete shows
  at once, and nothing is hidden before the page wakes up. A face (`Avatar`) loads and decodes at once (`isInstant`), so
  it never blinks on another page.
- Phase 3, part 2: `DashboardPage` has a root of its own (`.dashboard-page`, `display: contents`); it shows the shape of
  a page (`Skeleton`) when the first load takes longer than 0.3 s, and what comes under its header enters softly (0.2 s,
  `opacity` and a 4 px `translate`, nothing left once it has played). The one page rule on a child of a page wrapper
  (`members.scss`, "Meer laden") follows the new root.
- Phase 3, part 3 (in Phase 9): fetching ahead. A link to a dashboard page asks for that page's data when the pointer
  rests on it (0.1 s) or it gets the focus (`Interactive` through `hooks/usePagePrefetch.ts`, provided by the layout);
  `src/data/pageQueries.ts` maps each address to the query the page passes to its frame. The page editor (it forgets
  its page when it closes) is left out.
- Phase 9, item 5 (the owner chose it): `own` carries `isOyabun` and `isWebDeveloper`, worked out once by the viewer's
  loader; Beheer, Inhoud and a dossier's notes read them instead of the rank and the roles. Edit access already had one
  answer, `hasEditAccess(modules, …)` over `my_access`, so `own` carries no second copy of it; the dashboard's loaders
  already take the member's id from `own`.
- Phase 9, item 6 (the owner chose two lists instead of four): Evenementen keeps its full `eventsQuery`; every other
  screen narrows one light list, `eventChoicesQuery` (`['events', 'choices']`, with kind and photo now), with `select`:
  Inhoud's choices, Geld (`moneyEventsQuery`, also through `client.query` in the loaders of Inkomsten, an event's costs,
  own claims and the leaders' Start) and Pictionary's cons, which no longer loads the full list in an effect.
- Phase 9, item 7 (the owner chose "fully apart"): Start has no bundle of its own any more. Its frame combines the
  queries that decide its shape (`useStartFrame`: the coming events, the member's cons, today's scans) with
  `lib/combineQueries.ts`; the card and status, "Te doen", "Nieuw voor jou" and the leaders' block each read their
  subject's query (`ownCardQuery`, `paidClaimsQuery`, `newModuleKeysQuery`, and for LeadersStart the queries of Leden,
  Geld, Berichten, Inhoud and Evenementen), so Start shares the cache with the other pages and their saves keep it
  current; the claim saves also refresh the member's own claims.
- Phase 9, item 8 (the owner chose it): the menu's counts no longer load again on every page change; each refreshes
  with its subject's saves, as before, and every minute while the tab is in view (`refetchInterval`).
- Phase 9, item 10 (the owner chose the root layout): one QueryClient for every page (`src/app/QueryCacheProvider.tsx`,
  defaults in `src/data/createQueryClient.ts`); who goes, filling in a survey and the editors' preview load through
  queries. The dashboard keeps a cache of its own inside it, so its member data goes with it when someone signs out.
  Sign-in keeps its effect: it follows the session and sends the member on, which is no load.
- Phase 9, Pictionary: every load is a query in `src/data/pictionary/` (catalog, characters and hints combined by
  `useAnimeCatalogAndHints`, an anime's description, the wiki's pictures), all `offlineFirst` so the device's and the
  service worker's copies answer without a network; the stack (`useAnimeStack`) and the round (`usePictionaryRound`)
  are hooks of their own; `formatRoundOutcome.ts` in `lib/pictionary`. Nothing in the dashboard loads in an effect any
  more.
- Phase 10: "While the code is being moved" is gone from `placing-code.md`, and with it every exception that pointed
  at it (dashboard-pages, components, readable-code, scss, CLAUDE.md, the README, the skill new-dashboard-page and the
  reviewer agent); the rules' `paths:` no longer name old folders (`dashboard-pages.md` keeps the dashboard's layout);
  no `_parts/` or `_data/` is left, nothing imports `@/app/`, and outside `src/data` only an `import type` and a
  comment name Supabase.
- Phase 11.1: Storybook explains the framework: "Start here", "For designers" (the colorsets, type and widths drawn
  live from the code with the real Card, Button and Title) and "For developers" 1–5 in `src/stories/`; each page
  explains with an example and links to its rule. The README's "How do I…" steps moved to "3. Adding things" (the
  owner's choice); the README keeps a summary with links. `placing-code.md` has a row for `src/stories/`.
- Phase 4a: 26 whole files moved to their place (appendix A, "Shared files": the loaders and helpers that move as one
  file, all of the dashboard's own `_data/`, `useHotkey`, `createCardScene`). Phase 4b does the splits and merges
  (`loadEvents`, `loadConvention`, `loadMoney`, the block loaders, `whoGoes`), the build-time functions of `siteEvents`
  and `sitePosts`, and the ESLint rows.
- Phase 4b: `src/lib/loadMoney.ts`, `loadEvents.ts` and `loadConvention.ts` split by export (data to
  `src/data/money|events/`, functions and labels to `src/lib/money|events/` and `formatDates.ts`); the event and post
  block loaders merged into `src/data/events/eventBlocks.ts` and `src/data/content/postBlocks.ts`; `loadWhoGoes` into
  `src/data/events/whoGoes.ts` with the hook beside it in `useWhoGoes.ts`; the site's event and news routes read through
  `loadPublishedEvents` and `loadPublishedPosts`. ESLint: `src/lib`, `src/hooks` and the tiers import `src/data` only as
  types. `useWhoGoes` lost its `'use client'` (a hook never has it) and imports `loadWhoGoes` beside it; the Supabase
  client stays a dynamic import. Copied local aliases became `Tables<>`/`Enums<>` from the generated types.
- Phase 5, `leden`: its data in `src/data/members/`, its parts in `src/materials/dashboard/members/<Name>/`, its six
  pages as `MembersPage`, `BansPage`, `DossierPage`, `MemberLogPage` (was `LogPage`), `TicketsPage`, `TicketPage` there,
  each route one line; `members.scss` in the subject folder, the dossier's and the ticket's stylesheets in their page
  folders. Every Leden page loads the same CSS rules as before (compared rule by rule with the test site).
- Phase 5, `beheer`: its data in `src/data/access/`, the member search of "Rol geven" split off into
  `src/data/members/memberSearches.ts`; its parts and its pages `RolesPage` (the plan said `AccessPage`; the page is
  "Rollen"), `InternalRolesPage` and `AuditLogPage` in `src/materials/dashboard/access/`, each route one line;
  "Koppelingen" stays a route that renders `PlaceholderPage`. CSS per page equal to the test site.
- Phase 5, `berichten`: its data in `src/data/messages/`, `useMarkReadOnOpen` in `src/hooks/` (it takes the save as an
  argument), `Conversation`, `Inbox` and the pages `FormsPage`, `MailPage` and `MailboxesPage` in
  `src/materials/dashboard/messages/`, each route one line. CSS per page equal to the test site.
- Phase 5, branches 1 and 5 together (one subject, `notifications`): the bell's `NotificationsPanel` left `layout.tsx`
  for `src/materials/dashboard/notifications/NotificationsPanel/`, unchanged but for its comment becoming the file's
  header, with a sentence on who holds it; "Meldingen" is `NotificationsPage` there, its route one line. The panel keeps
  its classes in `layout.scss` until Phase 8 gives it its own. CSS of the dashboard pages equal to the test site.
- Phase 5, `jij`: its data in `src/data/me/`, `getMeHeader` in `src/lib/me/`, its parts and its pages `OwnOverviewPage`,
  `OwnDetailsPage`, `NotificationSettingsPage` (was `PushChoicesPage`), `OwnClaimsPage`, `OwnClaimPage` and
  `NewClaimPage` in `src/materials/dashboard/me/`, each page's own stylesheet in its folder; each route one line. CSS
  per page equal to the test site.
- Phase 5, `geld`: its claims and incomes joined `src/data/money/claims.ts` and `incomes.ts` (their headers carry both
  sources' facts), its member search (`moneyMemberSearchQuery`) went to `src/data/members/memberSearches.ts`,
  `costsOfYear` and `yearOverview` to `src/data/money/`, `getCostGroup` to `src/lib/money/`, `formatSignedEuros` is the
  second export of `src/lib/formatEuros.ts`; its parts and its pages `CostsPage`, `ClaimsPage`, `ClaimPage`,
  `EventMoneyPage` (was `EventCostsPage`), `IncomesPage` and `YearOverviewPage` in `src/materials/dashboard/money/`,
  each page's own stylesheet in its folder; each route one line. CSS per page equal to the test site.
- Phase 5, `evenementen`: its data in `src/data/events/` (`event.ts` still beside `events.ts`, to merge in Phase 6); "Na
  afloop" split into `src/data/events/afterCon.ts` and the con's survey `src/data/surveys/conSurvey.ts`; the staff and
  host search to `src/data/members/memberSearches.ts`; `ConSurvey` to `src/materials/dashboard/surveys/`; its parts and
  its pages `EventsPage`, `OwnSignupsPage` (was `SignupsPage`), `DraftEventsPage`, `EventPage`, `PackingPage`,
  `OwnBlocksPage` (was `MyBlocksPage`), `PlanEventPage` and `BadgeScanPage` in `src/materials/dashboard/events/`, each
  page's own stylesheet in its folder; each route one line. CSS per page equal to the test site.
- Phase 5, `inhoud`: its data in `src/data/content/`, `eventChoices` in `src/data/events/`, the surveys in
  `src/data/surveys/`; `siteLinks` split into `loadSiteLinks` (`src/data/content/siteLinks.ts`) and `findSiteLinks`
  (`src/lib/content/`); `pageBlocks`, `findPathProblem` and `findClickedField` in `src/lib/content/`, which ESLint now
  lets use the block list (2.4); `getSiteHost` is the second export of `src/lib/buildSiteUrl.ts`; `useDragOrder` and
  `useEditHistory` in `src/hooks/`; its parts and its pages `SitePagesPage`, `PageEditorPage`, `PostsPage`, `PostPage`
  and `MediaPage` in `src/materials/dashboard/content/`, the survey parts and `SurveysPage`, `SurveyPage` and
  `SurveyAnswersPage` (was `OpenAnswersPage`) in `src/materials/dashboard/surveys/`; each route one line. The page
  editor's draft save and its three step functions are plain functions in `src/data/content/sitePages.ts` (the same
  requests; Phase 6 makes them saves), because a subject's page may not call Supabase. CSS per page equal to the test
  site.
- Phase 5, `(start)`: its data in `src/data/start/`, `ConDay`, `LeadersStart`, `StartCards` and `StartPage` (its
  stylesheet beside it) in `src/materials/dashboard/start/`; the route one line. CSS equal to the test site.
- Phase 5, `apps`: the catalog and the hints split by what each part is (`src/data/pictionary/animeCatalog.ts` and
  `animeHints.ts`; `src/lib/pictionary/readAnimeCatalog.ts` and `findAnimeHints.ts`); the other loaders in
  `src/data/pictionary/`, the game's plain functions in `src/lib/pictionary/`, `isKeyTaken` in `src/lib/`, its hooks in
  `src/hooks/pictionary/` and `useSwipeGesture` in `src/hooks/`; `AppCard` and `AppsPage` in
  `src/materials/dashboard/apps/`, the game's parts and `PictionaryPage` and `PictionaryScreenPage` (was
  `PublicScreenPage`) in `src/materials/dashboard/pictionary/`, `pictionary.scss` (both pages import it) in the subject
  folder and the screen page's own stylesheet beside it; each route one line; `scripts/buildPictionaryCatalog.mjs`
  imports `drawableTags.ts` by its relative path, as plain Node needs. CSS per page equal to the test site.
- Phase 5, `(site)`: `loadPage` is `src/data/content/livePage.ts`, `buildPageFrame` `src/data/content/pageFrame.ts`,
  `loadPreview` `src/data/content/preview.ts`, `buildNavigation` `src/lib/content/buildNavigation.ts`, `loadTeamFaces`
  joined `src/data/members/team.ts`; `PageBlocks`, `ConnectedEvent`, `SignIn` (with `SignIn.scss`), `Preview` (with
  `Preview.scss`) and `PreviewDragLabel` in `src/materials/site/`, their stylesheets imported by the routes `login` and
  `voorbeeld`; the routes keep their bodies. The site's screens called Supabase themselves, which `src/materials/site`
  may not: the session calls are plain functions in the new `src/data/me/session.ts`, and the preview's loads
  (`loadPageFills`, `loadPreviewFrame`) are in `preview.ts`, making the same requests; Phase 6 turns them into queries
  and saves. CSS per page, and the text and pictures of the built pages, equal to the test site.
- Phase 5, `enquete`: `loadSurveyFill` is `src/data/surveys/surveyFill.ts`, with the page's two RPCs beside it as
  `submitSurveyResponse` and `removeOwnSurveyResponse` (the same calls, because a site screen may not call Supabase);
  `SurveyFill` (its stylesheet beside it, imported by the route) and `SurveyQuestionStep` (was `QuestionStep`) in
  `src/materials/site/`; the route keeps its body. CSS equal to the test site.
- Phase 5, `account-verwijderd`: the page is `src/materials/site/AccountDeletedPage/` with its stylesheet beside it; the
  route imports the stylesheet and re-exports the page; its sign-out is `signOutOnThisDevice` in
  `src/data/me/session.ts` (the same call). CSS, text and pictures equal to the test site. Every file of Phase 5 has its
  place.
- Phase 5 ends with the ESLint rows of 2.4, step 6, which the owner approved on 10 December 2026: `src/data` uses a
  component or a hook only as a type (`src/data/content` and `src/data/events` also the block list and the `*.editor.ts`
  files), and a subject's page or part, a content block or a site screen never imports a `…Page` (`DashboardPage` and
  `PlaceholderPage` are frames). Tried on sample files.
- Phase 6, `members`: the two hand-written `if (error) throw error` (`logPeople.ts`, `team.ts`) end in
  `.throwOnError()`; the nine columns every list of members reads are `MEMBER_ROW_COLUMNS` in `members.ts`, which the
  list, "Met warn" and the global search build on; `team.ts` names the rank as `Enums<'member_rank'>`. Its keys already
  start with `members`, its searches keep their last result, and none of its screens calls Supabase.
- Phase 6, `access`: its keys start with their subject (`['access', 'cells']`, `['access', 'internal-roles']`,
  `['access', 'log']`, were under `'manage'`), and its three saves refresh `['access']`, the same three queries as
  before. Its calls already ended in `.throwOnError()`.
- Phase 6, `messages` and `notifications`: nothing to change; their keys start with their subject and every call ends in
  `.throwOnError()` (the attachment's Edge Function reads its own `error`, as `placing-code.md` allows).
- Phase 6, `me`: the viewer is `viewerQuery()` with `loadViewer`, keyed `['me', 'viewer']` (was `dashboardQuery`,
  `['dashboard']`); it keeps `staleTime: 'static'`, which `refetchQueries` skips, so "Gegevens" refreshing `['me']`
  still does not load it again. `OwnMember`, what that loader returns, moved from `src/hooks/useDashboard.ts` to
  `src/data/me/viewer.ts`. The layout's two auth calls are `followSignOut` and `signOutEverywhere` in
  `src/data/me/session.ts`, the same calls. The six hand-written error checks of `ownCard.ts` end in `.throwOnError()`.
  The own row stays four selects for four screens (the viewer, "Gegevens", the card, the account): their columns differ
  and only the viewer stays loaded; Phase 9 item 5 holds the rest.
- Phase 6, `money`: the three hand-written error checks (`moneyEvents.ts`, `moneyPeople.ts`, `supporters.ts`) end in
  `.throwOnError()`, and the two loaders that took the events with the deprecated `client.fetchQuery` use
  `client.query`, which reads and fetches the same way. `['receipts', path]` stays outside `'money'` (Phase 6 step 3).
- Phase 6, `events`: every hand-written error check (`events.ts`, `convention.ts`, `siteEvents.ts`, `whoGoes.ts`) is
  `.throwOnError()` on its call; `eventDraft.ts` keeps reading code 23505, which it handles; the three
  `client.fetchQuery` are `client.query`; the long `Database['public']…` row and enum types are `Tables<>` and
  `Enums<>`, and four private aliases of them are written where they are used; `event.ts` joined `events.ts` (a list and
  one item of it share a file). The survey's key moves with `surveys`. Two items of step 2 stay open: the event photo
  has two URL builders (`getEventPhotoUrl` in `events.ts`, one inline in `siteEvents.ts`), and one builder for both
  needs a file without React hooks, because the build's server code imports `siteEvents.ts`; and `con_staff` loads in
  `convention.ts` and in `eventDraft.ts`, which could read the con's own query, but that changes the form's loading (the
  owner decides).
- Phase 6, `surveys`: `SURVEYS_KEY` is `['surveys']` (was `['content', 'surveys']`) and a con's survey `['surveys',
  'con', eventId]` (was `['events', eventId, 'survey']`); every save about a survey refreshes all of it. Its calls
  already ended in `.throwOnError()`.
- Phase 6, `content`: the site's posts end their two calls in `.throwOnError()`, and media and posts read other queries
  with `client.query`. The page editor's five functions in `sitePages.ts` stay plain functions that return `{ data,
  error }`: the editor handles each failure itself (a line under its bar, a message per step), and a `useSave` would
  rewrite that flow, which section 10 keeps out of this plan. The same holds for the site's calls in `session.ts`,
  `preview.ts` and `surveyFill.ts`: the public site has no QueryClient, so they stay functions until Phase 9 makes the
  loads queries.
- Phase 6, `start` and `pictionary`: Start's key already starts with its subject and its calls end in `.throwOnError()`;
  `saveAnimeHints` ends in `.throwOnError()` instead of its own check. What still reads an `error` in `src/data` does so
  on purpose: `loadInPages` (a generic helper that checks each page it is given), `uploadImage` (the storage API has no
  `.throwOnError()`), the attachment's Edge Function, the code 23505 that `eventDraft.ts` handles, and the functions the
  page editor and the site read themselves.
- Phase 6, step 1 ends: the contact form's call is `submitFormMessage` in the new `src/data/messages/contactForm.ts`,
  which imports the Supabase client only when someone sends, as `useWhoGoes` does; it returns `{ data, error }` like the
  site's other sends (`surveyFill.ts`). The grep of step 4 finds Supabase outside `src/data` only in a comment and a
  type import (`src/lib/content/pageVersion.ts`). ESLint rule 4 (2.4): the owner approved it on 10 December 2026.
- Phase 6 ends with ESLint rule 4 of 2.4, which the owner approved: outside `src/data`, `@supabase/supabase-js` only as
  a type and never `@/data/supabase` (the ban joins each layer's object, so no two objects for the rule match one file,
  and one object holds what has no layer object: `src/app`, `src/types`, the design system, the service worker), and no
  global `fetch` (`no-restricted-globals`). Tried on sample files in every layer.
- Phase 7, "First name": there is one `getFirstName` (`src/lib/members/getFirstName.ts`); the page editor's helper is
  `getFirstNameOrSomeone` in `src/data/content/sitePages.ts`, which uses it and gives "iemand" when nobody is known.
- Phase 7, "A save that reloads after a failure too": `useSave` takes `refreshAfterFailure`, and the six hand-written
  `useMutation`s that loaded again after a failure (uploading media, moving and copying a survey question, taking an
  offered spot, choosing blocks, moving a programme part) are `useSave` calls; their toasts and their pending time are
  the same.
- Phase 7, "A switch that saves at once": `useSaveSwitch` in `src/data/useSave.ts` (stop the load on its way, show the
  switch, put it back with a toast after a failure, load again after the last quick switch), used by the push choices,
  the packing list and "Mee naar huis" on Start, each with its own `show`.
- Phase 7, "Filtering a loaded list": a plain function, `matchesSearch` in `src/lib/matchesSearch.ts`, instead of the
  `hooks/useListFilter` the table named: most of these filters run inside a render callback of `DashboardPage`, where
  React allows no hook, and filtering keeps no state. The fourteen searches (forms, mail, bans, tickets and one ticket,
  both logs, incomes, costs, pages, events, staff, the blocks to add, the menu's pages) use it; their empty texts and
  list keys read the same as before.
- Phase 7, "CSV": `downloadCsv` in `src/lib/downloadCsv.ts` saves rows with `;`, every cell in quotes and a byte order
  mark, as the owner chose on 10 December 2026 (Excel with Dutch settings reads them right); `formatCsvCell` moved into
  it, because nothing else uses it. The sign-up list (it used `,` without the mark) and a survey's answers export
  through it.
- Phase 7, "Dates and lists": `countDaysBetween` (Dutch calendar days; `countDaysAgo` and Start's "over 2 dagen" use it)
  and `formatDaySpan` ("za en zo", "vr t/m zo"; the event list and the planning preview use it) in `formatDates.ts`. The
  day span counts calendar days instead of rounding hours, so a con that ends late on its second evening reads "za en
  zo". Left as they are: the content timeline counts in the visitor's own calendar on purpose, the other day sums add
  days or compare moments rather than count, and only one list was then counted as joined with "en", so `formatList`
  waited for the review of all of `src` (below). "Keys
  on the window" and "The address of a detail" are put to the owner (VOORTGANG).
- Phase 7, "Filter bar": `materials/dashboard/FilterBar` (a choice, the filters with their counts, a search, one button)
  draws the 15 bars of 14 files ("Geld › Kosten" has two), and the seven SCSS copies are gone, with the audit log's
  wrapper and SegmentedControl's `--segmented-control-count-display`. One behaviour everywhere, as the owner chose: on a
  phone the search comes first at full width and the counts show; from a tablet up the filters stand left and the
  search right. So Geld, Inhoud, Berichten, Evenementen and a con's Staff tab changed on a phone, and Inhoud's lists sit
  16 px closer under the bar. Pictionary's chooser keeps its own bar: hidden on a phone, two choices after the filters,
  a smaller gap; one consumer, so FilterBar does not grow for it.
- Phase 7, "Dialog that saves and closes": Modal takes `onClose` instead of `onOpenChange` (it has no trigger, so Base UI
  only ever reports a close) and turns that report into it once; every dialog built on it takes `onClose` too, so the
  24 hand-written "not open, so close" handlers and the second name are gone. DownloadOwnData keeps `open` +
  `onOpenChange`, because it draws the button that opens it; rule 6 in `components.md` says so. `useItemDialog` is not
  built: it would only rename `useState<X>()` and `setX(undefined)`, and closing after a save stays
  `{ onSuccess: () => setX(undefined) }`. The owner left both choices to the builder.
- Phase 7, "Member search with a pick list": `materials/dashboard/MemberSearch` (the field, the found members as
  choice cards, "Niemand gevonden." or an error with a retry) and `hooks/members/useMemberSearch` (what was typed, the
  debounce, the query, the pick; each dialog hands it its query and how a row becomes a choice) in "Koppeling
  toevoegen", "Welk lid" (Ko-fi), "Rol geven" and "Staff toevoegen". All four now
  start at two letters (`MIN_SEARCH_LENGTH` in `lib/cleanSearch.ts`), say "Niemand gevonden.", and drop the pick when
  the search changes; "Staff toevoegen" got the search field's clear button. The four queries are one file,
  `data/members/memberSearches.ts`; the dossier's is `linkedMemberSearchQuery`. The host of a programme part keeps its
  own search, with the same minimum: it is an optional field whose picked name fills the field, not a choice in a
  dialog.
- Phase 7, "A part with its own query": `materials/dashboard/QueryContent` (DashboardPage's lower half, which
  DashboardPage itself now draws through it: nothing while it first loads, instead of the skeletons the table row named,
  because only DashboardPage shows a wait of its own (`components.md`, "Loading and movement"); an `InlineError` with a
  retry when that failed; `children(data)` once there is data) in MyEvents,
  NotificationsPanel, MediaPicker, SurveyResults, YearOverview, EventCosts and AfterCon; the last three draw their
  loaded data in a component of their own (`YearFigures`, `EventCostOverview`, `AfterConReport`), typed with the
  `Loaded…` type their data file writes out. Receipt and EventField show
  something while they load, MemberList and OpenAnswerList load page by page, and CostsOfYear keeps its year switch
  when loading fails: they draw those states themselves, as `dashboard-pages.md` now says.
- Phase 7, "Survey results": a survey's addresses are built by `lib/surveys/buildSurveyUrls.ts`; `survey_results()`
  is called and typed once (`loadSurveyNumbers`, `SurveyNumbers` in `data/surveys/surveys.ts`), for "Inhoud ›
  Enquêtes", a con's survey and Start; `loadQuestionResults` shapes each question's result for
  `materials/dashboard/surveys/SurveyResultCard`, which shows it on "Inhoud" and on a con's "Enquête" page; one
  `useSendSurvey` sends a survey from both, with one pair of toasts. "Wat leden willen" on Start keeps its
  own card: it shows the three most picked choices of one question under its own title.
- Phase 7, "The preview's copies": the preview's `loadPost` reads `SITE_POST_COLUMNS` plus who wrote it and hands the
  post to `toArticle` (`data/content/sitePosts.ts`) with what a draft lacks (an address, today's date, the author through
  `loadContentPeople`); `loadBlockFills` (`data/content/livePage.ts`) reads what each kind of block shows with the
  client it is given, and `fillBlock` (`lib/content/pageVersion.ts`) lays it over one block: the site leaves out a
  block that gets nothing, the preview keeps it. `loadPageFills` stays a one-line wrapper, because a site screen may
  not call the Supabase client. `getPhotoUrl` in sitePosts.ts is the Phase 6 item "media and event-photo URL builders".
- Phase 7, "The log": one `loadLogSteps(actions?)` with one sentence builder in `data/access/auditLog.ts` (not in
  `lib/access` as the table named: it turns a stored row into what is shown and needs values from `src/data`), used by
  `auditLogQuery()` and by `logQuery()` in `data/members/log.ts`, which keeps its key `['members', 'log']` so saves in
  Leden reload it; `materials/dashboard/access/AuditLogTable` draws both pages' table and empty state, with a Module
  column when the rows carry a module. A step's module is a `ModuleKey` and its label comes from `getModuleLabel` in
  `lib/dashboardModules.ts`, so the log keeps no list of modules of its own. `link_added` shows its kind on both pages
  and `survey_sent` reads "Verstuurde de enquête …" under Inhoud.
- Phase 7, "A photo picked, stored and the old one removed; a receipt upload": `data/uploadImage.ts` also holds
  `PickedImage` (the value of the event's photo field and the card banner's field), `storePickedImage` (upload a picked
  file or keep the stored path), `removeImage` (an image with its widths, its error not checked, the reason written
  once) and `uploadReceipt` (a claim's receipt or a cost's invoice into the private receipts bucket). The event photo
  keeps its own copy for "Dupliceren"; deleting an account keeps its own removal of the member's folder.
- Phase 8 setup, story data (3.2 #3, the owner chose MSW): `msw` and `msw-storybook-addon` (dev); the worker script
  in `.storybook/public` (`msw.workerDirectory`); Storybook's Supabase address is made up and every unanswered request
  to it is refused with a 500; `dashboard: true` adds a query cache per story. `MemberList` has the first stories built
  this way (loaded, empty, failed). The rules, the skills write-stories and new-dashboard-page, and 2.8 say so.
- The log's module in the database (the owner, 10 December): `audit_log.module`, a stored column generated from the
  step's action by `private.audit_action_module()`, the one list of which kind of step belongs to which module, and
  not null, so a kind of step without its line cannot be written; Leden's policy reads `module = 'members'`,
  `loadLogSteps(module?)` filters on it, and the sentence builder no longer names a module.
- Files nothing points at (the owner, 10 December): a cost's invoice goes when it is replaced or the cost is removed
  (only under `costs/`; a claim's receipt stays), and a file a failed save had just uploaded goes again (the library,
  the card banner, the event photo, an invoice): `removeImage`, `removeReceipt` in `data/uploadImage.ts`. A claim's
  receipt and Pictionary's pictures could not be removed from the browser (their bucket policies); the owner chose to
  allow it (11 December): a member removes their own receipt no claim or cost points at, whoever may change Apps a
  Pictionary picture no hint shows, so a failed claim or hint save leaves nothing, and a picture a hint stops using
  goes (`allow_removing_unused_uploads`).
- Phase 7, "A con's to-do list": `lib/events/findConTasks` (Start's detailed wording, the owner's choice) builds the
  rows of Start on a con day and of a con's "Overzicht": a withdrawal with its weekday (and when it was asked, except on
  a phone), one row per roster gap with how many are short, the name of the one thing not packed.
- Phase 7, "Keys on the window" (the owner chose to merge them): `useHotkey` keeps a stack of handlers per key, newest
  first; a handler that returns `false` ("not mine") passes the key on unblocked, and `override: true` sets older
  handlers aside. The page editor (with ⌘/Ctrl+Delete and Backspace added), the frame's relayed keys (replayed on the
  editor's window) and Pictionary's round and stack go through it. A key matches its modifiers exactly now, so an
  extra modifier (Shift+Enter in a round) no longer acts; a screen that wants one adds its chord.
- Phase 8, `site`: Preview split by job (`lib/content/previewMessages.ts` holds the messages with the editor, which
  SitePreview reads from there too; `hooks/content/useEditorEvents`, `useBlockDrag` and `useEditorMarks`;
  `usePageFills` in `data/content/preview.ts`); PreviewDragLabel its own stylesheet (`.preview-drag-label`); SurveyFill
  and SignIn split into parts in their files; SurveyQuestionStep draws its question's title (its field named by
  `useId`); the contract on every screen; stories for all eight, answered by Mock
  Service Worker, each importing its stylesheet as its route does (`scss.md`); Storybook's `siteFrame: false` for a
  screen that draws its own frame. Still for the owner: one component for the page frame AccountDeletedPage and
  SurveyFill draw by hand, Preview.scss styling SiteFrame's inner classes.
- Phase 8, `pictionary`: `SettingsDialog` → `PictionarySettingsDialog`, `FilterSheet` → `AnimeFilterSheet`;
  `pictionary.scss` split per component; the audience screen as `useReceivePublicScreen` and the view
  `PictionaryPublicScreen` (the game's side `useSendPublicScreen`); one `RoundStamp`; `usePinchZoom` a hook;
  DrawingCanvas's paper a part; `buildPictionaryUrls`; a Storybook setting `fullScreenTool`; stories for every part.
  The owner chose that the phone's hint sheet looks like the tiles beside the drawing. PictionaryPage's length waits
  for Phase 9 (noted there).
- Phase 8, `content`: the renames of appendix A; `content.scss` and the page stylesheets split per component; the
  editor's panels share `PageEditorPanel` and `PageEditorPanelGroup`; BlockIcon takes `icon`; Title has a `caption`
  size; the page editor's draft save is `usePageDraftAutosave` in `data/content/sitePages.ts`, its keys, steps and block
  commands are hooks in its file; `getPageStepTag` and `buildContentUrls` in `lib/content`; the editor-to-preview message
  typed once; stories for every part. "Wijzigingen" now fades in like the other panels. Still to do (the owner): one
  "Versies" row (two looks), uppercase in the caption Title, one autosave helper for pages and posts.
- Phase 8, `events`: the renames of appendix A; `events.scss` and the page stylesheets split per component; one
  component for what was drawn by hand several times (`forms/FieldRow`, `EventPeopleList`, `RosterNotice` as a shape,
  `PastEventList`, `MemberEventOverview`); `hooks/useBackCamera` shared by the receipt camera and the QR scanner
  (`useQrCamera`); `getSignUpState` decides the sign-up card and the page's round button; every event address through
  `lib/events/buildEventUrls.ts` (`buildEventPageUrl(id, part)`); RosterTab in a team and a staff part; stories for
  every part. Still to do: money, me and CostDrawer onto FieldRow (where their fields wrap changes: the owner first).
- Phase 8, `start`: `StartCards` became `NextShiftCard` and `EventsCard`; the task row of Start, a con's "Overzicht" and
  "Na afloop" is one `events/ConTaskList` (the con overview's look, the owner's choice; `ConTask` lives there);
  LeadersStart and ConDay their own root and stylesheet, split into parts in their files; "Jij vandaag" on FactList
  `end-value`; one name per value (`canEditEvents`, `canOpenMessages`); ConDay gets the page's moment; `isOwnDayDone`
  in `lib/events`; stories for every part.
- Phase 8, `surveys`: `SurveyOpenAnswerList`, `SurveyQuestionBars`, `SurveyQuestionDialog`, `SurveyQuestionList`
  renamed; the page stylesheets gone (no `.survey-answers` page class: the wrapper went); "Instellingen" is FactList
  `end-value` (the owner chose Geld's look); one `QuoteList`; the fill modes one list with their words
  (`lib/surveys/fillModes.ts`); the answer list a real root; stories for every page and part. SurveyPage still imports
  `content.scss` for PreviewScreen until the content subject.
- Phase 8, `money`: `ClaimReceipt`, `ClaimReceiptCard`, `RejectClaimDialog` renamed; the label/amount list drawn by hand
  in four components is FactList's new `end-value` variant (each row a label and its value at the end, a total row and a
  value tone as data on `Fact`); one `PrintHead` for both prints; the parts' stylesheets their own (`money.scss`,
  `CostsPage.scss`, `YearOverviewPage.scss` gone); the contract; ClaimsPage split in its file; stories for every page and
  part, the events of a claim written once.
- Phase 8, `me`: `MyEvents` → `OwnEvents`; the parts' rules out of the pages' stylesheets (StandingHistory,
  BannerField, DeleteAccount, ReceiptCamera); the contract on every part; DeleteAccount and ReceiptCamera split in their
  files (`useBackCamera` with `useEffectEvent`); `StandingEvent` without a label word, its running text `text`; stories
  for every page and part (prepared by a second session, checked against the components). The story member has the
  team group of an oyabun.
- Phase 8, `notifications`: the bell's panel has its own stylesheet (`.notifications-panel`, out of the layout's
  `layout.scss`), and Storybook now shows it styled; stories for "Meldingen" and the panel.
- Phase 8, `apps`: AppCard its own stylesheet (it sat under the page's `.apps`), AppsPage without wrapper or
  stylesheet; the chip modifier `is-hint` is `is-bottom-right`; stories for both.
- Phase 8, `messages`: `MessageConversation` and `MessageInbox` renamed; `messages.scss` gone (each has its own
  stylesheet, the conversation's no longer inside the inbox's); MessageInbox takes `choice`/`filters`/`search` in
  FilterBar's own types and the open conversation as `conversation` (no children); MessageConversation and
  MailboxesPage split into parts in the same file; stories for every page and part. Storybook: `dashboard:
  'web-developer'` gives a story a web developer's dashboard (the story member is built from its internal roles).
- Phase 8, `access`: `manage.scss` gone (its stack, quiet texts and icon tile became classes of the components that
  draw them; the fixed-gap stacks stay until the owner decides on Stack); every access stylesheet in
  `dashboardStyles.ts`; the dialogs have the component contract; RolesPage and InternalRolesPage split their long page
  functions into parts in the same file (`AccessTable`; `RoleHoldersCard`, `RoleOverviewCard`, `RolePanel`); stories
  for every page and dialog.
- A stack of cards (the owner's choice, 11 December): `basics/Stack`, a flex column with the grid's gap, like Columns
  with `children` and `className`, replaces the seven hand-written stacks (dossier, ticket, Start, the leaders' Start,
  survey results, an event team's overview). A lone card still fills its Column through it; the leaders' Start unwraps
  its stack columns below a desktop with `is-unwrapped`. `components.md` and `scss.md` name it beside Columns.
- Phase 8, `members`: `MemberLinkDialog`, `MemberLinksTab` and `MemberNotesTab` renamed; every component its own
  stylesheet listed in `dashboardStyles.ts` (`members.scss` gone; `MembersPage` and `DossierPage` lost their wrapper,
  which had no styles left), the ticket block of the ban and warn dialogs one `TicketReference`; every part has the
  component contract (meaning sentence, exported props type, a comment per prop); `MemberList` a real root, so
  DashboardPage animates it as one block;
  stories for every part and page, the pages answered by Mock Service Worker. Storybook: `Site/` framed like a page,
  `Site` and `Dashboard` in `storySorts`.
- The review of all of `src`, one list format and the addresses: `lib/formatList.ts` (`'nl-NL'`, "en" or "of")
  replaces the eight `Intl.ListFormat`s, and `placing-code.md` names it beside `formatDates` and `formatEuros`. Every
  page address of a subject, and the builders of its details, are in `lib/<subject>/build<Subject>Urls.ts`
  (`placing-code.md`, "Names of files"): new are `buildMemberUrls` (`buildDossierUrl`, `buildGiveWarnUrl`,
  `buildTicketUrl` out of `TicketRows`), `buildMoneyUrls` (was `buildClaimUrl.ts`), `me/buildOwnUrls` (instead of
  `OWN_PAGE_URLS`), `buildMessageUrls`, `access/buildAccessUrls`, `apps/buildAppsUrls` and
  `notifications/buildNotificationUrls`; `MODULES` and the menu counts import them, and the map keeps only Start
  (`DASHBOARD_URL`, now exported), Help and the handbook. `buildSurveyPageUrl` takes the tab, the fill-mode phrases
  of "Enquête versturen" are in `FILL_MODES`, `LINK_KIND_LABELS` is in `lib/members/linkKinds.ts`, and one
  `findModule` in `dashboardModules.ts` replaces three lookups of `MODULES`.

## 0. How to work with this plan (read this first)

1. Read `CLAUDE.md` and `AGENTS.md` first; they hold everywhere. Then this file, then the rules each phase names.
2. Do **one sub-phase per session**, in the order of section 6. The first sub-phase without a line under "Status" is
   the next one. Before writing, say which files you create, move or change (`CLAUDE.md`, "How to work"). Most
   sub-phases create or move more than six files: this plan is the explanation the rule asks for, so say "see the plan,
   phase N" and give the list.
3. When the sub-phase is built, run every check of section 9, add its line under "Status" in the same branch, and
   commit and merge it by following every step of `.claude/skills/commit-and-merge/SKILL.md` (the owner allowed this
   for this plan on 10 December 2026: "je mag zelf /commit-and-merge draaien voor iedere branch"). Then go on with the
   next sub-phase, and report at the end.
4. Rules from `CLAUDE.md` that apply to every phase, word for word:
   - "Never run `git add`, `git commit`, `git push`, `git stash` or anything else that touches the index, unless the
     owner asks in that message."
   - "To put a file back to HEAD use `git show HEAD:<path> > <path>`, never `git checkout` or `git restore`."
   - "Node 26 (`.nvmrc`). Run `node -v` before any build, typecheck or test; `nvm use` if it is not 26."
   - "Writing to either hosted project needs the owner's approval at that moment."
   - "Never stop a server the owner started (Storybook, the dev server): start your own on another port. Never
     `rm -rf .next` while a dev server runs." Next.js 16 refuses a second `next dev` on the same project, so "your own"
     is the built site served on another port (section 9, step 4).
   - "Ask before you assume. If a request can mean two things, say both and ask." Questions go one at a time, each with
     your recommended choice.
   - "Report only what you checked."
   - "ESLint stays as it is: change its rules only when asked." The owner asked for the changes this plan names in
     `eslint.config.mjs`, and only those.
5. **Moving is separate from rewriting.** A move changes import paths and nothing else, so TypeScript checks it. A
   split that only moves exports into other files counts as a move. A rename, a merge, a removed directive or any
   change of logic is a later step: in the same sub-phase only when this plan says so, and then as its own step that
   your report names.
6. This plan names no line numbers: files keep changing. Every sub-phase starts with the inventory of section 9, step
   1, and every file it finds goes where section 2.2 says.
   - A file the inventory finds that appendix A does not list: place it by section 2.2 and name it in your report.
   - A file that fits no row: stop and ask.
7. Decisions marked "owner confirms" in section 3.2 are asked at the start of the phase that needs them, one at a time,
   with the recommendation given there.

## 1. Why

**What the owner asked for:**
- Move the modules out of `src/app` into `src/materials/dashboard`, so that hooks and helpers can be made and shared.
- Put all communication with the outside world in a folder of its own.
- Give every piece of code one fixed place that does not change when a second screen starts to use it: "not `_data/`
  for one module and `lib` once it is used more often; always the same place, easy to reuse, readable for a person".
- Rename the survey address `/e` to `/enquete`.
- Make the dashboard feel smooth (loading states and transitions, made centrally): a profile picture visibly swaps
  when moving between pages, and data another page already had is loaded again.

**What the research found** (counted in the code on 9 December 2026):

- **311 Supabase calls in 74 files.** 243 are in `src/app/dashboard/**/_data`, 27 in `src/lib`, 10 in `src/materials`,
  and 31 in pages, parts, layouts and the site.
  - There are two Supabase clients, each with its own copy of the environment check.
  - Pictionary makes 3 plain `fetch` calls.
  - There is no Realtime.
- **One subject is spread over many folders**, because a file moves when a second module needs it:
  - `members` is read in 13 files in 7 folders;
  - the signed-in member's own row is read in 5 different ways;
  - event photos have 2 URL builders, and media photos have 3;
  - survey results are loaded 4 times and typed by hand 3 times.
- **Two causes keep shared hooks from existing:**
  - `notify` (the toast) lives in a component, and `src/hooks` and `src/lib` may not import from `src/materials`;
  - data belongs to one module until it is moved to `src/lib`.
- **The same thing is built several times**, roughly 1,300 to 1,700 lines in all (estimate):
  - a filter bar 16 times;
  - a member search with a pick list 5 times;
  - a dialog that closes after its save 29 times;
  - a switch that saves at once 3 times;
  - the log page twice;
  - two CSV exports, with different separators.
- **The same question is answered in different ways:**
  - "may edit Evenementen" 6 times, in 3 spellings;
  - "is Oyabun" 4 times, with two different meanings.
- **Storybook can show data.** Today none of the ~22,000 lines in `_parts/` and pages has a story; with these features
  every screen can become a component with one:
  - Storybook 11.0.2 has module mocks built in.
  - `@storybook/nextjs-vite` fakes `next/navigation` (`parameters.nextjs.navigation`, whose `query` feeds
    `useSearchParams`).
  - `.storybook/preview.tsx` already gives a story the dashboard context with `parameters: { dashboard: true }`.
  - The story of `DashboardPage` already passes a faked query result.
- **Why it does not feel smooth:**
  - `DashboardPage` draws nothing under the header while a page's first load runs, so the page appears in one jump.
  - The header is drawn per page, so it is built again on every page change. `Avatar` loads its picture lazily and
    decodes it asynchronously, so a face that is already in the browser's cache is empty for a moment.
  - View transitions are not the answer:
    - the installed React (19.2.7) has no `<ViewTransition>`; Next.js's guide needs React 19.3;
    - they were removed from this project before, because clicks during the animation were lost (tested in Chromium
      and WebKit).

**Sources the structure follows:**

- Next.js calls project organisation "unopinionated". It names "store project files outside of `app`" as one
  strategy (`node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`).
- Its data-security guide asks that "database packages … are not imported outside the Data Access Layer"
  (`02-guides/data-security.md`). The server-only part of that guide does not apply to a static export; the ordering
  does.
- "You only need `'use client'` at the entry to a client subtree" (`02-guides/server-and-client-boundary.md`).
- TanStack Query keeps query options with their query, one factory per subject (tkdodo.eu, "Effective React Query
  Keys", "Creating Query Abstractions").

**Why the layer is not called "providers":** in React and Next.js that word means a context provider
(`QueryClientProvider`, `DashboardContext`).

## 2. The end state

### 2.1 The map

```
src/
  app/                          addresses only: route files of one line, the layouts (providers, the session gate),
                                and the site's build routes (generateStaticParams, metadata, loads at build time)
  materials/                    everything you see; each component in a folder with .tsx, .scss and .stories.tsx
    basics/ components/ forms/ structures/ contentBlocks/ dashboard/<Name>/
                                shapes for any screen: they take props and read no data (as today)
    dashboard/<subject>/<Name>/ the pages of one subject and the parts written for them; they may read a query
                                and call a save from src/data
    site/<Name>/                the public site's screens outside the content blocks that read data or sign in
  data/                         everything that leaves the browser or the build: Supabase, storage, Edge Functions,
                                fetch
    supabase.ts  useSave.ts  uploadImage.ts  loadInPages.ts  menuCounts.ts  search.ts  pageQueries.ts
    <subject>/<topic>.ts        loaders, query options, saves and row shapers of one subject
  hooks/                        React hooks without markup and without data
    use<Thing>.ts               generic (useDebouncedValue, useDragOrder, useHotkey)
    <subject>/use<Thing>.ts     about one subject (pictionary/useDrawingCanvas)
  lib/                          plain functions, constants and settings: no components, no network
    <verbThing>.ts              generic (formatDates, formatEuros, classNames, notify)
    <subject>/<verbThing>.ts    about one subject (members/getStanding, money/getCostGroup)
  design-system/  types/  sw.ts                                as today
```

### 2.2 Where a file goes: one rule, always the same

A file's place follows from **what it is** and **what it is about**, decided when it is written, never from how many
screens use it. A second user never moves a file: another subject imports it where it is. Take the first row that
fits:

| What it is | Where it lives | Example |
| --- | --- | --- |
| It talks to anything outside the browser or the build (a Supabase table, RPC, storage, auth, an Edge Function, `fetch`). It is a query (`xQuery()`), a save (`useX`), or a function that turns a stored row into what a component shows (`toX`). | `src/data/<subject>/<topic>.ts` | `src/data/members/notes.ts` |
| The same, but generic for the whole layer: the clients, `useSave`, image upload, paging, the menu counts, the search, the map of address to query | `src/data/<name>.ts` | `src/data/useSave.ts` |
| A page, or a part written for one subject's screens: a section, tab, dialog or card | `src/materials/dashboard/<subject>/<Name>/` | `src/materials/dashboard/members/BanDialog/` |
| A screen of the public site, outside the content blocks, that reads data or signs in | `src/materials/site/<Name>/` | `src/materials/site/SignIn/` |
| A shape for any screen: it takes props and reads no data | `src/materials/<tier>/<Name>/` | `src/materials/dashboard/FilterBar/` |
| A React hook without markup and without data | `src/hooks/use<Thing>.ts`, or `src/hooks/<subject>/` when it is about one subject | `src/hooks/useDebouncedValue.ts` |
| A plain function, constant, settings, or a type that is not a stored row and not a component's props | `src/lib/<verbThing>.ts`, or `src/lib/<subject>/` when it is about one subject | `src/lib/members/getStanding.ts` |
| An address | `src/app/…/page.tsx` | `src/app/dashboard/leden/bans/page.tsx` |

- **What a component folder holds:** its `.tsx`, `.scss` and `.stories.tsx`, and for a content block its
  `.editor.ts`. Any other hook goes to `src/hooks`, a function to `src/lib`, a loader to `src/data`.
  - Two existing cases stay as they are, and the rule says so: the components a structure is built from
    (`structures/Article/`), and the `.editor.ts` of the components the page editor edits outside the blocks
    (`Section`, `SectionHead`, `Actions`, `Navigation`, `Footer`).
- **A helper that only one file uses and that is not worth a name of its own** stays inside that file, as today. Once
  it is a file of its own, it goes where the table says.
- **Generic, or about one subject,** is decided by what the file is about, not by who uses it. `useDragOrder` orders
  any list, so it is generic. `useDrawingCanvas` draws a Pictionary drawing, so it is about `pictionary`.
- **Types follow the component that shows them.**
  - A type that describes what a component shows (its props, or an item of its `items`) is exported by that
    component. A loader returns its data in that shape, with `import type` from `materials`, as `placing-code.md`
    says today.
  - A stored row is `Tables<>` or `QueryData<>` in the data file.
- **The existing components in `src/materials/dashboard`** are shapes and stay there, also the ones with a subject
  in their name (`MoneyList`, `EventList`, `Roster`, `MessageList`, `NotificationList`, `WarnStatus`, `AnswerBars`).
  `CostDrawer` and `SendSurveyDialog` are one subject's dialogs, so they live in `money/` and `surveys/`.

### 2.3 The subjects

**A subject is one English word.** It is the folder name in `src/data`, `src/materials/dashboard`, `src/lib` and
`src/hooks`. In `src/data` it is also the first word of every query key: the subject of the rows that file loads.
So `refresh: [['money']]` refreshes everything about money and nothing else.

**Two consequences:**

- Every member search lives in `src/data/members/`, also when another subject's screen uses it, because it loads
  members.
- `me` holds what only the signed-in member loads about themselves: the viewer, their own claims, details, card,
  account, push and session.

| Subject | What belongs to it | Menu module today |
| --- | --- | --- |
| `access` | who may open and change what, internal roles, the audit log | Beheer (module key `manage`) |
| `apps` | the Apps overview | Apps |
| `content` | site pages and their versions, the page editor, posts, media, thanks, site links, the site's frame and navigation | Inhoud |
| `events` | events, conventions, days, blocks, roster, programme, packing, sign-ups, staff, scans, an event's costs, who goes | Evenementen |
| `me` | the signed-in member: the viewer, own details, own claims, own events, own card, the account, push, the session | Jij, the layout, sign-in |
| `members` | members and every member search, the dossier, bans, warns, notes, links, tickets, the team, card banners | Leden |
| `messages` | forms, mail, mailboxes, conversations, attachments, the contact form | Berichten |
| `money` | claims, costs, incomes, the year overview, receipts, supporters | Geld |
| `notifications` | the notifications and marking them read | Meldingen |
| `pictionary` | Anime Pictionary: catalog, hints, wiki pictures, rounds, settings | Apps › Pictionary |
| `start` | what Start shows that no other subject holds | Start |
| `surveys` | surveys, questions, answers, results, filling one in | Inhoud › Enquêtes, `/enquete`, a con's survey |

A new subject is added to this table first.

### 2.4 Who may import whom

```
src/app  →  src/materials  →  src/data  →  src/lib
                   ↘  src/hooks  →  src/lib
```

| Importer | May import | Never |
| --- | --- | --- |
| `src/app` | `materials`, `data`, `hooks`, `lib` | another route |
| the tiers: `materials/{basics,components,forms,structures,contentBlocks}`, `materials/dashboard/<Name>` | the tiers, `hooks`, `lib` (also `lib/<subject>`), `import type` from `data` | `@/data/**` at run time, `@/materials/dashboard/<subject>/**`, `materials/site`, `app`. The exception is `contentBlocks`: each block's `load`, `ContactForm`'s lazy submit and `useWhoGoes` come from `data` |
| `materials/dashboard/<subject>`, `materials/site` | `data`, `hooks`, `lib`, any `materials` (also another subject's component) | a `…Page` component (only route files import pages; `DashboardPage` and `PlaceholderPage` are frames, not pages), `app` |
| `src/data` | `data`, `lib`, `types`, `import type` from `materials` and `hooks`. The exception is `data/content` and `data/events`, which may import the block list `@/materials/contentBlocks/contentBlocks` and `*.editor` at run time: it is the one list every block is read from (`content-blocks.md`) | anything else from `materials` at run time, `app` |
| `src/hooks` | `hooks`, `lib`, `types`, `import type` from `data` and `materials` | `data`, `materials` and `app` at run time |
| `src/lib` | `lib`, `types`, `import type` from `data` and `materials`. The exception is `lib/content`, which may import the block list and `*.editor` at run time | anything at run time outside `lib` |

`'use client'` stands on every `…Page` component in `materials/dashboard/<subject>` and `materials/site`, on a site
screen a server route renders, and on the tiers' components as today (the site's build draws them). It never stands
on a subject component that is not a page, a hook, a data file or a file in `lib`. `src/data/supabase.ts` especially
has none: the site's build routes call `getBuildSupabase` from server code, and through a `'use client'` file they would
get a client reference instead of the function (`server-and-client-boundary.md`).

**ESLint** (`eslint.config.mjs`):

1. **Which rule does what.** The core `no-restricted-imports` keeps one job, the `@/app` ban on `src/**`, unchanged.
   Each layer of the table above is one `@typescript-eslint/no-restricted-imports` object with its own `files`. The
   `files` sets must not overlap, because in a flat config the same rule set twice for one file overrides instead of
   adding up. The layers are `lib`, `hooks`, `data`, the tiers, and the subject and site folders.
2. **Allowing types.** Where the table allows types, use `allowTypeImports: true`.
3. **Subject folders.** Name them with a case-sensitive pattern, because import patterns ignore case by default:
   `{ regex: '^@/materials/dashboard/[a-z]', caseSensitive: true }`. A subject folder is lower case and a component
   folder is PascalCase.
4. **Supabase and `fetch` only in `src/data`.** Ban `@supabase/supabase-js` (types allowed) and `@/data/supabase`
   outside `src/data/**`, and ban the global `fetch` there with `no-restricted-globals`.
5. **What ESLint cannot see.** A dynamic `import()` is not checked by these rules (`useWhoGoes` and
   `contactForm.ts` in `src/data` use one), so the grep of section 9, step 1 stays the check for those.
6. **Which phase switches each rule on:**
   - Phase 1 retargets the existing materials ban from `@/lib/supabase` to `@/data/supabase`.
   - Phase 4 switches on the `lib`, `hooks` and tiers rows, when those layers are complete.
   - Phase 5 (last branch) switches on the `data`, subject and site rows, and the ban on importing a `…Page`.
   - Phase 6 (last subject) switches on rule 4.

### 2.5 Names

- **`readable-code.md` still holds.** Since another subject may import a component, its name must stand on its own and
  carry its subject word: `MemberLinkDialog`, not `LinkDialog`; `RejectClaimDialog`, not `RejectDialog`.
- **A page component** ends in `Page` and is named in English after what it shows, never after the Dutch folder:
  `src/app/dashboard/leden/lid/page.tsx` re-exports `DossierPage`.
- **A stylesheet** in a component folder is `<Name>.scss`, its main class the component's name in kebab case
  (`scss.md`).
- **A data file** is named after its topic (`notes.ts`, `claims.ts`), as `dashboard-pages.md` says today for `_data/`.
  "A list and one item of it share a file."
- **A file in `lib` or `hooks`** is named after the one thing it does (`getStanding.ts`). A small family of functions
  about one thing may share a file named after what they do together (`calculateRoster.ts`).
- **`data` as a folder name.** `placing-code.md` bans `data` as a file name; the layer folder `src/data` is the named
  exception.

### 2.6 A file in `src/data`

The shape `dashboard-pages.md` describes today, unchanged, in a new place:

```ts
// The notes on a member's dossier: only Leden reads and writes them (RLS on member_notes).

export const useAddNote = () => useSave({
	save: (note: NewNote) => getSupabase().rpc('add_member_note', note).throwOnError(),
	success: 'Notitie toegevoegd.',
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
```

- Every call ends in `.throwOnError()`; `if (error) throw error` goes.
- A loader that needs another query's data calls `client.query(xQuery())`, so it reuses what is in the cache. The
  installed TanStack Query marks `fetchQuery` as deprecated in favour of it.
- Row types come from the database (`Tables<>`, `Enums<>`, `QueryData<typeof query>`).
- Each storage bucket has one URL builder, in the topic file of its subject (`members/cardBanners.ts`,
  `content/media.ts`, `events/events.ts`).
- A list query whose key holds a search or a filter keeps the previous result on screen until the new one is there
  (`placeholderData: keepPreviousData`).

### 2.7 A route file

```ts
// src/app/dashboard/leden/lid/page.tsx
export { default } from '@/materials/dashboard/members/DossierPage/DossierPage';
```

Every dashboard route has this shape, also one that shows another page with a fixed prop. That page becomes a page
component of one expression: `events/DraftEventsPage` renders `<EventsOverview isDraftsOnly />` and has
`'use client'`. Phase 0 proves the shape in a build before anything moves.

**The site's routes:**

- The build routes (`[[...slug]]`, `events/[slug]`, `nieuws/[slug]`, `login`) keep their bodies: `generateStaticParams`,
  metadata, `dynamicParams` and the build-time loads stay in `src/app`, as Next.js documents. Only their client pieces
  move to `materials/site`.
- A route renders a site screen as it does today.
- A site screen's stylesheet lives in its component folder, and the route that shows it imports it, so the public
  pages keep their CSS per route: `import '@/materials/site/SignIn/SignIn.scss'`, the way `not-found.tsx` imports its
  own.

### 2.8 Stories with data

**A component gets its data in one of two ways:**

1. **As props,** like most parts today, and like `DashboardPage`'s `query`. Its story is args only.
2. **Through a query of its own from `src/data`:** pages, and parts such as `MemberList`. Its story answers the
   requests the part makes with Mock Service Worker (the owner chose it on 10 December, 3.2 #3), in the shape the table
   or function gives them:

```ts
parameters: {
	dashboard: true,
	nextjs: { navigation: { pathname: '/dashboard/leden/lid/', query: { id: '12' } } },
	msw: [http.get('*/rest/v1/members', () => HttpResponse.json(DOSSIER_ROWS))],
},
```

**What the setup does** (`.storybook/main.js` and `.storybook/preview.tsx`):

- The Supabase client gets an address that does not exist (`https://supabase.invalid`, a reserved name), so nothing reaches the test
  project. Mock Service Worker answers what a story lists in `parameters.msw`; anything else sent there is refused with
  a 500 at once (the client would try a 503 three more times). That refusal is a story's failed state.
- The addon is loaded with `mswLoader` from `msw-storybook-addon/csf3`, which reads `parameters.msw`: a story lists its
  answers as data, and a story's list replaces its meta's. It gets a start function of its own, because the refusal is
  an initial handler, the only kind that survives the reset between stories, and because msw 3 renamed the option the
  addon's default start passes (`onUnhandledFrame`).
- A story with answers sets `docs: { story: { inline: false } }` in its meta: inline on one Docs page, every story
  shares one worker, and the last story's answers would show in all of them.
- `dashboard: true` wraps the story in the dashboard (useDashboard) and a new `QueryClient` per story, with
  `staleTime: Infinity` and `retry: false`. A component that only calls a save needs it too (`useSave` calls
  `useQueryClient`).
- A story may click a save when it answers that request, so a page's flow can be shown with a `play` function.

### 2.9 Styles

- A dashboard component's own stylesheet is listed in `src/materials/dashboard/dashboardStyles.ts`. That is the fixed
  order the layout and Storybook both load, and `scss.md` already asks for it. Next.js never removes a global
  stylesheet during navigation, so after a few clicks every page's stylesheet is loaded today anyway.
- The site's tiers stay in `globalStyles.ts`. Site screens follow 2.7.
- `scss.md` holds as it is otherwise: one main class per component, nested as deep as the markup, tokens for spacing,
  type and colour. What changes in it is in appendix B.

### 2.10 Smooth: loading and moving between pages

Everything below is built once, in the place every page or picture already passes through. No page does any of it
itself.

| Where | What | Why it is central |
| --- | --- | --- |
| `Avatar` | Its picture loads eagerly and decodes synchronously: a new `decoding` choice on `Media`, and only `Avatar` passes it | Every face goes through `Avatar`; a face that is already in the cache then draws in the same frame as the page |
| `Media` | A picture fades in once it has loaded (`opacity`, 0.2 s). A picture that was already complete before the page woke up (`img.complete` when it mounts) shows at once: it gets no `load` event after hydration | Every picture goes through `Media` (`components.md`) |
| `DashboardPage` | While a page's first load runs: nothing for the first 300 ms, then a skeleton of a page body (`Skeleton`). When the data is there, the body enters with `opacity` 0→1 and a 4 px `translate` over 0.2 s. Under `prefers-reduced-motion` nothing moves | Every dashboard page is drawn in this frame |
| `src/data/pageQueries.ts` + a prefetch context in `src/hooks` + `Link` / `Interactive` | When the pointer rests on a dashboard link or it gets focus, the page's query is fetched ahead (`queryClient.prefetchQuery`). The layout provides the context; the map of address to query lives in `src/data`; a link only asks "get ready for this address", once per address | Every link goes through `Link` or `Interactive`; most pages then open with their data, and the skeleton rarely shows |
| list queries | `keepPreviousData` (2.6) | A search or filter never empties the list in between |
| the viewer | the signed-in member's face, name and flags come from `own` everywhere (Phase 9, item 5) | One load per visit, one source |

- **No view transitions.** React 19.2.7 has no `<ViewTransition>`, and the View Transitions API lost clicks during the
  animation in this project before (Chromium and WebKit).
- **No layout shift.** Movement uses only `opacity` and `transform`, as the owner asked earlier: things may move, but
  content must not shift.
- **Not chosen: filling a detail from the list it was opened from** (`placeholderData` from the list's cache). A
  detail's data has another shape than a list row, and fetching ahead on hover covers the same moment.

## 3. Decisions

### 3.1 Decided by the owner

| | Decision |
| --- | --- |
| Where the modules go | Every page and part into `src/materials/dashboard/<subject>/`, with a story. Not a separate `src/modules`, and not staying in `src/app` |
| One place | By what a file is and what it is about, never by the number of users: no `_data/` beside `lib`, and nothing moves when a second screen uses it |
| External communication | One layer, `src/data` |
| Storybook | Data in stories is mocked; that is no reason to keep code out of `materials` |
| The survey address | `/e` becomes `/enquete`; old links keep working |
| Smooth | Loading states and movement are made centrally (2.10), never per page |
| The rules and skills | Rewritten to the target before any code moves (Phase 1) |

### 3.2 The owner confirms before the phase that needs it

| # | Question | Recommended | Asked before |
| --- | --- | --- | --- |
| 1 | Where the toast lives: `notify` moves to `src/lib/notify.ts`, or saves move to `mutationOptions` with one global `MutationCache` that reads `meta` | `notify` to `lib`: one file and no new pattern. The `MutationCache` way needs `interface Register`, which ESLint forbids, and functions in `meta`, which TanStack means for fixed values | Phase 1 |
| 2 | Query keys whose first word is not their subject, all renamed in the code only: `['dashboard']` → `['me', 'viewer']`, `['manage', …]` → `['access', …]`, `['content', 'surveys', …]` and `['events', id, 'survey']` → `['surveys', …]`, `['receipts', …]` → `['money', 'receipts', …]` | Yes to all four. The viewer keeps `staleTime: 'static'`, so a save that refreshes `['me']` still does not load it again | Phase 6, the subject concerned |
| 3 | How stories get data: the cache decorator of 2.8; MSW (`msw` + `msw-storybook-addon`, two dev packages, so `play` functions can click through saves); or both | The decorator; MSW later, if stories must save. **The owner chose MSW (10 December)** | Phase 8 |
| 4 | A data migration that rewrites the `/e/` links already stored in `notifications` | No: the redirect keeps them working (Phase 2) | Phase 2 |
| 5 to 10 | The items of section 4 | per item there | Phase 9 |

## 4. Loading less often, and having things everywhere

These are Phase 9. Each is a change of its own, asked first.

| # | Today | Change | Gain | Cost |
| --- | --- | --- | --- | --- |
| 5 | The signed-in member's row is read in 5 ways. "Is Oyabun", "is webdeveloper" and "may edit Evenementen" are worked out again in up to 6 places | `own` (from the viewer query, loaded once per visit) carries the flags (`isOyabun`, `isWebDeveloper`, `isEventTeam`, …) and `can(module, 'edit')`. Screens read them; a loader that needs only the id takes it from `own` | One answer per question, and fewer loads | The flags must be defined once with the owner: today "Oyabun" means a rank in Beheer and "may open forms" on Start |
| 6 | Four loaders for "every event": `eventsQuery`, `eventChoicesQuery`, `moneyEventsQuery`, and Pictionary's own | One `eventsQuery`; each screen narrows it with `select` | The list loads once, and every save about events refreshes all of them | It may load columns a picker does not need; compare the four column lists first |
| 7 | Start loads one bundle `['start']` again on every visit (`refetchOnMount: 'always'`), because no other save refreshes it | Start reads the subject queries it shows (events, own claims, messages, notifications) | Start shares the cache with the other pages, and other screens' saves keep it current | A change in how Start loads, checked with compare-before-after |
| 8 | The layout marks all six menu counts to load again on every page change: six requests per click | Counts refresh with their subject's saves (their keys already start with the subject), and every minute while the dashboard is open (`refetchInterval`) | Fewer requests | A new mail shows within a minute instead of at the next click |
| 9 | A page loads when it opens | Fetching ahead (2.10, Phase 3 part 3): the map of address to query covers every dashboard page | Most pages open with their data | One map to keep, in `src/data/pageQueries.ts` |
| 10 | Only the dashboard has a `QueryClient`. The site, `/enquete`, sign-in and the preview load in effects (`useWhoGoes`, `SurveyFill`, `Preview`) | One `QueryClient` in the root layout | Those load through queries too, with retry and no race | TanStack Query in the site's bundle; today the site loads `supabase-js` lazily to stay small |

Not recommended:

- **Keeping the cache on the device between visits.** It needs a new package, it shows data after RLS or roles
  changed, and signing out must wipe it.
- **Realtime for the counts.** It adds a new moving part for a small gain.

## 5. Rules, skills and documents that change

Phase 1 rewrites them to the target before any code moves, as the previous plan did.

- **"While the code is being moved."** `placing-code.md` gets this section, pointing at "Status" here. A change in a
  folder that has not moved yet keeps that folder's present shape.
- **When the old paths go.** Each rule's `paths:` front matter gains the new paths in Phase 1, and loses
  `src/app/dashboard/**` and the other old paths only in Phase 10, so the rules keep loading for code that has not
  moved.

Appendix B has the content. Not everything in the table is Phase 1: `eslint.config.mjs` gets only the retarget there
and each further rule with its layer (2.4, ESLint step 6); `.storybook/*` changes in Phase 8; the line about
`src/data/pageQueries.ts` in `dashboard-pages.md` and in the skill new-dashboard-page waits for Phase 9, when that file
exists.

| File | Changes |
| --- | --- |
| `.claude/rules/placing-code.md` | The table of 2.2 with its bullets, the subjects of 2.3, the imports of 2.4, the names of 2.5, and "While the code is being moved". "Move out only on real reuse" and "A part places, a component draws" are replaced (appendix B). `paths:` unchanged (`src/**`) |
| `.claude/rules/dashboard-pages.md` | Data in `src/data/<subject>/`, `useSave` in `src/data/useSave.ts`, the page in `materials/dashboard/<subject>/<Name>Page`, `'use client'` as in 2.4, the `get…Header` helper in the page component's file or in `lib/<subject>/` when several pages use it, and `keepPreviousData` for a list with a search. `paths:` gains `src/data/**` and `src/materials/dashboard/**` |
| `.claude/rules/components.md` | A component in a subject folder or in `materials/site` may read a query and call a save from `src/data`. Its story answers its requests with Mock Service Worker (2.8). State stories are the exception of 2.8. 2.10 is the only place a component handles loading and movement |
| `.claude/rules/content-blocks.md` | A block's loader lives in `src/data/<subject>/`, and `contentBlocks.ts` imports it. The exception of 2.4 for the block list. `paths:` gains `src/lib/content/**`, `src/data/content/**`, `src/materials/dashboard/content/**` and `src/materials/site/**` |
| `.claude/rules/readable-code.md` | "Names": a component's name carries its subject word (2.5) |
| `.claude/rules/scss.md` | A component's stylesheet is `<Name>.scss` in its folder, listed in `dashboardStyles.ts` (dashboard) or imported by its route (site screens). The lines about a part styled in its page's stylesheet, and a module stylesheet named after the module key, go (appendix B) |
| `.claude/rules/database.md` | Its pointer to `placing-code.md` for the error check stays; "Edge Functions are called from `src/data`" |
| `.claude/agents/architecture-reviewer.md` | Its first question follows 2.2 and 2.4 |
| `.claude/skills/new-dashboard-page/SKILL.md` | Its steps: the subject, a route file of one line, a page component with a story, the data file, the address in `pageQueries.ts` |
| `.claude/skills/write-stories/SKILL.md` | One line: a component that reads a query gets its data from Mock Service Worker (`parameters.msw`, `components.md`) |
| `eslint.config.mjs` | 2.4 |
| `.storybook/preview.tsx`, `.storybook/main.js` | Mock Service Worker and `withDashboard` (2.8). `Site/` joins `FRAMED_GROUPS` and `PAGE_LEVEL_GROUPS` (`Dashboard/` is in `FRAMED_GROUPS` already), and both join `storySorts` |
| `CLAUDE.md` | Section 2: "Where code lives", "Components" and "Dashboard pages", a line each |
| `README.md` | "Where things are", "How do I add a page to the dashboard" |
| `.claude/plans/restructure-dashboard.md` | A line under "Status": D1, D5 and phases 6 to 8 continue in this plan; D2, D3, D4 and D6 hold |

## 6. The phases

Every sub-phase is one branch. Branch names follow `CLAUDE.md` (`feature/<verb>-<what>-<kind>`); the owner may adjust
them in `/commit-and-merge`.

### Phase 0. Proof (no branch; nothing stays)

1. Inventory (section 9, step 1). Compare it with appendix A and list what is new or gone.
2. In the working tree, temporarily move the body of `src/app/dashboard/leden/lid/page.tsx` (it reads the address with
   `useSearchParams`) to `src/materials/dashboard/members/DossierPage/DossierPage.tsx`, and make the route one
   `export { default } from …`.
3. `npm run build`. Check that `out/dashboard/leden/lid/index.html` exists. Serve `out/` on another port (section 9,
   step 4), open a dossier, and check that it loads.
4. Put everything back with `git show HEAD:<path> > <path>` and delete the new files. `git status` then shows only
   what was there before Phase 0.
5. Report. If the route does not work, stop: the plan needs the owner.

### Phase 1. The foundations (`feature/change-placing-code-rule`)

Ask 3.2 #1 first.

1. **Rules, skills and documents:** everything in section 5, with the content of appendix B. It includes "While the
   code is being moved".
2. **`notify`:** it and its toast manager move from `src/materials/components/Notification/Notification.tsx` to
   `src/lib/notify.ts`. `Notification` imports the manager from there and still renders the toasts. Every importer of
   `notify` changes its path.
3. **`useSave`:** `src/app/dashboard/_data/useSave.ts` → `src/data/useSave.ts`.
4. **The two clients:** `src/lib/supabase.ts` and `src/app/(site)/_data/getBuildSupabase.ts` →
   `src/data/supabase.ts`.
   - First as a move (two exports in one file), then as its own step the one environment check.
   - The new file has **no** `'use client'` (2.4). Check with `npm run build` that the news and event pages still
     build.
5. **ESLint:** only the retarget of 2.4, ESLint step 6. Everything else waits for its layer.

### Phase 2. `/e` becomes `/enquete` (`feature/change-survey-address-page`)

Ask 3.2 #4 first. Use the skill write-migration for step 2.

1. **The route:** `src/app/e/` → `src/app/enquete/`. Every place that builds or names `/e/?id=` changes:
   - `src/app/dashboard/evenementen/_parts/AfterCon.tsx`;
   - `src/app/dashboard/inhoud/enquetes/enquete/page.tsx` (twice);
   - `src/app/dashboard/inhoud/_parts/PreviewScreen.tsx` (comment);
   - `src/app/e/_parts/SurveyFill.tsx` (the return address after signing in);
   - `src/app/e/page.tsx` (comment);
   - `src/lib/buildSiteUrl.ts` (the `Use:` line);
   - `src/materials/dashboard/SendSurveyDialog/SendSurveyDialog.stories.tsx`.

   Search again: `grep -rn "/e/" src supabase .claude`.
2. **One migration:** it replaces the two SQL functions that write `'/e/?id=' || survey.id` into a notification's
   `href`. Today they are defined in `20261121190241_create_surveys.sql` and `20261122170100_survey_after_a_con.sql`.
   - Take each function's latest definition from the migrations, not from these two files alone.
   - The pgTAP tests that check that `href` change with it: three in `supabase/tests/surveys.test.sql`, one in
     `supabase/tests/survey_after_a_con.test.sql`.
   - Run `supabase test db`.
3. **Old links:** one line in `public/.htaccess`, with a comment that says why: `RedirectMatch 301 ^/e/?$ /enquete/`.
   mod_alias keeps the query string, so `/e/?id=12` arrives at `/enquete/?id=12`. That keeps working for notifications
   already sent and for links already shared.
4. **After the merge:** check on the test site that an old `/e/?id=` link lands on the survey. The migration reaches
   the test project through the merge into `develop`, as `CLAUDE.md` describes.

### Phase 3. Smooth, centrally (one branch per part)

Section 2.10. These parts touch only `materials`, which stays where it is, so they come before the moves and the owner
feels them early.

1. **Pictures** (`feature/change-media-component`):
   - `Avatar` eager and synchronous;
   - `Media` fades in once loaded, with the `img.complete` case handled.
   - Check in Chromium and WebKit that a face no longer blinks when moving between pages, and that a site page with
     pictures shows them all (none stuck invisible).
2. **The frame** (`feature/change-dashboard-page-component`):
   - the 300 ms delay, the skeleton and the enter movement in `DashboardPage`;
   - its body gets a wrapper element of its own, so check every dashboard page's layout with compare-before-after;
   - its story shows the loading state through a `query` with `status: 'pending'`.
3. **Fetching ahead** (`feature/add-page-prefetch-hook`), after Phase 6 has given `src/data` its final paths. Until
   then it waits, and Phase 9 holds it:
   - the prefetch context in `src/hooks`, provided by the dashboard layout;
   - `Link` and `Interactive` ask it on pointer rest and focus;
   - `src/data/pageQueries.ts` maps each dashboard address (with its `?id=`) to its query.

### Phase 4. The shared files (`feature/move-shared-files-module`)

All files outside the module folders go to their place (appendix A, "Shared files"). That covers:

- the dashboard's own `_data/` except `useSave`;
- the loaders in `src/lib` and `src/hooks`, with the splits appendix A lists;
- the content-block loaders;
- the subject files in `src/lib`;
- the hooks and functions inside component folders.

Only moves and splits.

At the end, switch on the `lib`, `hooks` and tiers rows of 2.4 (ESLint step 6).

### Phase 5. Each module folder, one branch each (`feature/move-<folder>-files-module`)

**A file moves in the branch of the folder it lives in today.** In one branch, every file of the folder goes to its
place in appendix A: data files, plain functions, hooks, parts, page bodies and stylesheets. Only moves, plus the
splits appendix A lists.

Branch order (each depends only on Phase 4 and on itself, because no module folder imports another one):

1. the dashboard's own folder (only the layout's `NotificationsPanel`: its `_data/` moved in Phase 4)
2. `leden`
3. `beheer`
4. `berichten`
5. `meldingen`
6. `jij`
7. `geld`
8. `evenementen`
9. `inhoud`
10. `(start)`
11. `apps`
12. `(site)`
13. `enquete`
14. `account-verwijderd`

Per branch:

1. **Parts:** every part → `src/materials/dashboard/<subject>/<Name>/<Name>.tsx`. Names stay; Phase 8 renames.
2. **Pages:** every `page.tsx` body → `src/materials/dashboard/<subject>/<Name>Page/<Name>Page.tsx`, with the name from
   appendix A. The route file becomes the one line of 2.7.
3. **Stylesheets:**
   - A page's own stylesheet moves into its page folder.
   - A stylesheet that several pages share moves to the subject folder (`src/materials/dashboard/members/members.scss`).
   - For now, the page component imports them as the page did. "While the code is being moved" allows that until
     Phase 8.
4. **Data, functions and hooks** of the folder: to `src/data`, `src/lib` and `src/hooks` (appendix A).
5. **Check every page of the folder on screen** (section 9, step 4). Nothing may look or work differently.

After the last branch, switch on the `data`, subject and site rows of 2.4 and the ban on importing a `…Page`.

### Phase 6. Clean the data, one subject per branch (`feature/change-<subject>-data-module`)

Order: `members`, `access`, `messages`, `notifications`, `me`, `money`, `events`, `surveys`, `content`, `start`,
`pictionary`.

1. **Calls out of screens.** A Supabase call written in a page or part becomes a loader or save in the subject's data
   file, and the screen calls that. On 10 December 2026 that was the page editor's autosave and steps (since Phase 5
   plain functions in `data/content/sitePages.ts` that become saves here), `SignIn` and `ConnectedEvent` (since Phase 5
   functions in `data/me/session.ts`), `Preview` (`loadPageFills`, `loadPreviewFrame` in `data/content/preview.ts`),
   `SurveyFill` (`submitSurveyResponse`, `removeOwnSurveyResponse` in `data/surveys/surveyFill.ts`),
   `AccountDeletedPage` (`signOutOnThisDevice` in `data/me/session.ts`), `useWhoGoes` and the layout's `auth` calls
   (find the rest again with the grep of section 9, step 1). The screen must
   behave the same; check it on screen.
2. **The subject's data:**
   - every call ends in `.throwOnError()`;
   - `fetchQuery` becomes `client.query`;
   - row types come from the database;
   - `keepPreviousData` on lists with a search;
   - what the subject loads twice becomes one loader: the own row, `survey_results`, `con_staff`, `treasurer_name`, the
     media and event-photo URL builders, the two `MEMBER_COLUMNS` constants;
   - `event.ts` and `events.ts` become one file ("a list and one item of it share a file").
3. **The keys of 3.2 #2:** the owner said yes to all four on 10 December 2026, and later that day kept
   `['receipts', …]` outside `'money'`: ten saves in Geld refresh all of `['money']`, which would load a new signed
   link and reload the receipt on screen after every approve or pay.
4. **After the last subject:** switch on 2.4, ESLint step 4. Then
   `grep -rnE "getSupabase|getBuildSupabase|supabase-js|[^a-zA-Z.]fetch\(" src` finds them only in `src/data`.

### Phase 7. One source for what exists twice (one branch per item)

Each item becomes a component or hook first (with its story or header), then the places that use it. Where the screen
must stay the same, use compare-before-after. Ordered by how much it removes:

| Item | Becomes | Replaces |
| --- | --- | --- |
| Filter bar | `materials/dashboard/FilterBar` | 16 filter bars and their 7 SCSS copies |
| Dialog that saves and closes | `hooks/useItemDialog`, and `onClose` on `Modal` (`components.md`, "Before adding a prop") | 29 close-on-success handlers, 24 `if (!open) onClose()` |
| Member search with a pick list | `hooks/members/useMemberSearch` + `materials/dashboard/MemberSearch`, a shape the caller gives its results; the four searches in `data/members/memberSearches.ts` become one file with four queries (four RLS paths) | `MemberLinkDialog`, `KofiLinkDialog`, `GiveRoleDialog`, `AddStaffDialog`, the host search in `ProgrammeCard` |
| A part with its own query | `materials/dashboard/QueryContent` (the lower half of `DashboardPage`: an error with a retry; while loading, the same as 2.10) | 8 to 13 parts |
| Survey results | one loader and type in `data/surveys`, `materials/dashboard/surveys/SurveyResultCard`, one `useSendSurvey`, one survey URL builder | Evenementen, Inhoud and Start |
| The preview's copies | `Preview` calls the site's loaders | its copies of `loadSitePosts` and of the fill step in `livePage` |
| The log | one `auditLogQuery(filter)` in `data/access`, one `materials/dashboard/access/AuditLogTable`, one sentence builder in `lib/access` | the two log pages and their two loaders |
| A switch that saves at once | `useSaveSwitch` in `src/data/useSave.ts` | `push.ts`, `packing.ts`, `start.ts` |
| A save that reloads after a failure too | `useSave({ refreshAfterFailure })` | 6 hand-written `useMutation`s |
| Filtering a loaded list | `lib/matchesSearch` (a plain function: most filters run in a render callback, where no hook may run) | 14 searches with `trim().toLowerCase()` |
| A photo picked, stored and the old one removed; a receipt upload | `src/data/uploadImage.ts` | 2 forms, 4 removes, 2 receipt uploads |
| A con's to-do list | `lib/events/findConTasks` | `ConOverview` and `ConDay`, which count differently today. **The owner chose the detailed wording (10 December):** ConDay's, a row per gap with how many are short, the day of a withdrawal, the name of the one thing not packed |
| Dates and lists | `countDaysBetween`, the time span, the day span and a sentence-start shape in `formatDates`; `formatList` in `lib` | ~40 places |
| The address of a detail | `hooks/useDetailAddress` (reads `?id=` and `&deel=`, builds the tab addresses) | 16 pages, ~20 tab addresses built by hand. **Not built (the owner, 10 December):** reading `?id=` is one line that works the same everywhere, and the tab addresses live in header functions, where no hook may run |
| Keys on the window | `useHotkey` takes the extra uses (it already runs one listener for every shortcut), with `lib/isKeyTaken` | the page editor's, Pictionary's and the preview's own listeners. **The owner chose to merge them (10 December):** `useHotkey` learns several handlers per key, blocking the key per handler, and an override that sets earlier handlers for that key aside; each screen is tested key by key |
| CSV | `lib/downloadCsv`: `;` with a byte order mark, as the owner chose | the two exports, which used `,` and `;` |
| First name | one `lib/members/getFirstName` | two different functions with that name |

### Phase 8. Every screen a real component, one subject per branch (`feature/change-<subject>-components`)

3.2 #3 is answered (MSW), and its setup is in place (2.8, Status). The first branch (`members`) adds the Storybook
groups of section 5. Run `/component-docs` and `/write-stories` first (`AGENTS.md`).

Per subject:

1. **Rename** to the names of appendix A.
2. **Styles:**
   - Each component gets its own `<Name>.scss` with one main class, the component's name (`scss.md`), split out of
     the page and subject stylesheets, and listed in `dashboardStyles.ts` after the components it uses.
   - The class names change in this step, with compare-before-after: computed styles and screenshots before and
     after, and every difference explained.
   - A subject stylesheet is gone when it is empty.
3. **`'use client'`** stays off every subject component that is not a page (2.4).
4. **One job per file:** a file that holds several jobs is split while it becomes components. For example, a page that
   works out its audience three times, or a part that draws three things for two audiences. That covers `EventPage`
   (631 lines today), `RosterTab`, `SignUpCard`, `AfterCon`, `YearOverview`, `ConDay`, `LeadersStart`, `StartPage`,
   `PageEditorPage` and `Preview`.
5. **Stories:** a story for every component and every page (2.8), as data (`args` and `parameters`). After a visible
   change, tell the owner about `/ui-review`.

### Phase 9. Loading less, and fetching ahead (one branch per item)

Phase 3 part 3, then the items of section 4. Ask each item first, one at a time, with its recommendation.

- Pictionary, when its catalog becomes a query: the catalog, the filters and the stack (`basePool`, `filteredPool`,
  `deck`, `handleFiltersChange`, `handleNext`, `handlePrevious`) become one part of `PictionaryPage`, which is still one
  long function because its load also shuffles the first stack; `useAnimeDescription` gives way to an
  `animeDescriptionQuery` (its cons already come from `eventChoicesQuery` with `select`). `RoundAnswer`, `formatRoundOutcome` and
  `getRoundOutcomeTone` move from `lib/pictionary/savedRound.ts` to a file named after them.

### Phase 10. Finish (`feature/change-placing-code-rule`)

1. Remove "While the code is being moved" from `placing-code.md`, and the old paths from every rule's `paths:`.
2. `grep -rn "_parts\|_data\|src/app/dashboard" src .claude README.md CLAUDE.md` finds nothing that is still meant.
3. `restructure-dashboard.md`: one line saying where it continues.
4. `npm run unused` is clean.
5. Run the skill review-changes over the whole of `src`.

### Phase 11. After the move: documentation, legal pages, the maker's credit, structured data

The owner added these five on 10 December 2026, to come after Phase 10. Each is a branch of its own (or a few), in this
order, because each later one is explained in the documentation of the first. Every visible change goes through the
skill compare-before-after and ends with a note to the owner about `/ui-review`.

**11.1 Storybook explains the framework (`feature/add-framework-docs-storybook`).**

The model is the owner's other project, `GekkeBoyJeff/NEXT_TS_SETUP` (read it with `gh api`): MDX pages beside the
stories, under "Start here", "For developers/1. …" to "7. …", and "Look & feel/…". This project gets the same, written
so a junior can add a block, a page or a component without asking, plus a part for designers:

- **Start here** (`src/stories/StartHere.mdx` or the place the project's Storybook config reads): what the site and the
  dashboard are, the stack with versions (from `package.json`), the layers (`src/app` → `materials` → `data` → `lib`),
  and where each part of this Storybook goes on.
- **For designers:** the colour roles (Wit, Papier, Crème, Boter, Plum, with their tokens), type (`type()`), spacing
  (`spacing()`), breakpoints, the components to build with (how to read a story and its controls), how a page is built
  from content blocks in the page editor, and how to ask for a change (what a design board must say).
- **For developers:** 1. Architecture (the layers, where a file goes, what Next.js builds: a static export), 2.
  Conventions (names, comments, code shape, SCSS), 3. Adding things (recipes: a basic or component, a content block, a
  dashboard page, a data file with its query and save, a migration with its RLS test), 4. Data and the cache (queries,
  keys by subject, `useSave`, `refresh`), 5. Checks and deploy, 6. SEO and structured data (after 11.5).
- **One place, one source.** The binding rules stay in `.claude/rules/` and `CLAUDE.md`; each MDX page explains with an
  example and links to its rule file instead of copying it. Decide with the owner at the start whether the README's "How
  do I…" moves into these pages (then the README links here) or stays.
- Every example uses the stories' fake data ("Name Surname"): the hosted Storybook is public, like the repository.
- Check: `npm run build-storybook`, every MDX page opens and every link in it works; the skill test-stories.

**11.2 The README anew (`feature/change-readme-docs`).**

A README as a framework like this describes itself, at length and with pictures:

- What it is (the community site and its dashboard, in two sentences), a screenshot of the site, of the dashboard and of
  Storybook.
- Features, the stack with versions, and the architecture in one picture (the layers and the data flow, made as an image
  or a diagram in the repository, not a board link).
- Getting started: Node 26 (`.nvmrc`), `npm ci`, `.env.example` and `LOCAL_DEV`, Colima and the local database for the
  tests, `npm run dev`; the scripts; the folder map; how to work (branches, pull request, checks, deploy to test and
  live); where to read further (Storybook, `.claude/`); license.
- **Privacy (AVG):** screenshots come from the test project with the seed accounts ("Name Surname", `@test_…`), never
  from live, and show no e-mail address, IBAN, real photo, Discord name or address of a real person; crop or blur what
  remains. No real member, ticket, claim or message in any picture or example. The pictures live in the repository (for
  example `.github/readme/`), because `docs/` is not in git.
- `CLAUDE.md` names README sections ("Where things are", "Checks and deploy"): keep those headings or update the
  references in the same branch.

**11.3 Which pages make the site as legal as it can be (research first, `docs/context/` for the result).**

Research, then a proposal to the owner, then the pages as content in the page editor. The research answers, with
sources (the Autoriteit Persoonsgegevens, the ACM, the KvK, wetten.overheid.nl, read at the time of the phase):

- **Privacyverklaring** (the site has `/privacy/`): check it against what the AVG asks (who is responsible and how to
  reach them; per processing its purpose and legal ground: Discord sign-in, the member card and scans, sign-ups,
  surveys, the contact form, Ko-fi, claims with an IBAN, push notifications, mail; how long each is kept; who receives
  data, such as Supabase, Discord, Ko-fi, the hosting, the mail provider, and whether any of it leaves the EEA; the
  rights of the person and the complaint to the AP; members under 16; security).
- **Cookieverklaring:** what the site and the dashboard store on a device (the Supabase session in `localStorage`, the
  `?terug=` address in `sessionStorage`, Pictionary's hint copy, the service worker's cache). Functional storage needs
  no consent, but must be told; anything that tracks (analytics, embeds such as YouTube or a Discord widget) needs
  consent first. Find every such embed in the blocks.
- **Disclaimer:** liability for the content, external links, and the rights to anime images and fan art on the site.
- **Voorwaarden for events and sign-ups**, beside the house rules (`/regels/`): cancelling, the waiting list, photos at
  events (portretrecht), and what happens with a ban.
- **Colofon / contact details:** what an organisation must show depends on its legal form; ask the owner whether DAC is
  a registered vereniging or stichting (KvK number, address) or not.
- Also look at: `security.txt` and a responsible-disclosure line, whether the AVG's register of processing applies, and
  the agreements with processors (internal, not pages).
- Claude drafts, the owner decides: the proposal says per page whether the law asks for it or it is good practice, and
  that the final texts need the owner's (or a lawyer's) review. The footer's small links ("Cookies", "Privacy") point at
  the pages once they exist.

**11.4 "Website gemaakt door Jeffrey Ullers" at the bottom of the site, linking to https://www.jeffreyullers.nl.**

- `readable-code.md` keeps real names out of code, with one exception (the copyright line in `LICENSE`). Ask the owner
  first, with the recommendation: a fixed line in the footer's bottom row in code (editors cannot remove it, and it
  shows on every page, also on pages with a footer of their own), and a second exception in `readable-code.md` for this
  credit. The alternative is a field in the footer's editor (the name stays out of the repository, but each footer must
  hold it and an editor can clear it).
- The link opens the maker's site; its story shows the line; check it on the site at every width.

**11.5 Structured data (JSON-LD) for the content blocks.**

What Next.js recommends (`node_modules/next/dist/docs/01-app/02-guides/json-ld.md`): a
`<script type="application/ld+json">` in the page, with `<` escaped (`.replace(/</g, '\\u003c')`) because
`JSON.stringify` does not sanitise. The owner's other project (`NEXT_TS_SETUP`, `src/stories/developers/Seo.mdx`)
shows the shape: one `JsonLd` basic that writes the script, an `Organization` node from the layout with a stable `@id`,
and a builder per block whose output joins one `@graph` for the page.

- **Filled in by itself:** each block that describes something schema.org knows gets a builder from its own props and
  the data its loader filled: an event (`Event`, with dates, place, image, the sign-up as `offers` when it has one), a
  list of events (`ItemList` of `Event`), a post (`NewsArticle` or `BlogPosting`), questions and answers (`FAQPage`),
  the site (`Organization`, `WebSite`), the page's place (`BreadcrumbList` from its address and menu). A block without a
  builder adds nothing.
- **Changed in the editor:** the page editor shows what the builder made and lets an editor change the fields that
  matter (name, description, image, dates), stored as an optional part of the block's props, and offers a page-level
  field for extra JSON-LD for an edge case, checked to be valid JSON with a schema.org `@context` before it saves.
  `content-blocks.md` ("Changing a prop") applies: new optional props need no data migration.
- **Where it lives:** decide with the reviewer before building, by `placing-code.md`: the builders are plain functions
  (`src/lib/content/`), registered once next to each block's entry in `contentBlocks.ts` (one list of blocks, not a
  second map); the page's `@graph` is assembled where the page is built (`src/data/content/livePage.ts`) and in the
  preview.
- **Privacy:** a builder uses only what the page already shows; no member data beyond it (the team block does not become
  `Person` nodes unless the owner says so).
- **Check:** the built pages' JSON-LD through the Schema.org validator and Google's Rich Results Test, one test for the
  escaping and for each builder with branches, and Storybook's "SEO and structured data" page (11.1) explains it.

## 7. Appendix A: every file and where it goes

**How to read it:**

- Measured on 9 December 2026.
- "Phase" is the phase that moves the file. For a file in a module folder that is always Phase 5, the branch of that
  folder.
- A name after "8:" is the name it gets in Phase 8; until then it keeps its own.
- Paths without `src/` start at `src/app/dashboard/` for the module folders, and at `src/` otherwise.

### Shared files (Phase 1 and Phase 4)

| Now | Goes to | Phase |
| --- | --- | --- |
| `notify` in `materials/components/Notification/Notification.tsx` | `lib/notify.ts` | 1 (done) |
| `app/dashboard/_data/useSave.ts` | `data/useSave.ts` | 1 (done) |
| `lib/supabase.ts`, `app/(site)/_data/getBuildSupabase.ts` | `data/supabase.ts` (no `'use client'`) | 1 (done) |
| `lib/uploadImage.ts` | `data/uploadImage.ts` | 4 |
| `lib/loadInPages.ts` | `data/loadInPages.ts` | 4 |
| `app/dashboard/_data/menuCounts.ts` | `data/menuCounts.ts` | 4 |
| `app/dashboard/_data/searchResults.ts` | `data/search.ts` | 4 |
| `app/dashboard/_data/dashboard.ts` | `data/me/viewer.ts` | 4 |
| `app/dashboard/_data/notifications.ts` | `data/notifications/notifications.ts` | 4 |
| `app/dashboard/_data/costs.ts` | `data/money/costs.ts` | 4 |
| `lib/loadOwnCard.ts` | `data/me/ownCard.ts` | 4 |
| `lib/loadLogPeople.ts` | `data/members/logPeople.ts` | 4 |
| `lib/buildMemberNameFilter.ts` | `data/members/buildMemberNameFilter.ts` (it builds a Supabase filter) | 4 |
| `lib/getCardBannerUrl.ts` | `data/members/cardBanners.ts` | 4 |
| `materials/contentBlocks/TeamGrid/loadTeam.ts` | `data/members/team.ts` | 4 |
| `lib/loadWhoGoes.ts`, `hooks/useWhoGoes.ts` | `data/events/whoGoes.ts`, and the hook in `data/events/useWhoGoes.ts` (the build refuses React's hooks in a file its server code imports) | 4 (done) |
| `lib/loadEvents.ts`: `EventRow`, `LoadedEvent`, `countEventList`, `loadEvents`, `eventsQuery`, `toEventListItem`, `getEventPhotoUrl` | `data/events/events.ts` | 4 |
| `lib/loadEvents.ts`: `buildEventPageUrl`, `buildEventSiteUrl` | `lib/events/buildEventUrls.ts` | 4 |
| `lib/loadConvention.ts`: the types, `loadConvention`, `conventionQuery` | `data/events/convention.ts` | 4 |
| `lib/loadConvention.ts`: `countShortBy`, `findRosterGaps`, `buildStaffDay`, `buildRosterDays`, `OwnShift`, `findNextOwnShift` | `lib/events/calculateRoster.ts` | 4 |
| `lib/loadConvention.ts`: `countOwnPacking` | `lib/events/countOwnPacking.ts` | 4 |
| `lib/loadConvention.ts`: `formatBlockCount` | `lib/events/formatBlockCount.ts` | 4 |
| `lib/loadConvention.ts`: `formatTimeSpan`, `formatDayTitle`, `formatWeekday` | `lib/formatDates.ts` | 4 |
| `lib/loadConvention.ts`: `buildMyBlocksUrl`, `buildPackingUrl`, `buildScannerUrl`, `buildRosterUrl` | `lib/events/buildEventUrls.ts` | 4 |
| `materials/contentBlocks/loadSiteEvents.ts` | `data/events/siteEvents.ts`; it also exports a build-time function that passes `getBuildSupabase()` itself, which `(site)/events/[slug]/page.tsx` calls | 4 |
| `materials/contentBlocks/{EventDetail/loadEvent,EventGrid/loadEventGrid,EventListBlock/loadEventList,EventTimeline/loadEventTimeline,WeeklyEventTabs/loadWeeklyEventTabs}.ts` | `data/events/eventBlocks.ts`; `contentBlocks.ts` imports from there | 4 |
| `materials/contentBlocks/loadSitePosts.ts` | `data/content/sitePosts.ts`; with a build-time function for `(site)/nieuws/[slug]/page.tsx`, as above | 4 |
| `materials/contentBlocks/{PostGrid/loadPostGrid,PostOverview/loadAllPosts}.ts` | `data/content/postBlocks.ts` | 4 |
| `materials/contentBlocks/SupporterList/loadSupporters.ts` | `data/money/supporters.ts` | 4 |
| `lib/loadMoney.ts`: `loadMoneyEvents`, `moneyEventsQuery` | `data/money/moneyEvents.ts` | 4 |
| `lib/loadMoney.ts`: `loadMoneyPeople` | `data/money/moneyPeople.ts` | 4 |
| `lib/loadMoney.ts`: `COST_COLUMNS`, `toCostRow` | `data/money/costs.ts` | 4 |
| `lib/loadMoney.ts`: `toClaimRow`, `ClaimSummary` | `data/money/claims.ts` (`geld/_data/claims.ts` joins it in Phase 5) | 4 |
| `lib/loadMoney.ts`: `CostRow`, `MoneyEvent`, `ClaimRow`, `IncomeRow`, `MoneyPerson` | the component that shows each (2.2), or the data file that returns it when no component shows it as is | 4 |
| `lib/loadMoney.ts`: `COST_CATEGORIES` + `CostCategory`, `INCOME_KINDS` + `IncomeKind`, `CLAIM_STATUSES` + `ClaimStatus`, `maskIban`, `buildClaimSteps`, `buildClaimUrl` | `lib/money/costCategories.ts`, `incomeKinds.ts`, `claimStatuses.ts`, `maskIban.ts`, `buildClaimSteps.ts`, `buildClaimUrl.ts` | 4 |
| `lib/loadMoney.ts`: `isPicture` | `lib/isPicture.ts` | 4 |
| `lib/loadMoney.ts`: `getFirstName` | `lib/members/getFirstName.ts` (merged with the other one in Phase 7) | 4 |
| `lib/getStanding.ts`, `lib/getTeamGroup.ts` | `lib/members/` | 4 |
| `lib/internalRoles.ts`, `lib/getDetailText.ts` | `lib/access/` | 4 |
| `lib/messageTopics.ts` | `lib/messages/` | 4 |
| `lib/eventKinds.ts` | `lib/events/` | 4 |
| `lib/surveyStatus.ts` | `lib/surveys/` | 4 |
| `lib/blockEditor.ts`, `lib/pageVersion.ts` | `lib/content/` | 4 |
| the `submit_form_message` call in `materials/contentBlocks/ContactForm/ContactForm.tsx` | `data/messages/contactForm.ts`, which imports the Supabase client only when someone sends, as `useWhoGoes` does | 6 |
| `materials/dashboard/DashboardSearch/useHotkey.ts` | `hooks/useHotkey.ts` | 4 |
| `materials/components/MemberCard/createCardScene.ts` | `lib/members/createCardScene.ts` | 4 |
| `lib/{dashboardModules,classNames,cleanSearch,buildSiteUrl,downloadFile,formatDates,formatEuros,getFileName,getImageUrl,getStartOfWeek,makeAddressPart,resizeImage,responsive}.ts`, `lib/imageWidths.mjs` | stay (generic) | |
| `hooks/{useDashboard,useDebouncedValue,useHaptics,useMediaQuery,useOverlay}.ts` | stay | |
| the 26 components in `materials/dashboard/` | stay (shapes, 2.2) | |
| `materials/dashboard/dashboardStyles.ts`, `materials/contentBlocks/contentBlocks.ts` | stay | |

### The dashboard's own folder (Phase 5, branch 1)

| Now | Goes to |
| --- | --- |
| `layout.tsx`, `layout.scss` | stay: providers, the session gate, the shell. Its `auth` calls → `data/me/session.ts` in Phase 6 |
| the `NotificationsPanel` inside `layout.tsx` | `materials/dashboard/notifications/NotificationsPanel` |
| the `SearchDialog` inside `layout.tsx` | stays in the layout until Phase 8, then `DashboardSearch` takes its results as props and the layout keeps the query |
| `meldingen/page.tsx` | `notifications/NotificationsPage` (branch 5) |
| `handboek/page.tsx`, `help/page.tsx` | stay: they render `PlaceholderPage` |

### `leden` → members

| Now | Goes to |
| --- | --- |
| `leden/_data/{bans,dossier,links,log,members,notes,tickets,warns}.ts` | `data/members/` (same names) |
| `leden/_parts/{BanDialog,MemberHistory,MemberList,MemberOverviewTab,RevokeWarnDialog,TicketRows,WarnDialog}.tsx` | `materials/dashboard/members/<Name>/` |
| `leden/_parts/LinkDialog.tsx`, `LinksTab.tsx`, `NotesTab.tsx` | `materials/dashboard/members/`; 8: `MemberLinkDialog`, `MemberLinksTab`, `MemberNotesTab` |
| `leden/page.tsx` | `members/MembersPage` |
| `leden/bans/page.tsx` | `members/BansPage` |
| `leden/lid/page.tsx`, `lid/dossier.scss` | `members/DossierPage` |
| `leden/logboek/page.tsx` | `members/MemberLogPage` |
| `leden/tickets/page.tsx` | `members/TicketsPage` |
| `leden/tickets/ticket/page.tsx`, `ticket.scss` | `members/TicketPage` |
| `leden/members.scss` | `materials/dashboard/members/members.scss`, split in Phase 8 |

### `beheer` → access

| Now | Goes to |
| --- | --- |
| `beheer/_data/access.ts`, `auditLog.ts` | `data/access/` |
| `beheer/_data/internalRoles.ts` | `data/access/internalRoles.ts`; its member search (`searchMembersWithAccount` and its query) → `data/members/memberSearches.ts` |
| `beheer/_parts/{GiveRoleDialog,SaveAccessDialog}.tsx` | `materials/dashboard/access/` |
| `beheer/page.tsx`, `roles.scss` | `access/RolesPage` (the page is "Rollen") |
| `beheer/interne-rollen/page.tsx`, `internal-roles.scss` | `access/InternalRolesPage` |
| `beheer/logboek/page.tsx`, `audit-log.scss` | `access/AuditLogPage` |
| `beheer/koppelingen/page.tsx` | stays: it renders `PlaceholderPage` |
| `beheer/manage.scss` | `materials/dashboard/access/manage.scss`, split in Phase 8 |

### `berichten` → messages

| Now | Goes to |
| --- | --- |
| `berichten/_data/{forms,mail,mailboxes,messages,openAttachment}.ts` | `data/messages/` |
| `berichten/_parts/useMarkReadOnOpen.ts` | `hooks/useMarkReadOnOpen.ts` (it takes the save as an argument) |
| `berichten/_parts/{Conversation,Inbox}.tsx` | `materials/dashboard/messages/`; 8: `MessageConversation`, `MessageInbox` |
| `berichten/page.tsx` | `messages/FormsPage` |
| `berichten/mail/page.tsx` | `messages/MailPage` |
| `berichten/mailboxen/page.tsx` | `messages/MailboxesPage` |
| `berichten/messages.scss` | `materials/dashboard/messages/messages.scss`, split in Phase 8 |

### `jij` → me

| Now | Goes to |
| --- | --- |
| `jij/_data/{account,ownClaims,ownDetails,ownEvents,push}.ts` | `data/me/` |
| `jij/_parts/getMeHeader.ts` | `lib/me/getMeHeader.ts` |
| `jij/_parts/{BannerField,DeleteAccount,DownloadOwnData,ReceiptCamera,StandingHistory}.tsx` | `materials/dashboard/me/` |
| `jij/_parts/MyEvents.tsx` | `materials/dashboard/me/`; 8: `OwnEvents` |
| `jij/page.tsx`, `own-overview.scss` | `me/OwnOverviewPage` |
| `jij/gegevens/page.tsx`, `own-details.scss` | `me/OwnDetailsPage` |
| `jij/meldingen/page.tsx` | `me/NotificationSettingsPage` |
| `jij/declaraties/page.tsx`, `own-claims.scss` | `me/OwnClaimsPage` |
| `jij/declaraties/declaratie/page.tsx`, `own-claim.scss` | `me/OwnClaimPage` |
| `jij/declaraties/nieuw/page.tsx`, `new-claim.scss` | `me/NewClaimPage` |

### `geld` → money

| Now | Goes to |
| --- | --- |
| `geld/_data/{claims,costsOfYear,yearOverview}.ts` | `data/money/` (`claims.ts` joins the file Phase 4 started) |
| `geld/_data/incomes.ts` | `data/money/incomes.ts` (it joins the file Phase 4 started); its member search (`searchMoneyMembers` and its query) → `data/members/memberSearches.ts` |
| `geld/_data/getCostGroup.ts` | `lib/money/getCostGroup.ts` |
| `geld/_parts/formatSignedEuros.ts` | a second export of `lib/formatEuros.ts` |
| `geld/_parts/{ClaimPanel,ClaimsPrint,CostsOfYear,IncomeDialog,KofiLinkDialog,YearOverview}.tsx` | `materials/dashboard/money/` |
| `geld/_parts/Receipt.tsx`, `ReceiptCard.tsx`, `RejectDialog.tsx` | `materials/dashboard/money/`; 8: `ClaimReceipt`, `ClaimReceiptCard`, `RejectClaimDialog` |
| `geld/page.tsx`, `costs.scss` | `money/CostsPage` |
| `geld/declaraties/page.tsx`, `claims.scss` | `money/ClaimsPage` |
| `geld/declaraties/declaratie/page.tsx`, `claim.scss` | `money/ClaimPage` |
| `geld/evenement/page.tsx` | `money/EventMoneyPage` |
| `geld/inkomsten/page.tsx`, `incomes.scss` | `money/IncomesPage` |
| `geld/jaaroverzicht/page.tsx`, `year-overview.scss` | `money/YearOverviewPage` |
| `geld/money.scss` | `materials/dashboard/money/money.scss`, split in Phase 8 |

### `evenementen` → events (and two survey files)

| Now | Goes to |
| --- | --- |
| `evenementen/_data/{event,eventCosts,eventDraft,packing,programme,roster,scan,signups,staff}.ts` | `data/events/` (`event.ts` merged into `events.ts` in Phase 6) |
| `evenementen/_data/hosts.ts` | `data/members/memberSearches.ts` |
| `evenementen/_data/afterCon.ts`: `afterConQuery` and its loader | `data/events/afterCon.ts` |
| `evenementen/_data/afterCon.ts`: `conSurveyQuery`, `SurveyToSend`, `loadSurveyToSend`, `useCreateConSurvey`, `useSendConSurvey` | `data/surveys/conSurvey.ts` |
| `evenementen/_parts/{AddStaffDialog,AfterCon,ConOverview,ConPlanning,DeleteEventDialog,EventCosts,EventPreview,EventTeamOverview,EventsOverview,ProgrammeCard,RosterTab,SignUpCard,SignupList,StaffTab}.tsx` | `materials/dashboard/events/` |
| `evenementen/_parts/Person.tsx`, `PhotoField.tsx`, `PublishChecklist.tsx`, `PublishDialog.tsx` | `materials/dashboard/events/`; 8: `ConStaffPerson`, `EventPhotoField`, `EventPublishChecklist`, `PublishEventDialog` |
| `evenementen/_parts/ConSurvey.tsx` | `materials/dashboard/surveys/ConSurvey` |
| `evenementen/page.tsx` | `events/EventsPage` |
| `evenementen/aanmeldingen/page.tsx`, `signups.scss` | `events/OwnSignupsPage`; 8: its class `.signups` → `.own-signups` |
| `evenementen/concepten/page.tsx` | `events/DraftEventsPage` (2.7) |
| `evenementen/evenement/page.tsx`, `event.scss` | `events/EventPage` |
| `evenementen/meenemen/page.tsx`, `packing.scss` | `events/PackingPage` |
| `evenementen/mijn-blokken/page.tsx`, `my-blocks.scss` | `events/OwnBlocksPage`; 8: its class `.my-blocks` → `.own-blocks`, and the example in `scss.md` rule 2 with it |
| `evenementen/plannen/page.tsx`, `plan-event.scss` | `events/PlanEventPage` |
| `evenementen/scannen/page.tsx`, `badge-scan.scss` | `events/BadgeScanPage` |
| `evenementen/events.scss` | `materials/dashboard/events/events.scss`, split in Phase 8 |

### `inhoud` → content and surveys

| Now | Goes to |
| --- | --- |
| `inhoud/_data/{contentPeople,media,posts,sitePages,thanks}.ts` | `data/content/` |
| `inhoud/_data/siteLinks.ts` | `loadSiteLinks` → `data/content/siteLinks.ts`; `findSiteLinks` → `lib/content/findSiteLinks.ts` |
| `inhoud/_data/eventChoices.ts` | `data/events/eventChoices.ts` |
| `inhoud/_data/surveys.ts` | `data/surveys/surveys.ts` |
| `inhoud/_data/pageBlocks.ts`, `findPathProblem.ts` | `lib/content/` (with the block-list exception of 2.4) |
| `inhoud/_parts/findClickedField.ts` | `lib/content/findClickedField.ts` |
| `inhoud/_parts/getSiteHost.ts` | a second export of `lib/buildSiteUrl.ts` |
| `inhoud/_parts/useDragOrder.ts`, `useEditHistory.ts` | `hooks/` |
| `inhoud/_parts/{AddBlockDialog,BlockContextMenu,BlockFields,BlockIcon,BlockList,MediaPicker,PageDiff,PageEditorBar,PageSettingsPanel,PageVersionList,PostBodyEditor,PostSettings,PreviewScreen,SendPageDialog,SitePreview}.tsx` | `materials/dashboard/content/` |
| `inhoud/_parts/EventField.tsx`, `ImageField.tsx`, `TypedField.tsx` | `materials/dashboard/content/`; 8: `BlockEventField`, `BlockImageField`, `BlockTypedField` |
| `inhoud/_parts/{SurveyEditor,SurveyExportDialog,SurveyResults,SurveySettingsDialog}.tsx` | `materials/dashboard/surveys/` |
| `inhoud/_parts/QuestionBars.tsx`, `QuestionDialog.tsx`, `QuestionList.tsx`, `OpenAnswerList.tsx` | `materials/dashboard/surveys/`; 8: `SurveyQuestionBars`, `SurveyQuestionDialog`, `SurveyQuestionList`, `SurveyOpenAnswerList` |
| `inhoud/page.tsx`, `site-pages.scss` | `content/SitePagesPage` |
| `inhoud/pagina/page.tsx`, `page-editor.scss` | `content/PageEditorPage`; its autosave and step RPCs became plain functions in `data/content/sitePages.ts` in Phase 5 (a subject's page may not call Supabase), saves in Phase 6 |
| `inhoud/posts/page.tsx` | `content/PostsPage` |
| `inhoud/posts/post/page.tsx`, `post.scss` | `content/PostPage` |
| `inhoud/media/page.tsx`, `content-media.scss` | `content/MediaPage` |
| `inhoud/enquetes/page.tsx` | `surveys/SurveysPage` |
| `inhoud/enquetes/enquete/page.tsx`, `survey.scss` | `surveys/SurveyPage` |
| `inhoud/enquetes/enquete/antwoorden/page.tsx`, `open-answers.scss` | `surveys/SurveyAnswersPage`; 8: `getOpenAnswersHeader` → `getSurveyAnswersHeader`, its class `.open-answers` → `.survey-answers` |
| `inhoud/content.scss` | `materials/dashboard/content/content.scss`; the survey pages import it from there until Phase 8 splits it |

### `(start)` → start

| Now | Goes to |
| --- | --- |
| `(start)/_data/{start,leadersStart}.ts` | `data/start/` |
| `(start)/_parts/{ConDay,LeadersStart,StartCards}.tsx` | `materials/dashboard/start/`; 8: `StartCards` holds `NextShiftCard` and `EventsCard`, each becomes a component of its own (names with their subject word: the owner's call) |
| `(start)/page.tsx`, `start.scss` | `start/StartPage` |

### `apps` → apps and pictionary

| Now | Goes to |
| --- | --- |
| `apps/pictionary/_data/loadAnimeCatalog.ts` | `loadAnimeCatalog`, `loadAnimeCharacters` → `data/pictionary/animeCatalog.ts`; `getDisplayTitle`, `TYPE_NAMES`, `getAnimeFacts`, `getCharacters` → `lib/pictionary/readAnimeCatalog.ts` |
| `apps/pictionary/_data/loadAnimeHints.ts` | `loadAnimeHints` and `keepHintListOnDevice` → `data/pictionary/animeHints.ts` (the copy on the device is read and written under one key there); `addSavedHints`, `findAnimeHints`, `findAnimeWiki`, `hasHintPicture` → `lib/pictionary/findAnimeHints.ts` |
| `apps/pictionary/_data/{loadAnimeDescription,loadWikiPictures,saveAnimeHints,useWikiPictures}.ts` | `data/pictionary/` (the loads become queries in Phase 9) |
| `apps/pictionary/_data/{animeDeck,animeFilters,buildHints,drawableTags,getImageSearchUrl,searchAnime,savedRound,pictionarySettings}.ts` | `lib/pictionary/` |
| `apps/pictionary/_parts/{downloadDrawing,renderDrawing,publicScreen}.ts` | `lib/pictionary/` |
| `apps/pictionary/_parts/isKeyTaken.ts` | `lib/isKeyTaken.ts` (generic; `useHotkey` uses it in Phase 7) |
| `apps/pictionary/_parts/{useDrawingCanvas,usePublicScreen}.ts` | `hooks/pictionary/` |
| `apps/pictionary/_parts/useSwipeGesture.ts` | `hooks/useSwipeGesture.ts` |
| `apps/pictionary/_parts/{AnimeCard,AnimeChooser,AnimeLibrary,AnimeResults,AnimeRow,AnimeStack,CatalogLoading,CompactHints,DrawingCanvas,DrawingView,FilterSheet,HintEditor,HintPictures,HintTile,HintsHead,PictionaryBar,RoundDrawing,RoundIntro,RoundResult,SettingsDialog}.tsx` (20) | `materials/dashboard/pictionary/`; 8: `SettingsDialog` → `PictionarySettingsDialog` |
| `apps/_parts/AppCard.tsx` | `materials/dashboard/apps/AppCard` |
| `apps/page.tsx`, `apps.scss` | `apps/AppsPage` |
| `apps/pictionary/page.tsx`, `pictionary.scss` | `pictionary/PictionaryPage`; `pictionary.scss`, which the screen page imports too, in `materials/dashboard/pictionary/` (split in Phase 8) |
| `apps/pictionary/scherm/page.tsx`, `public-screen.scss` | `pictionary/PictionaryScreenPage` |

### `(site)`, `enquete`, `account-verwijderd` and the other routes

| Now | Goes to |
| --- | --- |
| `(site)/_data/loadPage.ts` | `data/content/livePage.ts` (with the block-list exception of 2.4) |
| `(site)/_data/buildPageFrame.ts` | `data/content/pageFrame.ts` |
| `(site)/_data/buildNavigation.ts` | `lib/content/buildNavigation.ts` |
| `(site)/_data/loadTeamFaces.ts` | `data/members/team.ts` |
| `(site)/_data/loadPreview.ts` | `data/content/preview.ts` |
| `(site)/_parts/PageBlocks.tsx` | `materials/site/PageBlocks` |
| `(site)/_parts/ConnectedEvent.tsx` | `materials/site/ConnectedEvent` |
| `(site)/_parts/SignIn.tsx`, `login/sign-in.scss` | `materials/site/SignIn` (its stylesheet `SignIn.scss`, imported by `login/page.tsx`) |
| `(site)/_parts/Preview.tsx`, `PreviewDragLabel.tsx`, `voorbeeld/Preview.scss` | `materials/site/Preview` (stylesheet imported by `voorbeeld/page.tsx`), `materials/site/PreviewDragLabel` |
| `(site)/[[...slug]]/page.tsx`, `events/[slug]/page.tsx`, `nieuws/[slug]/page.tsx`, `login/page.tsx`, `voorbeeld/page.tsx` | stay routes with their bodies (2.7). The `events` and `nieuws` routes call the build-time functions of `data/events/siteEvents.ts` and `data/content/sitePosts.ts` |
| `enquete/_data/loadSurveyFill.ts` | `data/surveys/surveyFill.ts` |
| `enquete/_parts/SurveyFill.tsx`, `QuestionStep.tsx`, `enquete/survey-fill.scss` | `materials/site/SurveyFill` (stylesheet imported by `enquete/page.tsx`), `materials/site/SurveyQuestionStep` |
| `enquete/page.tsx` | stays the route; it renders `SurveyFill` |
| `account-verwijderd/page.tsx`, `account-deleted.scss` | `materials/site/AccountDeletedPage` (`'use client'`, re-exported by the route; stylesheet imported by the route); its `signOut` is `signOutOnThisDevice` in `data/me/session.ts` (Phase 5) |
| `app/layout.tsx`, `(site)/layout.tsx`, `not-found.tsx`, `not-found.scss`, `manifest.ts` | stay (Next.js special files) |

## 8. Appendix B: the rule texts

Write these into the files of section 5, in the project's own style (`readable-code.md`). The content is here; the
sentences are the writer's.

**placing-code.md**

- "Where a file goes": the table of 2.2 and its bullets, then "The subjects" (2.3), "Who may import whom" (2.4, with
  `'use client'`), and the names of 2.5.
- "Move out only on real reuse" is replaced by: "A file never moves because a second screen uses it; something another
  subject needs is imported where it is."
- "A part places, a component draws" is replaced by "A shape or a subject's part":
  - Before drawing something by hand, look for a component that draws it (the skill component-docs), in the tiers and
    in every subject folder.
  - A shape any screen can fill with props is a tier component.
  - What is written for one subject's screens lives in that subject's folder, and another subject imports it there.
  - Something drawn by hand in two places becomes one tier component.
- "While the code is being moved":
  - "Status" at the top of `.claude/plans/move-to-materials-and-data.md` lists what has its new place.
  - Until a folder is listed, a change in it keeps the folder's present shape: a new file goes beside the others and
    is written like them, and nothing is moved in passing.
  - Until Phase 8 has reached a subject, its components may lack a story and a stylesheet of their own, and its page
    components import the stylesheets they imported as pages.

**dashboard-pages.md**

- "The parts of a page":
  - the loader and query live in `src/data/<subject>/<topic>.ts`;
  - the page is `src/materials/dashboard/<subject>/<Name>Page/`, re-exported by its route file, with `'use client'`;
  - a save lives in its topic file;
  - `useSave` lives in `src/data/useSave.ts`.
- "The files in `_data/`" becomes "The files in `src/data`".
- A header helper used by several pages lives in `src/lib/<subject>/`.
- A list query whose key holds a search keeps the previous result (`keepPreviousData`).
- A new page adds its address to `src/data/pageQueries.ts`.
- The paragraph on `'use client'` follows 2.4.

**components.md**

- A component in `materials/dashboard/<subject>/` or `materials/site/` may read a query and call a save from
  `src/data`. Its story answers its requests with Mock Service Worker (`parameters.msw`). It gets one story per state its page draws (loaded,
  empty, missing, failed), as the exception to "No state stories". A tier component never does either.
- Loading, fading in and fetching ahead are done by `DashboardPage`, `Media`, `Avatar` and `Link` (2.10). No other
  component handles them itself.

**scss.md**

- A component's stylesheet is `<Name>.scss` in its folder, with one main class, the component's name.
  - A dashboard component's is listed in `dashboardStyles.ts`.
  - A site screen's is imported by the route that shows it.
- The lines that put a part's styles in its page's stylesheet, a module stylesheet named after the module key, and
  "Only the page … imports a stylesheet" go, after "While the code is being moved" no longer needs them (Phase 10).
  Until then they hold for code that has not moved.
- Movement for loading and entering lives in `DashboardPage.scss` and `Media.scss` only (2.10), and stops under
  `prefers-reduced-motion`.

**content-blocks.md**

- A block's loader lives in `src/data/<subject>/`, and `contentBlocks.ts` imports it.
- `data/content`, `data/events` and `lib/content` may import the block list at run time (2.4).

## 9. Appendix C: checks for every sub-phase

1. **Inventory first:**
   - `find src -type f \( -path '*/_parts/*' -o -path '*/_data/*' \) | sort`
   - `grep -rlnE "getSupabase|getBuildSupabase|supabase-js|[^a-zA-Z.]fetch\(" src | sort` (the pattern skips
     `.refetch(`)
   - `find src/lib src/hooks src/data -type f | sort`
   - `ls src/materials/dashboard`

   Compare the result with appendix A.
2. **`npm run check`:** `node -v` (26), then `npm run check` (tsc, eslint, knip, names). Read the whole output, never
   a `tail`.
3. **`npm run build`:** `'use client'`, the route re-exports and the site's build routes only fail there. Next.js 16
   lets a build run beside the owner's dev server.
4. **On screen.**
   - **Which server.** Next.js 16 does not start a second `next dev` on the same project. Either serve the build on
     another port (`npx serve@latest out --listen 3001`, the command `npm run start` uses on 3000), or ask the owner
     to use their dev server.
   - **What to open.** Every page the sub-phase touched, on the test project, signed in as a member who may edit.
   - **Signing in.** Ask the owner how to sign in. Never read `.env.local`.
   - **Saves.** A save writes to the test project, so ask the owner at that moment before running one.
   - **What must hold.** Moves and renames change nothing on screen. A style change goes through the skill
     compare-before-after.
5. **Storybook,** for a change in `materials`:
   - `npm run build-storybook` (never a second dev Storybook beside the owner's), then the skill test-stories.
   - After a visible change, tell the owner about `/ui-review`.
6. **A migration** (Phase 2): `supabase test db`.
7. **Review:** the skill review-changes. Fix every "must" and "should", or put it to the owner.
8. **Report:** what was run with its output, what was checked on screen, and which rows of appendix A were done.

**The order of work for every branch**, with what was learned while doing it (10 December 2026):

1. A baseline before the first change: the two structure scans, if this machine has them
   (`python3 docs/context/controles/ownclass.py src` and `innerscan.py src`, saved to the scratchpad), and for a change
   that must look the same, the skill compare-before-after.
2. Build; moves with a script that rewrites the imports (one existed in the scratchpad as `tools/move.mjs`: a map of
   `old -> new` per line, it moves the files and rewrites every import specifier in `src`, `.storybook` and `scripts`,
   then lists comments that still name an old path). Then `npx eslint --fix` for the import order.
3. Section 9, steps 2 to 4; the scans again (a new finding is a fault, `scss.md` rule 2); read every diff against
   `readable-code.md` ("Reviewing a file") and `scss.md`.
4. The skill review-changes: brief the `architecture-reviewer` with the intent and the files, check each finding in the
   code before acting on it, fix every must and should or note it for the owner.
5. Commit and merge by every step of `.claude/skills/commit-and-merge/SKILL.md`, with this phase's status line added
   in the same branch. Write the message to a file first and run `git commit -F <file>` in a Bash call of its own: the
   project's hook checks the file before the call runs, so a file made in the same call does not exist yet. "Why"
   gives the reason, never who wanted it. Follow both deploys; after a migration, the deploy log must show "Applying
   migration …" and the test site is checked.
6. Update `docs/context/VOORTGANG.md` ("Nu bezig") after every merge, and go on with the next sub-phase.

Things that went wrong once, and what to do instead:
- **A stale branch name.** `git switch -c` fails when an old local branch has the name; pick another name. Deleting
  branches (local or on GitHub) is refused by the permission check: leave them and tell the owner.
- **Stale route types.** After moving a route folder, `npm run check` fails on `.next/types` or `.next/dev/types`:
  run `npx next typegen` and let a dev server start once; never remove `.next` while a dev server runs.
- **The dev server's server side** may serve an old version of a component that the site's pages draw; check with
  `npm run build` and the files in `out/`.
- **The local database** can hold a migration that is in no file (another session's work). Then
  `supabase migration up --local` refuses: apply the new SQL with `psql` in the database container instead of
  `supabase db reset`, which would wipe that work, and date the new migration after it.
- **Signed-in checks:** Next.js refuses a second `next dev`; a built site signs in only on port 3000. A signed-in Chrome
  profile is copied (`cp -R`, never moved or removed) from an earlier scratchpad; ask the owner to sign in when none
  works, never read `.env.local`. Public pages of the built site can be served on another port
  (`npx serve@latest out --listen 3001`) without signing in.
- **A signed-in test script refuses every write, and also `/auth/v1/logout`:** letting `/auth/v1/` through for the
  session would let "Uitloggen" end every session of the test account on the test project (`signOut()` defaults to
  scope `'global'`). Never click "Uitloggen" in a test.
- **Never use a copy of a signed-in profile beside the original.** Supabase rotates the refresh token: the copy renews
  the session, the original then holds a used token, and Supabase ends the whole session (10 December 2026: the oyabun
  test profile was signed out this way). A sign-out test needs a profile signed in for that test alone; ask the owner.
- **A check on lazy pictures** must scroll every scroller first (the site scrolls inside its frame, not the window).
- **Proving a move changed no style:** the test site runs `develop` from before the branch, so it is the "before". A
  script (`tools/route-css.py` in the scratchpad) collects every CSS rule a built page can load, from its HTML and the
  scripts it names, once from `https://test.dutchanimecommunity.nl` and once from the new `out/`, and the two sorted
  sets must be equal per page. The HTML alone links only the shared stylesheets; a page's own come through its
  scripts.
- **A hook that loads** stays in a file of its own when a loader beside it is imported by the build's server code: the
  build refuses a module that uses `useEffect` or `useState` in that graph (`src/data/events/useWhoGoes.ts` beside
  `whoGoes.ts`).
- **The split tool** (`tools/split.py` in the scratchpad: a plan of target file → exported names; private helpers follow
  their only user; a private type another target needs too is exported where it stands and imported there, never
  copied) moves declarations with the comments right above them and rewrites every import. A file header is not
  carried: write each new header from the source's own header, keeping its facts, and check every name it mentions
  exists (`grep`); then read the result.

## 10. Not in this plan

- Changing what a screen does or says, except where section 4 or Phase 7 names it and the owner agrees.
- Database changes other than the migration of Phase 2.
- The inside of the page editor (shared field pieces, one validation per field) beyond moving and splitting it.
- New packages, except MSW if the owner chooses it (3.2 #3).
