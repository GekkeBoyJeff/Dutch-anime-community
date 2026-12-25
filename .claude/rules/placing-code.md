---
paths:
  - src/**
---

# Placing code

One question decides: **whose is it: one screen's, one subject's, or nobody's?**

| Answer | Where it lives |
| --- | --- |
| One screen's: only one screen of its own subject uses it, also when another part of that screen draws it | that screen's folder, `src/modules/<subject>/pages/<Name>Page/` |
| One subject's: it knows members, money, events or another subject, and more than one screen uses it, or another subject, a block or a route (also when that is only one) | `components/`, `lib/` or `hooks/` of its module |
| Nobody's: it knows no subject | a shape in `src/materials/` when you see it, else `src/data/`, `src/hooks/` or `src/lib/` |

Two things have a fixed place: loading and saving stand in `data/<topic>.ts`, and a content block stands in
`src/materials/contentBlocks/`.

A part, a function or a hook of one screen moves to `components/`, `lib/` or `hooks/` once a second screen, another
subject, a block or a route needs it: one move, because every name is unique.

## In a module

| Folder | What is in it |
| --- | --- |
| `pages/<Name>Page/` | a screen; its route in `src/app` is one line that re-exports it. Also everything only that screen uses: a part with a story or a stylesheet in a folder (`<Part>/`), a part without either as a file (`<Part>.tsx`), `use<Thing>.ts`, `<function>.ts`. A file imports what stands in its own folder with a short path (`./WarnDialog/WarnDialog`), and a neighbour or a file of its screen by its full path from `@/`, never with `../`. A screen of the site whose route loads its data (`SignIn`, `Article`) is a component |
| `components/<Name>/` | a part, dialog or card that more than one screen draws, or another subject, a block or a route (`MemberCard`) |
| `data/<topic>.ts` | the loader, query and saves of one topic: the only code that talks to Supabase or the network |
| `lib/<function or topic>.ts` | plain functions, constants and types |
| `hooks/use<Thing>.ts` | hooks without markup and without loading |
| `<subject>StoryData.ts` | example rows that stories in more than one file show; for shapes, `src/materials/materialsStoryData.ts` |

A folder exists only when something is in it. A part that only one other part draws stands in that part's folder: as a
file when it has no story and no stylesheet of its own (`BlockFields/BlockLinkField.tsx`,
`PostPage/PostThanksNames.tsx`), else as a folder (`MemberOverviewTab/WarnStatus/`).
A file is one thing you read in one go: cut when a part has state of its own or a second user, never to get under a
number. One exported component per file; parts only it uses may stay in the file.

In `lib/` and `hooks/`, small functions or hooks of one topic stand together in one file, about one thing a reader can
name, never a catch-all (`formatText.ts`, `rows.ts`). A function with real branches, or with a test, keeps the file it
has, and a test stays beside the file it tests. Functions that nearly every page of the site loads do not share a file
with functions those pages do not use: the build takes a file whole, so the kinds of events stay in `eventKinds.ts`,
beside `describeEvent.ts`.

A screen does not stand in its route folder in `src/app`: that puts Dutch folder names in import paths, and every screen
would be called `page.tsx`, so none is found by its name.

## Shared

- `src/materials/`: `basics`, `components`, `forms`, `structures`, `dashboard` (shapes for any screen of the dashboard) and
  `contentBlocks` (`content-blocks.md`). A part made for one block or one shape of the dashboard, and drawn only there,
  stands in a folder of its own, with its stylesheet and schema, and a story when it shows something that one's story
  does not (`components.md`), inside that one's folder (`contentBlocks/SlidingRows/SlidingRow/`,
  `dashboard/DashboardMenu/UserChip/`). A shape with a general name stays in its tier (the first five above), also with
  one user (`Tabs`, `Note`), and so does a piece of the dashboard's frame (`DashboardMenu`, `DashboardHeader`).
- `src/data/`: the client, `useSave`, the cache, who is signed in. `src/lib/urls/`: every address, so subjects link to each
  other without using each other's code. Who is signed in, the ranks, roles and access, and the menu (`viewer`,
  `ranksAndRoles`, `dashboardModules`) are shared too, because every screen needs them. `src/lib/`: how a date, an amount, a list or a count reads (`formatDates`,
  `formatEuros` …), written once and never built with `Intl` anywhere else.
- `src/types/`: the database's types (`database.types.ts`, made by `npm run db:types`, never by hand) and the types of
  the shapes that the data files read (`shapes.ts`).
- `src/app/`: addresses, layouts and their providers. `src/stories/`: Storybook's own pages.

## The subjects

A subject is a folder in `src/modules`. Its key in the database (`dashboard_module`, also its `key` in the menu) is the same
word, unless the table gives another.

| Folder | Key in the database | Address | In the menu | File of its addresses |
| --- | --- | --- | --- | --- |
| `access` | `manage` | `/dashboard/beheer/` | Beheer | `src/lib/urls/buildAccessUrls.ts` |
| `apps` | | `/dashboard/apps/` | Apps | `src/lib/urls/buildAppsUrls.ts` |
| `cons` | | `/dashboard/cons/` | Cons | `src/lib/urls/buildConsUrls.ts` |
| `content` | | `/dashboard/inhoud/` | Inhoud | `src/lib/urls/buildContentUrls.ts` |
| `events` | | `/dashboard/evenementen/` | Evenementen | `src/lib/urls/buildEventUrls.ts` |
| `me` | | `/dashboard/jij/` | Jij | `src/lib/urls/buildOwnUrls.ts` |
| `members` | | `/dashboard/leden/` | Leden | `src/lib/urls/buildMemberUrls.ts` |
| `messages` | | `/dashboard/berichten/` | Berichten | `src/lib/urls/buildMessageUrls.ts` |
| `money` | | `/dashboard/geld/` | Geld | `src/lib/urls/buildMoneyUrls.ts` |
| `notifications` | none | `/dashboard/meldingen/` | the bell | `src/lib/urls/buildNotificationUrls.ts` |
| `pictionary` | `apps` | `/dashboard/apps/pictionary/` | a card in Apps | `src/lib/urls/buildPictionaryUrls.ts` |
| `start` | | `/dashboard/` | Start | `DASHBOARD_URL` in `src/lib/dashboardModules.ts` |
| `surveys` | `content` | `/dashboard/inhoud/enquetes/` | Inhoud › Enquêtes | `src/lib/urls/buildSurveyUrls.ts` |
| `dashboard` | none | none | none | none |

`content` also holds the site's own pages, posts and media, `me` signing in, and `dashboard` what brings the subjects
together: the search, the counts in the menu, what a page loads ahead. The subject is also the first word of every query
key, apart from `receipts` and `search`, which say why beside them.

## Who may use whom

`app` → `modules` → `materials` → `data`, `hooks`, `lib`: the arrow means "uses", and each uses only what stands after it.
ESLint holds this, and says what to do instead. A type may come from anywhere, except from the folder of a screen.
Two exceptions: a content block loads through modules, and `modules/content` reads the list of blocks, for the page
editor and the site.

A module may use another one. When both then use each other, or the reason is only that two things look alike, ask first.
Copying from another module is never the way: what looks the same goes to `materials`, what calculates the same stays with the
subject it is about.

## Before you make something

1. Does it exist? Look in `src/materials` and the modules (the skill component-docs), and in the topic file for loading.
2. Does a component nearly do it, and does a second place need the same? Add it there (`components.md`).
3. Moving and changing are separate commits.

## Names of files

- After the one thing it exports or does: `getStanding.ts`, `useSave.ts`. A data file after its topic: `bans.ts`. A
  file in `lib/` with the functions of one topic: after that topic or what they do with it (`eventKinds.ts`,
  `describeRoster.ts`).
- Unique in all of `src`, because a file is found by its name (`npm run names`). A component carries its subject word:
  `MemberLinkDialog`, not `LinkDialog`. A page ends in `Page`, in English, never after its Dutch address.
- Never `utils`, `helpers`, `common`, `misc`, `manager` or `service`, and no `index.ts` that re-exports.
- No file for a call that works the same wherever it stands (`toSorted`, a plural one screen says).

## Adding a subject

1. A folder `src/modules/<subject>/`, its file of addresses `src/lib/urls/build<Subject>Urls.ts`, its menu entry in
   `MODULES` (`src/lib/dashboardModules.ts`), and its row in "The subjects" above.
2. Only when it gets access of its own: a migration that adds its key to the enum `dashboard_module` and nothing else
   (Postgres lets a new value be used only once that migration is committed), then a second one with its cells in
   `module_access` and a pgTAP test of who has it.
3. Its first page: `dashboard-pages.md`, "Adding a page".
