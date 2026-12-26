# Dutch Anime Community — website

The website and the dashboard of the Dutch Anime Community (DAC), the Dutch-language anime community on
[Discord](https://discord.gg/dutchanimecommunity). The site tells visitors what DAC does and when; the dashboard is where
the team runs it all, the site included.

![The home page of the site: a large photo (blurred here) with the title "Anime is leuker met z'n allen", the menu bar above it and the agenda below](.github/readme/site.webp)

- **The site** (`/`, `/agenda/`, `/nieuws/` …) is made of pages that the team builds in the dashboard's page editor, block
  by block.
- **The dashboard** (`/dashboard/`) is where the team plans events, keeps the money, handles members and messages, and
  edits the site. You sign in with Discord.

Built with Next.js (App Router, **static export**), React, Sass and Supabase. Everything in the code is in English
(names, files, CSS classes, comments); only the text a visitor or editor reads is in Dutch. The route folders keep their
Dutch names, because a folder is the address in the browser (see `.claude/rules/readable-code.md`, "Language").

**Static export** means `npm run build` writes plain HTML, CSS and JavaScript into `out/`, and that folder is copied to the
web host. There is no server of our own. Every read and write of data happens in the browser, straight to Supabase, and
the database itself decides who may do what (RLS, see below).

## What it does

**The site**
- Pages made of content blocks (a header on a photo, an events timeline, photo cards, questions, the team, a donation
  picker …), each named after its form, so the same block serves any page.
- Events with their own page and sign-up, news posts, signing in with Discord, and surveys that anyone with the link
  fills in, also without an account.
- An installable app with push notifications (a service worker, made by Serwist).

**The dashboard**

![The dashboard's Start: a greeting, the counts of members, the next event, claims and messages, and the upcoming events](.github/readme/dashboard.webp)

| Module | What the team does there |
| --- | --- |
| Start | what needs doing today: new things, counts, the next events, claims to pay, messages |
| Evenementen | plan events and con editions with their days: roster, programme, packing list, sign-ups, staff, badge scans, costs |
| Apps | Anime Pictionary: someone draws one of an anime's hints, and the audience at the stand or the stage guesses the anime |
| Leden | members and their dossier, warns, bans, notes, the log |
| Geld | costs, incomes, claims with receipts, the year overview |
| Inhoud | the site's pages in the page editor, posts, media, surveys |
| Berichten | forms, mail and mailboxes |
| Beheer | who may open and change what (roles and internal roles), the audit log |
| Jij | your own overview with your card and events, your claims, notifications and details |

**The page editor** (Inhoud › Pagina's) shows the page in the middle as a visitor will see it, the blocks on the left and
the chosen block's fields on the right. A page is published after the web developer approves it.

![The page editor: the list of blocks on the left, the page in the middle, the fields of the chosen block on the right](.github/readme/editor.webp)

**Storybook** ([storybook.dutchanimecommunity.nl](https://storybook.dutchanimecommunity.nl)) shows every shape you can
see, and every part that gets its data as props, on its own with made-up data, beside "Start here", "For designers" and three reference pages "For developers".

![Storybook: the "Start here" page, with its pages and the components on the left](.github/readme/storybook.webp)

The pictures in this README come from the test project, with the names shown as "Name Surname" and the faces in photos
blurred (`.claude/rules/readable-code.md`, "Comments").

## The stack

| Part | Version | What it does here |
| --- | --- | --- |
| [Next.js](https://nextjs.org) | 16 | the addresses and the build, with the App Router, as a static export |
| [React](https://react.dev) | 19 | the components |
| [TypeScript](https://www.typescriptlang.org) | 5 | the data files and `src/types`, strict, with `noUncheckedIndexedAccess`; the rest is JavaScript (which files, and why: CLAUDE.md, "Where things are"). No `.ts` file stands in `src/app`: Next.js would take the project for TypeScript, write a `tsconfig.json` of its own and read that instead of `jsconfig.json`, which holds the `@/` paths. `jsconfig.json` also holds the options of the type check, because the editor checks a data file under it; `tsconfig.data.json` only says which files `npm run typecheck` reads |
| [Sass](https://sass-lang.com) (`sass-embedded`) | 1 | global stylesheets that read the design system's tokens |
| [Supabase](https://supabase.com) (`supabase-js`) | 2 | the database with its RLS, Discord sign-in, file storage and the Edge Functions |
| [TanStack Query](https://tanstack.com/query) | 5 | the cache every screen loads its data through |
| [Base UI](https://base-ui.com) | 1 | how menus, dialogs, tabs and fields behave |
| [Serwist](https://serwist.pages.dev) | 9 | the service worker: the installable app and push notifications |
| [Storybook](https://storybook.js.org) (`nextjs-vite`) | 11 | the component library, with [Mock Service Worker](https://mswjs.io) 3 answering the requests a story makes |
| Node | 26 | `.nvmrc` |

## How it fits together

```mermaid
flowchart LR
	subgraph browser["In the browser"]
		app["src/app<br/>addresses and layouts"] --> modules["src/modules<br/>per subject: screens, loading, rules"]
		modules --> materials["src/materials<br/>shapes and blocks"]
		modules --> shared["src/data, src/hooks, src/lib<br/>what every subject shares"]
		materials --> shared
	end
	modules <-->|"supabase-js<br/>RLS decides who may"| supabase[("Supabase<br/>database, sign-in, files")]
	supabase --> functions["Edge Functions<br/>Discord, Ko-fi, mail, push, starting a deploy"]
	supabase -->|"published pages"| build["npm run build"]
	functions -->|"trigger-deploy"| build
	build --> out["out/<br/>HTML, CSS, JS"] -->|"rsync"| host["web host"]
```

- **Everything of one subject stands together** in `src/modules/<subject>/`. What knows no subject is shared: shapes in
  `src/materials`, and loading, hooks and functions in `src/data`, `src/hooks` and `src/lib`. Inside "In the browser"
  an arrow means "uses", and each uses only what stands after it: `app` → `modules` → `materials` → shared
  (`.claude/rules/placing-code.md`).
- **Only a `data` folder talks to the outside world.** Every screen reads through a query (`xQuery()`), whose key starts with
  its subject (`['members', …]`), and every save in the dashboard goes through `useSave`, which loads again what it
  changed (`.claude/rules/dashboard-pages.md`).
- **The database is the security.** Every table has row level security (RLS) policies, each with a pgTAP test: the
  browser may ask anything, and the database answers only what that person may see (`.claude/rules/database.md`).
- **The site is built ahead.** `npm run build` reads the pages from Supabase and writes each one as HTML. Publishing a
  page starts a new build of that site (the Edge Function `trigger-deploy`). What changes all the time (who goes, places
  left) is loaded over the built page in the browser.
- **The dashboard is drawn in the browser.** Its layout draws a page only once it knows who is signed in, so the build
  never reaches a page's data, and a detail of one thing is an address with `?id=` (`/dashboard/leden/lid/?id=15`): a
  static export has no addresses it did not build.

`npm run build` does two things: `next build` makes the site, then `serwist build` makes the service worker
(`src/sw.js` → `out/sw.js`, settings in `serwist.config.mjs`), which makes the site an installable app and shows push
notifications. The worker only exists in the built site: `npm run dev` has none, so nothing a worker caches gets in the
way while you work. The built site (`npm run start`) runs on the port of `npm run dev`, and the worker it registers
stays in the browser for that port: when you go back to `npm run dev`, remove it once (DevTools › Application › Service
workers › Unregister), so it does not sit in front of dev.

### One screen through the layers

"Leden › Bans", the list of who is banned, touches every layer:

```
src/app/dashboard/leden/bans/page.jsx                the address
src/modules/members/pages/BansPage/BansPage.jsx      the page
src/materials/dashboard/DataTable/DataTable.jsx      a shape any screen fills with props
src/modules/members/data/bans.ts                     the loader, the query and the save
supabase/database/schemas/public/tables/bans.sql     the table, with who may see and change it
```

- **The address** is one line, `export { default } from '@/modules/members/pages/BansPage/BansPage';`. Its folder is
  Dutch because it is the address; the page it shows has an English name.
- **The page**, `BansPage`, starts with `'use client'`, reads `useQuery(bansQuery())`, and draws the list inside
  `DashboardPage` with `FilterBar` and `DataTable`: shapes that take props and read no data.
- **The data**, `bans.ts`, holds the topic: the loader, `bansQuery()` with the key `['members', 'bans']`, and
  `useBanMember()`, which bans through the database function `ban_member()` and then loads everything about members
  again.
- **The table**, `bans.sql`, is the database as it is now, made from the migrations: its columns and its RLS policies.

## Start

```bash
nvm use                      # Node 26 (.nvmrc)
npm ci                       # the packages, exactly as package-lock.json says
cp .env.example .env.local   # fill in the values; ask the owner for them
npm run dev                  # http://localhost:3000
npm run storybook            # http://localhost:6006, every component on its own
```

`LOCAL_DEV` at the top of `.env.local` picks the Supabase project that `npm run dev` and `npm run build` use:
- `true`: the **test project**, with test data;
- `false`: the **live project**, the real data.

Never add a `.env.development.local`: Next.js reads it before `.env.local`, so it would overrule that switch.

To try things signed in as any rank, use the form "Inloggen als testaccount" on `/login/` in `npm run dev`, with
`LOCAL_DEV=true`: there is one test account per rank, the password is `TEST_ACCOUNT_PASSWORD` in your `.env.local`, and
the addresses are in the test project under Authentication › Users.

**The local database** is for the database tests, the generated types and the route tests (`npm run test:routes`); the test
data lives in the test project.
It runs in Docker, here through [Colima](https://github.com/abiosoft/colima), with the
[Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) in the version of
`supabase/cli-version`, the one GitHub uses:

```bash
colima start                 # Docker, once after starting the computer
supabase db start            # the database only, built from supabase/migrations
supabase test db             # the pgTAP tests in supabase/tests
npm run db:types             # src/types/database.types.ts from the local database
npm run db:files             # supabase/database/, the database as it is now, from the local database
```

A local database built before the 185 migrations were folded into the first two files still lists those 185 as the
migrations it ran, so `supabase migration up` refuses a new migration there: rebuild it once with `supabase db reset`.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | the dev server on http://localhost:3000 |
| `npm run build` | the static export into `out/`, then the service worker (`out/sw.js`) |
| `npm run start` | the built site (`out/`) on http://localhost:3000 |
| `npm run check` | the shapes check, the check of the shape types, the type check of the data files, ESLint, knip and the names check (see "`npm run check`, and what to do when it fails") |
| `npm run lint`, `typecheck`, `shapes`, `unused`, `names` | five of them alone (the shape types have no script of their own: `npm run shapes:types` writes the file, `npm run check` checks it) |
| `npm test` | the Vitest tests, each `*.test.js` beside the file it tests (`*.test.ts` beside a TypeScript file, and beside an Edge Function for the schema of what it receives). `src/types/database.types.test.ts` lays each table of the code with a row per value of an enum of the database beside that enum: a table keyed by an enum gets its line there |
| `npm run test:stories` | every story once in Chrome, in about half a minute; `npm run test:stories -- RosterTab` only the stories of one file |
| `npm run test:routes` | the routes a member walks through the real app (`routes.spec.js`), and every address of the dashboard opened once (`addresses.spec.js`), on the local Supabase (`supabase start` first) |
| `npm run storybook` | Storybook on http://localhost:6006 |
| `npm run build-storybook` | Storybook as a static site, as it is deployed |
| `npm run images` | the widths of the photos in `public/media`, after adding or replacing one |
| `npm run pictionary` | Anime Pictionary's catalog in `public/apps/pictionary`, from AniList |
| `npm run mail-banner` | the picture with DAC's name under the closing of a mail from "Berichten", written into mail-sync |
| `npm run shapes:types` | `src/types/shapes.ts`, the props of each shape with a schema (`<Name>Props`), from the schema beside it; after a change to a schema (`npm run check` says so when it is behind) |
| `npm run db:types` | the database's TypeScript types, from the local database |
| `npm run db:files` | `supabase/database/`, the database as it is now, from the local database |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app/` | the addresses: a route file per page, of one line where its page is a component in a module; the layouts, with the query cache beside the root layout (`QueryCacheProvider.jsx`); the site's build routes |
| `src/app/(site)/` | the public site. `[[...slug]]/page.jsx` builds every page made in the page editor, at its own address; a folder of its own only where the code makes the page (`login`, `events/[slug]`, `nieuws/[slug]`); `voorbeeld/` is the preview the page editor shows |
| `src/app/dashboard/` | the dashboard's addresses, one folder per module; Start, at `/dashboard/`, in `page.jsx` beside the layout |
| `src/app/enquete/` | a survey that anyone with the link fills in, also without an account |
| `src/data/` | the loading every subject shares: the Supabase clients, `useSave`, the cache and its copy on the device, who is signed in, uploading a picture |
| `src/modules/<subject>/` | everything of one subject together: its screens in `pages/`, each with what only it uses, its shared parts in `components/`, its loaders, queries and saves in `data/`, its functions in `lib/` and its hooks in `hooks/`. Which subjects there are, and their names: "The subjects" in `.claude/rules/placing-code.md` |
| `src/materials/basics/` | the smallest pieces: Button, Title, Media, Columns/Column, Section … |
| `src/materials/components/` | pieces built from basics: Card, Modal, Menu, Tabs … |
| `src/materials/forms/` | form fields: Field, TextInput, Select, NumberField … |
| `src/materials/contentBlocks/` | the blocks a page is built from (Hero, MediaText, EventTimeline, TeamList …), each named after its form, and `contentBlocks.js`, the list of them |
| `src/materials/structures/` | the frame of the site: SiteFrame, Navigation, Footer |
| `src/materials/dashboard/` | shapes for any screen of the dashboard, which know no subject: DashboardPage (its frame), DashboardMenu, DataTable, FilterBar … |
| `src/lib/` | plain functions, constants and settings every subject shares: dates, amounts, `dashboardModules.js` (the dashboard's menu), and every address in `urls/` |
| `src/hooks/` | React hooks every subject shares, without markup and without loading |
| `src/types/` | the types the data files read: the database's (`database.types.ts`, made by `npm run db:types`) and the props of each shape with a schema (`shapes.ts`, made by `npm run shapes:types`), both never by hand, and, by hand, the few names data files share for a part of a shape's props (`shapeNames.ts`) |
| `e2e/` | the routes a member walks through the real app, and every address of the dashboard opened once, tested on the local Supabase |
| `src/design-system/` | colours (`theme.scss`), spacing and type tokens, breakpoints, the base styles, `globalStyles.js`: every stylesheet every page shares, in one fixed order, and `dashboardStyles.js`: those of the dashboard, in order |
| `src/stories/` | the pages in Storybook (MDX): "Start here", "For designers" and, in `developers/`, three reference pages: Data and the cache, Movement, Styling |
| `supabase/migrations/` | the database, in date order: the first file holds every change up to `20261228140000` at once and the second the rows a new database needs (the 185 files they replaced are in git under the tag `migrations-before-squash`: `git show migrations-before-squash:supabase/migrations/<file>`); from the third on, one change per file |
| `supabase/database/` | how the database is now, to read: a file per table (with who may see and change it), function and type, the rules on stored files (`storage.sql`) and what runs by itself (`jobs.sql`). Made by `npm run db:files`, never by hand |
| `supabase/tests/` | pgTAP tests: one per table policy or SQL function |
| `supabase/functions/` | Edge Functions: the few things that need a secret or an outside API (Discord, Ko-fi, mail, push, starting a deploy) |
| `.claude/` | the working rules: rules, skills, the reviewer agent and the hooks (see "Rules" below) |
| `.github/` | the workflows (checks and deploys) and the pictures of this README |

Where a file goes follows from whose it is: one screen's, one subject's or nobody's (`.claude/rules/placing-code.md`).

Every shared component has its own folder: `<Name>.jsx`, `<Name>.scss` and `<Name>.stories.jsx`; a
small part of one screen is one `.jsx` beside it. A shape in `src/materials` also has `<Name>.schema.js`, its props for
`npm run check` and the table in Storybook (`.claude/rules/components.md`, "Schemas"); a content block has
`<Name>.editor.js` instead: the fields the page editor shows for it.

## How do I…

| You add | The recipe |
| --- | --- |
| a page on the site | no code: "Inhoud › Pagina's › Nieuwe pagina" in the dashboard, filled with blocks; [For designers](https://storybook.dutchanimecommunity.nl/?path=/docs/for-designers--docs) shows how a page is built, the menu bar and the footer included |
| a shape, or a picture | `.claude/rules/components.md`, "Adding a shape" |
| a content block | `.claude/rules/content-blocks.md`, "Adding a block" |
| a page in the dashboard | `.claude/rules/dashboard-pages.md`, "Adding a page" |
| a table, a column or an Edge Function | `.claude/rules/database.md`, "Adding a table, a column or an Edge Function" |
| a subject | `.claude/rules/placing-code.md`, "Adding a subject" |

## How we work

1. **A branch per change**, from `develop` or the base the owner named, named after what it does:
   `feature/<verb>-<what>-<kind>`, such as `feature/fix-survey-remove-error-page` (CLAUDE.md, "Git").
2. **`npm run check`** once, just before the commit; a migration also gets pgTAP tests, in a test file of its subject. A
   change that must look the same is compared before and after (the skill `.claude/skills/compare-before-after/`).
3. **A commit says What, How and Why**, each on a line of its own, then the text under it.
4. **A pull request into `develop`**, or into the base the owner named. What happens from `develop`, to the test site
   and to live, is in "Checks and deploy" below.

## Styling

Stylesheets have no comments. Every stylesheet that code imports gets `src/design-system/_tokens.scss` and
`_interactions.scss` put in front of it by the build (`styles.config.mjs`), so it writes no `@use` for those two. A
partial (`_name.scss`), which other stylesheets load with `@use`, writes `@use 'tokens' as *;` itself. The tokens, the
colorsets, the mixins and how a stylesheet is nested and loaded are in `.claude/rules/scss.md`, and explained in
Storybook, "For developers › Styling".

## `npm run check`, and what to do when it fails

Run it before you call something done. It runs six tools after each other and stops at the first that fails:

| Tool | What it checks | A failure looks like | What you do |
| --- | --- | --- | --- |
| `scripts/checkShapes.mjs` | that every use of a shape (in JSX and in the args of its stories, with what a story takes from a story data file) fits the schema beside it (`<Name>.schema.js`), and that each schema fits its words (`scripts/schemaWords.mjs`) and its own component (`.claude/rules/components.md`, "Schemas"); the schema of what an Edge Function receives, beside it, fits the same words; and that every name a part of a subject (a component of `src/modules`) is given in JSX is one it takes, and that a tag without a spread gives every prop the part uses as always given | `src/…/X.jsx:12: <Button> variant: "secondry" is written here, and it takes one of 13 values (…)`, or `src/…/Y.jsx:8: <MemberCard> "canTrun" is not a name it takes (it takes …)` | use a name and a value the schema gives, or a name the part takes; when the shape or the part itself changed, change its schema or its uses with it |
| `scripts/writeShapeTypes.mjs --check` | that `src/types/shapes.ts`, the props of each shape with a schema, is what the schemas say | `src/types/shapes.ts is not what the schemas say: run npm run shapes:types and commit the file.` | run `npm run shapes:types` and commit the file with the schema you changed |
| `tsc` (TypeScript, the data files and `src/types`) | that every value a data file loads, saves or returns has the type the database and the code expect | `src/modules/…/data/events.ts(12,5): error TS2322: Type 'string' is not assignable to type 'number'.` | open that file at that line; pass the right type, or fix the type |
| `eslint` | the code rules, among them the import rule below | `src/…/X.jsx  4:1  error  …  no-restricted-imports` | read the message; it says what to do |
| `knip` | files (stylesheets too), exports and packages that nothing uses | `Unused files (1)  src/lib/oldHelper.js` or `Unused exports (1)` | a stylesheet you still need goes in its list, `globalStyles.js` or `dashboardStyles.js` (`.claude/rules/scss.md`, "Where it is loaded"); anything else: remove what is unused, or use it where it was meant to be |
| `scripts/checkNames.mjs` | that no class or custom property in a stylesheet, and no file name, in `src/` uses a Dutch word (`scripts/dutchWords.mjs`), and that no two files have the same name | `src/…/x.scss:12: class "leden-row" uses the Dutch word "leden": use "members".` | rename it to the English word the message gives, in the stylesheet and the markup |

The rules that ESLint guards here:
- **`no-restricted-imports`**: never import from `src/app`, never by a path that goes up a folder (`../`), and from the
  folder of a screen only its route imports. Where a file goes instead: `.claude/rules/placing-code.md`.
- **`import/order`**: imports sorted by where they come from (packages first, then `@/…`, then `./…`). Moving the line
  fixes it.
- **`no-restricted-imports`**, per layer: who may use whom. Shared code uses no module, only a `data` folder talks to
  Supabase, and a function or a hook uses no component and no loader. The message says what to do instead.
- **`import/named`**, **`import/default`**, **`import/namespace`** and **`import/no-unresolved`**: a name that a file
  does not export, or a path to a file that is not there (also a capital that differs: a Mac finds the file, GitHub
  does not). Open the file the message names and import what it exports.
- **`no-undef`**: a name that does not exist in the file, such as a typing mistake in a variable or a forgotten
  import. Write the name as it is declared, or import it.
- **The rules of ESLint's recommended set that the type check says for a TypeScript file**, in the JavaScript files:
  a key written twice in an object, a `const` given a new value, code after a `return`, and fourteen more, each by
  name in `eslint.config.mjs`; and **`react/jsx-filename-extension`**: a file with JSX ends in `.jsx`,
  because the shapes check and Storybook find a component by it.
- **`no-nested-ternary`**, **`@typescript-eslint/consistent-type-definitions`** (`type`, never `interface`, in the
  TypeScript files) and **`@next/next/no-img-element`** (every picture through Media) are errors.

What none of these tools sees (a value that is computed, the values given to a part of a subject, the type a data file
gives a value with `as`) is listed in `.claude/rules/components.md`, "Schemas", and `.claude/rules/dashboard-pages.md`,
"A data file".

## Rules

The working rules live in `.claude/`, split the way Claude Code is built to use them; a person can read them as a
handbook.

**`CLAUDE.md`** (at the root): what is true everywhere. How to work, what to test, and when something is done.

**Rules** (`.claude/rules/`): how code is written here, one file per topic. The `paths:` at the top of a rule say which
files it is about; Claude Code loads it as soon as it reads or edits one of them. A rule about something you add ends
with its recipe ("How do I…" above).

**Skills** (`.claude/skills/`): procedures, step by step, with their examples (`reference/`) and scripts (`scripts/`).
Claude Code uses one by itself when a request fits its description; type `/` to see them and start one yourself.

**Agent** (`.claude/agents/architecture-reviewer.md`): reviews a plan or a change as the project's architect and lead
developer: is this the cleanest way to build it in this framework, with one place and one source for everything, and
does it follow the rules. It only reads, and gives each finding with the simpler alternative.

**Hooks** (`.claude/settings.json`): before every `git commit` Claude makes, `.claude/hooks/check-commit-message.sh`
checks that the message comes from a file and has a title, then "What:", "How:" and "Why:", and that no assistant or
co-author is named. After every file Claude writes or edits, the names check (`npm run names`, see above) runs and
shows Claude what it found. Commits and edits you make yourself are not checked by a hook; `npm run check` and the
checks on a pull request still catch the names.

## Checks and deploy

- **On every pull request** (`.github/workflows/checks.yml`): `npm run check`, the Vitest tests beside the files they
  test (`npm test`), every story once in Chrome, a build against the test project, the routes through the real app
  and every address of the dashboard on a local Supabase, and the pgTAP tests in a fresh local database. The pgTAP
  tests run only when the pull request changes a file they read, such as one in `supabase/` (the job "database" lists
  them); otherwise that job skips its steps and still reports green.
- **Database files** (`.github/workflows/write-database-files.yml`, on a pull request with a migration): adds a commit with
  the TypeScript types and `supabase/database/` when they do not match the migrations yet. GitHub holds the checks of its
  own commit until someone presses "Approve workflows to run" in the pull request.
- **Deploy** (`.github/workflows/deploy-directadmin.yml`): builds one of the two sites and copies `out/` to the web host
  with rsync. Every push to `develop` (a merged pull request) builds the test site, and every build of the test site
  first pushes the new migrations to the test database. After them, a push that changes `supabase/functions/` or
  `supabase/config.toml` deploys the Edge Functions listed in the workflow (`FUNCTIONS`) to the test project; a
  publication does not. Here and on live this looks only at the commits of that push: a change whose run GitHub
  cancelled while it waited, or whose deploy failed, reaches the project with the next push that changes a function, or
  by hand (skill write-migration). The Edge Function `trigger-deploy` starts the workflow too, after something is
  published, for the site of its own project (its secret `DEPLOY_SITE`). By hand in GitHub Actions, pick the branch and
  the site that belong together:
  - `test`: https://test.dutchanimecommunity.nl, built from `develop` and the test project. It gets a `robots.txt` and
    an `X-Robots-Tag` header, so search engines and AI crawlers stay away from the test data;
  - `live`: https://dutchanimecommunity.nl, built from `main` and the live project.
- **Live database** (`.github/workflows/migrate-live.yml`, on a push to `main` that brings new migrations or changes
  the Edge Functions): lists the migrations and function files the push brings, waits until the owner approves the run
  in GitHub (it asks for a review, because it runs in the environment "live"), then pushes every migration the live
  database lacks and, when the push changed them, deploys the Edge Functions listed in the workflow. It does not build
  the live site: that is the deploy by hand.
  Approve the run before anything is published on live, or the live site is built against a database that lacks the
  new migrations. A migration never copies pages from test to live; it only changes what is already in the database it
  runs on.
- **Storybook** (`.github/workflows/deploy-storybook.yml`, on every push to `develop`): builds Storybook and
  publishes it on GitHub Pages, at https://storybook.dutchanimecommunity.nl (Settings › Pages). Not on the web host,
  where its visits would count towards the data limit of the live site. Storybook has no Supabase, so nothing from the
  database is published.
- **Rules for `develop` and `main`** (GitHub › Settings › Rules): they cannot be deleted or force-pushed, and a pull
  request into them merges only when "checks" and "database" are green. After a merge GitHub deletes the feature branch
  by itself; `develop` and `main` stay.

The workflows read these repository secrets (Settings › Secrets and variables › Actions). The values are in your
`.env.local`; the secret key and the test accounts' password are never needed in GitHub:

| Secret | Value | Used by |
| --- | --- | --- |
| `TEST_SUPABASE_URL`, `TEST_SUPABASE_PUBLISHABLE_KEY` | the test project's address and publishable key | checks, deploy of `test` and of its Edge Functions |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | the live project's address and publishable key | deploy of `live` and of its Edge Functions |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the public half of the push key pair | deploy |
| `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY` | the web host | deploy |

Push notifications use one VAPID key pair, the same for the test site and the live one. Its parts are set in three
places:

1. The public half: the repository secret `NEXT_PUBLIC_VAPID_PUBLIC_KEY` above, which both builds read, and on your
   computer `.env.local`. Phones subscribe with it.
2. Both halves and a contact address: the secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` of the
   test project, set by hand as `supabase/functions/.env.example` says. The Edge Function `send-push` signs every push
   with them.
3. The same three secrets of the live project.

When `send-push` signs with another pair than the one a phone subscribed with, Apple and Google refuse every push to
that phone, and the function's log names their reason. After a new pair, put its public half in 1 and deploy both
sites again (the build writes it into the site's script), and put both halves in 2 and 3. Then, on each device, open
Jij › Meldingen once and press "Meldingen aanzetten op dit apparaat": that replaces its old subscription.

The site's own address, `NEXT_PUBLIC_SITE_URL`, is no secret: the deploy writes it in per site (the test site or the
live one), and on your computer it is `http://localhost:3000` from `.env.local`. Signing in with Discord sends you back
to its `/login/`, which must be listed under the allowed redirect URLs of that Supabase project, and the dashboard's
links to the site (an event's page, a survey) lead there.

The database addresses and the access tokens for the Edge Functions are not repository secrets but environment
secrets (Settings › Environments), so only the jobs that migrate or deploy the functions can read them, and only from
their own branch:

| Environment | Secret `DATABASE_URL` | Secret `SUPABASE_ACCESS_TOKEN` | Branch | Approval |
| --- | --- | --- | --- | --- |
| `test` | `TEST_DATABASE_URL` from `.env.local` | an access token of Supabase for the test project only, with Edge Functions read and write | `develop` | none: the merge is the approval |
| `live` | `LIVE_DATABASE_URL` from `.env.local` | the same, for the live project | `main` | the owner, per run |

The project ref the functions need is the first part of `TEST_SUPABASE_URL` or `SUPABASE_URL`, so it is no secret of
its own. Without `SUPABASE_ACCESS_TOKEN` a run deploys no function and says so on its summary page.

## Read further

Storybook ([online](https://storybook.dutchanimecommunity.nl), or `npm run storybook`) for every shape you can see, every part that
gets its data as props, and the reference pages; `CLAUDE.md` and `.claude/` for the rules, the skills and the agent (see "Rules" above).

## License

All rights reserved. The repository is public to be read, not to be reused: nobody may use, copy or distribute any
part of it without the owner's written permission. See [`LICENSE`](LICENSE).
