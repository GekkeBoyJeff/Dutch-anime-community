---
paths:
  - src/**
---

# Placing code

What a piece of code is, and what it is about, decide where it lives; how many screens use it never does. With one
rule, a newcomer finds any file in one guess, and a file never moves because a second screen starts to use it.

## Where a file goes

Take the first row that fits:

| What it is | Where it lives | Example |
| --- | --- | --- |
| It talks to anything outside the browser or the build (a Supabase table, RPC, storage, auth, an Edge Function, `fetch`); or it is a query (`xQuery()`), a save (`useX`), or a function that turns a stored row into what a component shows (`toX`) | `src/data/<subject>/<topic>.ts` | `src/data/money/claims.ts` |
| The same, generic for the whole layer: the clients, `useSave`, image upload, paging, the menu counts, the search, the map of address to query | `src/data/<name>.ts` | `src/data/useSave.ts` |
| A page, or a part written for one subject's screens: a section, tab, dialog or card | `src/materials/dashboard/<subject>/<Name>/` | `src/materials/dashboard/money/RejectClaimDialog/` |
| A screen of the public site, outside the content blocks, that reads data or signs in | `src/materials/site/<Name>/` | `src/materials/site/SignIn/` |
| A shape for any screen: it takes props and reads no data | `src/materials/<tier>/<Name>/` (`basics`, `components`, `forms`, `structures`, `contentBlocks`, `dashboard`) | `src/materials/dashboard/DataTable/` |
| A React hook without markup and without data | `src/hooks/use<Thing>.ts`, or `src/hooks/<subject>/` when it is about one subject | `src/hooks/useDebouncedValue.ts` |
| A plain function, a constant, settings, or a type that is not a stored row and not a component's props | `src/lib/<verbThing>.ts`, or `src/lib/<subject>/` when it is about one subject | `src/lib/formatDates.ts`, `src/lib/events/calculateConDay.ts` |
| An address | `src/app/…/page.tsx`: one line that re-exports its page component | `src/app/dashboard/leden/bans/page.tsx` |
| A page of the explanation in Storybook (how the framework works, for designers and developers) | `src/stories/<Name>.mdx`, the developers' pages in `src/stories/developers/` | `src/stories/developers/AddingThings.mdx` |

- **A subject with a module** has everything in `src/modules/<subject>/`; so far `members`, and `dashboard` for what brings
  all subjects together (the search, the counts in the menu, what a page loads ahead). Its screens are in `pages/`, its
  other components in `components/`, and its `data/`, `lib/` and `hooks/` hold what the table gives to `src/data/<subject>/`,
  `src/lib/<subject>/` and `src/hooks/<subject>/`. A component that knows something of the subject goes there too, also when
  others use it (`MemberCard`). Addresses stay shared, in `src/lib/urls/`. The other subjects follow, one by one.
- **A file never moves because a second screen uses it.** Something another subject needs is imported where it is.
- **Generic, or about one subject,** is decided by what the file is about, not by who uses it: `useDragOrder` orders
  any list (generic), `useDrawingCanvas` draws a Pictionary drawing (`pictionary`).
- **A component's folder** holds its `.tsx`, `.scss` and `.stories.tsx`, and for a content block its `.editor.ts`.
  Anything else in it is a hook (`src/hooks`), a function (`src/lib`) or a loader (`src/data`). The components a
  structure is built from (`structures/Article/`) and the `.editor.ts` of what the page editor edits outside the blocks
  (`Section`, `SectionHead`, `Actions`, `Navigation`, `Footer`) stay where they are.
- **A helper that only one file uses** and that is not worth a name of its own stays inside that file. Once it is a
  file of its own, it goes where the table says.
- **Types follow what they describe.** What one component shows (its props, one item of its list, what a dialog hands
  back) is a type that component exports; a loader returns its data in that shape (`import type` from `materials`). A
  loader's whole return stays in its data file (`LoadedPost`), and so does a stored row: `Tables<>` or `QueryData<>`
  (`dashboard-pages.md`). A shape several components show (a dossier's member, a warn) stays with the loader that
  makes it.
- **The app's own pages stay route files** where Next.js needs them to: the site's build routes keep
  `generateStaticParams`, metadata and their build-time loads; the layouts hold the providers and the session check.
- **The provider of a layout that is a server component** is a client file beside it, because a server component
  holds no browser state: the root layout's query cache is `src/app/QueryCacheProvider.tsx`.

## The subjects

A subject is one English word: the folder name in `src/data`, `src/materials/dashboard`, `src/lib` and `src/hooks`,
and in `src/data` the first word of every query key, the subject of the rows that file loads. So `refresh:
[['money']]` refreshes everything about money and nothing else. Every member search lives in `src/modules/members/data/`, also
when another subject's screen uses it, because it loads members; `me` holds what only the signed-in member loads about
themselves.

| Subject | What belongs to it | Menu module |
| --- | --- | --- |
| `access` | who may open and change what, internal roles, the audit log | Beheer |
| `apps` | the Apps overview | Apps |
| `cons` | the conventions DAC goes to: their contacts, what was agreed, Praktisch, their documents, which editions are theirs | Cons |
| `content` | site pages and their versions, the page editor, posts, media, thanks, site links, the site's frame and navigation | Inhoud |
| `events` | events, con editions and their days, blocks, roster, programme, packing, sign-ups, staff, scans, an event's costs, who goes | Evenementen |
| `me` | the signed-in member: the viewer, own details, own claims, own events, own card, the account, push, the session | Jij, the layout, sign-in |
| `members` | members and every member search, the dossier, bans, warns, notes, links, the team | Leden |
| `messages` | forms, mail, mailboxes, conversations, attachments, the contact form | Berichten |
| `money` | claims, costs, incomes, the year overview, receipts, supporters | Geld |
| `notifications` | the notifications and marking them read | Meldingen |
| `pictionary` | Anime Pictionary: catalog, hints, rounds, settings | Apps › Pictionary |
| `start` | what Start shows that no other subject holds | Start |
| `surveys` | surveys, questions, answers, results, filling one in | Inhoud › Enquêtes, the survey page, a con's survey |

A new subject is added to this table first. In `src/materials/dashboard/`, a subject folder is written in lower case
(`members/`) and a component folder in PascalCase (`MoneyList/`), so the two never mix up.

## Who may import whom

```
src/app  →  src/materials  →  src/data  →  src/lib
                   ↘  src/hooks  →  src/lib
```

| Importer | May import | Never |
| --- | --- | --- |
| `src/app` | `materials`, `data`, `hooks`, `lib` | another route |
| the tiers (`basics`, `components`, `forms`, `structures`, `contentBlocks`, `dashboard/<Name>`) | the tiers, `hooks`, `lib`, `import type` from `data` | `data` at run time, a subject folder, `site`, `app`; the content blocks are the exception: a block's `load`, `ContactForm`'s lazy submit and the live numbers of the site (`useWhoGoes`) |
| `materials/dashboard/<subject>`, `materials/site` | `data`, `hooks`, `lib`, any `materials`, also another subject's component | a `…Page` component (only route files import pages; `DashboardPage` is a frame), `app` |
| `modules/<subject>` | its `pages` and `components` what the row above may; its `data`, `lib` and `hooks` what `src/data`, `src/lib` and `src/hooks` may; another module | a page or a component, from its `data`, `lib` or `hooks`, at run time |
| `src/data` | `data`, `lib`, `types`, `import type` from `materials` and `hooks`; `data/content` and `data/events` also the block list (`contentBlocks.ts`, `*.editor.ts`) | anything else from `materials` at run time, `app` |
| `src/hooks` | `hooks`, `lib`, `types`, `import type` from `data` and `materials` | `data`, `materials`, `app` at run time |
| `src/lib` | `lib`, `types`, `import type` from `data` and `materials`; `lib/content` also the block list | anything else at run time |

- The table is about the folders of `src`; packages are free. Only `src/data` talks to Supabase or the network:
  elsewhere `@supabase/supabase-js` only as a type (`import type`), never the client `@/data/supabase`, and no `fetch`.
- **Never import `@/app/…`.** `npm run check` fails on it. A relative path that climbs into another folder of
  `src/app` is the same mistake in disguise; the rule cannot see it, so check it by eye.
- **`'use client'`** stands on every `…Page` component, on a site screen a server route renders, and on a tier
  component that holds browser state or reads a context (Interactive, Button), as today (the site's build draws the
  tiers). Never on a hook, a data file, a file
  in `lib`, or a subject component that is not a page: they run in the browser with the page that imports them. `src/data/supabase.ts` has none, because the
  build's server code calls `getBuildSupabase()` and through a `'use client'` file would get a client reference instead
  of the function. `src/lib/getImageUrl.ts` has one, the only file in `lib` that does: it is next/image's loader file,
  which Next.js calls in the browser too.
- **No barrel files** (`index.ts` that re-exports): import the file that defines the thing.
- **`import/order`**: packages first, then `@/…`, then `./…`, each group alphabetical, and a stylesheet last.
- ESLint holds the rows above once each layer has its new place (the plan says when); a dynamic `import()` is not
  checked by ESLint, so the grep of "Before you create or move a file" stays the check for it.

## A shape, or a subject's part

Before drawing something by hand (a row with a face and a tag, a list of labels and values, a bar with a search
field), look for a component that draws it (the skill component-docs), in the tiers and in every subject folder:

1. A component draws it: use it.
2. A component nearly draws it, and a second place needs the same: add it to the component (`components.md`, "Before
   adding a prop"). With one place, go on.
3. Something else already draws it by hand in another place: make it one tier component, with a story, and use it in
   both.
4. Nothing like it exists: draw it in the subject's component. A one-off (a role's row per module, the busiest-hours
   chart) is not a tier component, and neither is a part that only fills a component with data (`AuditLogTable` fills
   DataTable).

A shape any screen can fill with props is a tier component. What is written for one subject's screens lives in that
subject's folder, and another subject imports it there. No tool checks step 3: look before drawing, and the review of
a change looks again.

## The page loads, the component shows

- Loading and saving happen in `src/data`, with `getSupabase()`. A query or RPC ends in `.throwOnError()`: a database
  error is thrown where it happens, so `data` is `null` only where the query asks for a row that may not exist
  (`.maybeSingle()`). No `if (error) throw error` by hand; only a call the client gives no `.throwOnError()` for checks
  its `error` where it calls.
- A page reads its queries and passes plain data to the components it places, and handles their `onX` callbacks to
  save. A subject's component may read a query of its own or call a save from `src/data` (`dashboard-pages.md`); a tier
  component never does: it gets `onConfirm` and `isPending`, and the page saves.
- **One place loads and shapes the data.** A loader returns rows already shaped for the component that shows them
  (`EventListItem`, `RosterDay`), typed with that component's props type. Splitting loading and shaping over two files
  only adds a place to look.
- **Logic a component and a loader share goes down to `src/lib`**: `findPlace` (which dashboard page an address belongs
  to) is data logic over the module list, so it lives in `src/lib/dashboardModules.ts` and DashboardMenu imports it.
- Any code shows a toast with `notify()` from `src/lib/notify.ts`.

## Names of files

- A file is named after the one thing it exports or does: `getStanding.ts`, `MoneyList.tsx`, `useSave.ts`. A file in
  `src/data/<subject>/` is named after its topic (`notes.ts`), because it holds that topic's loader, query and saves; a
  list and one item of it share a file. A small family of functions about one thing may share a file named after what
  they do together (`calculateRoster.ts`).
- A component's name carries its subject word, because another subject may import it: `MemberLinkDialog`, not
  `LinkDialog`. A page component ends in `Page` and is named in English after what it shows, never after the Dutch
  folder of its address (`DossierPage` for `leden/lid/`).
- Never `utils`, `helpers`, `common`, `misc`, `view`, `data`, `queries`, `mutations`, `api`, `manager`, `service`, or
  a bare noun that says nothing about what is inside: `navigation.ts` held the module list, so it is
  `dashboardModules.ts`. A topic in `src/data/<subject>/` is not such a noun: the folder says it loads and saves, the
  name says what. The layer's own folder, `src/data`, is the one exception.
- **A call that works the same wherever it stands is written inline:** `toSorted`, `filter`, a plural that one screen
  says. No `groupBy.ts` or `plural.ts`; a count that several screens say has its own function (`formatPeople.ts`,
  `formatAnswerCount.ts`).
- **A capital at the start:** a date or a word of ours that has an element of its own gets it from its stylesheet
  (`::first-letter`); a date that starts a longer line is `formatDateTitle`; anything else that starts a title, a label
  or a sentence is `capitalize` (`src/lib/capitalize.ts`). A component that shows any text (Alert, Modal, Field) never
  makes the capital itself: an address such as partners@ or someone's Ko-fi name is written as it is.
- **A call whose options must be the same wherever it shows is written once, as a function in `src/lib`:** how a date
  reads and in which time zone (`formatDates.ts`), how an amount reads (`formatEuros.ts`), how a list reads in a
  sentence (`formatList.ts`), how a count reads (`formatCount.ts`), how a file is downloaded (`downloadFile.ts`).
  Nothing else in `src` builds an `Intl.DateTimeFormat`, an `Intl.ListFormat`, a currency format or a plain number
  format; only the number in an amount field and an average are written where they stand.
- **A number that stands by itself is drawn by CountUp** (NumberTile does), with `format` for an amount or a share; a
  number in a sentence or a list is `formatCount`.
- **A subject's dashboard addresses**, and the builders of its details (`?id=`, `&deel=`), are
  `src/lib/<subject>/build<Subject>Urls.ts`; `MODULES` imports them. The map itself keeps only what belongs to no
  subject: Start (`DASHBOARD_URL`), Help and the handbook.

## Before you create or move a file

1. Does it exist already? For UI, look in `src/materials` (the skill component-docs); for loading or saving, in the
   topic file of its subject in `src/data`; for logic, in `src/lib`.
2. Take the row of "Where a file goes": what it is, and what it is about.
3. Moving is separate from rewriting: move first (TypeScript checks every import), change logic in another step
   (the skill compare-before-after).
4. Afterwards `grep -rn "from '@/app/" src` finds nothing,
   `grep -rnE "getSupabase|getBuildSupabase|supabase-js|[^a-zA-Z.]fetch\(" src` finds nothing outside `src/data` but an
   `import type` or a comment, and `npm run check` is clean.
