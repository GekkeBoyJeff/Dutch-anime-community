# Dutch Anime Community — website

The website and the dashboard of the Dutch Anime Community (DAC), the Dutch-language anime community on
[Discord](https://discord.gg/dutchanimecommunity).

- **The site** (`/`, `/agenda/`, `/nieuws/` …) is made of pages that the team builds in the dashboard's page editor, block
  by block.
- **The dashboard** (`/dashboard/`) is where the team plans events, keeps the money, handles members and messages, and
  edits the site. You sign in with Discord.

Built with Next.js 16 (App Router, **static export**), React 19, Sass and Supabase. Everything in the code is in English
(names, files, CSS classes, comments); only the text a visitor or editor reads is in Dutch. The route folders keep their
Dutch names, because a folder is the address in the browser (see `.claude/rules/readable-code.md`, "Language").

**Static export** means `npm run build` writes plain HTML, CSS and JavaScript into `out/`, and that folder is copied to the
web host. There is no server of our own. Every read and write of data happens in the browser, straight to Supabase, and
the database itself decides who may do what (RLS, see below).

`npm run build` does two things: `next build` makes the site, then `serwist build` makes the service worker
(`src/sw.ts` → `out/sw.js`, settings in `serwist.config.mjs`), which makes the site an installable app and shows push
notifications. The worker only exists in the built site: `npm run dev` has none, so nothing a worker caches gets in the
way while you work. `npm run start` shows the built site on http://localhost:3000, the port of `npm run dev`. The
worker the built site registers stays in the browser for that port: when you go back to `npm run dev`, remove it once
(DevTools › Application › Service workers › Unregister), so it does not sit in front of dev.

## Start

```bash
nvm use                      # Node 26
npm install
cp .env.example .env.local   # fill in the values; ask the owner for them
npm run dev                  # http://localhost:3000
npm run storybook            # http://localhost:6006, every component on its own (online: storybook.dutchanimecommunity.nl)
```

`LOCAL_DEV` at the top of `.env.local` picks the Supabase project that `npm run dev` and `npm run build` use:
- `true`: the **test project**, with test data;
- `false`: the **live project**, the real data.

Never add a `.env.development.local`: Next.js reads it before `.env.local`, so it would overrule that switch.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app/` | the addresses: a route file per page, of one line where its page is a component in `src/materials`; the layouts, with the query cache beside the root layout (`QueryCacheProvider.tsx`); the site's build routes |
| `src/app/(site)/` | the public site. `[[...slug]]/page.tsx` builds every page made in the page editor, at its own address; a folder of its own only where the code makes the page (`login`, `events/[slug]`, `nieuws/[slug]`); `voorbeeld/` is the preview the page editor shows |
| `src/app/dashboard/` | the dashboard's addresses, one folder per module (`evenementen`, `geld`, `leden`, `inhoud`, `berichten`, `beheer`, `jij` …); Start, at `/dashboard/`, in `(start)/` |
| `src/app/enquete/` | a survey that anyone with the link fills in, also without an account |
| `src/data/` | everything that talks to the outside world (Supabase, storage, Edge Functions, AniList), one folder per subject (`members`, `events`, `money` …): loaders, queries and saves; and the two Supabase clients, `useSave` |
| `src/materials/basics/` | the smallest pieces: Button, Title, Media, Columns/Column, Section … |
| `src/materials/components/` | pieces built from basics: Card, Modal, Menu, Tabs, MemberCard … |
| `src/materials/forms/` | form fields: Field, TextInput, Select, NumberField … |
| `src/materials/contentBlocks/` | the blocks a page is built from (Hero, MediaText, EventTimeline, TeamGrid …), each named after its form, and `contentBlocks.ts`, the list of them |
| `src/materials/structures/` | the frame of the site: SiteFrame, Navigation, Footer, Article |
| `src/materials/dashboard/` | pieces only the dashboard uses: DashboardMenu, DashboardHeader, EventList …; and per subject (`members/`, `events/` …) the dashboard's pages and the parts written for them |
| `src/materials/site/` | the public site's screens outside the blocks: signing in, filling in a survey, the preview, the page after deleting an account |
| `src/lib/` | plain functions, constants and settings, a folder per subject for what is about one: dates, amounts, `dashboardModules.ts` (the dashboard's map), `notify` (a toast) |
| `src/hooks/` | React hooks without markup and without data |
| `src/design-system/` | colours (`theme.scss`), spacing and type tokens, breakpoints, the base styles, and `globalStyles.ts`: every stylesheet every page shares, in one fixed order |
| `supabase/migrations/` | the database, one change per file, in date order |
| `supabase/tests/` | pgTAP tests: one per table policy or SQL function |
| `supabase/functions/` | Edge Functions: the few things that need a secret or an outside API (Discord, Ko-fi, mail, push) |
| `.claude/` | the working rules: rules, skills, the reviewer agent, the hooks and the plans (see "Rules" below) |

Where a file goes follows from what it is and what it is about, never from how many screens use it
(`.claude/rules/placing-code.md`). The code is being moved into this shape (`.claude/plans/move-to-materials-and-data.md`);
a module that has not moved yet still has its pages in `page.tsx`, one `_parts/` for the parts of its screens and one
`_data/` for loading and saving.

Every component has its own folder: `<Name>.tsx` (with its props type), `<Name>.scss` and `<Name>.stories.tsx`. A content
block also has `<Name>.editor.ts`: the fields the page editor shows for it.

## How do I…

### …add a page to the site?

1. In the dashboard: "Inhoud › Pagina's › Nieuwe pagina". Give it a title and an address; a `/` makes a page under
   another one (`over-dac/geschiedenis`). Only the web developer can do this. Fill it with blocks and approve it.
2. The menu bar and the footer: every page follows Home's, which you change in Home's editor (the rows "Menubalk" and
   "Footer" above and under its blocks). In the editor of any other page, choose one of those rows and "Eigen menubalk
   voor deze pagina" to give that page its own. Which item lights up is "Actief in het menu" in the page's settings; an
   item also lights up on its own address and every address under it.
3. `npm run build` (or the deploy workflow) builds the page. No code is needed: one catch-all page,
   `src/app/(site)/[[...slug]]/page.tsx`, builds every page that is on the site. The database keeps pages off the
   addresses where the code has a page of its own (`/login`, `/dashboard`, `/events/…`).

### …add a content block?

One folder in `src/materials/contentBlocks/` and one line in `contentBlocks.ts`, named after its form (`MediaText`, not
`WhoAmeliaIs`). The steps: `.claude/rules/content-blocks.md` ("Adding a block").

### …add a page to the dashboard?

1. A route file in its module: `src/app/dashboard/<module>/<page>/page.tsx`, one line that re-exports the page
   component `src/materials/dashboard/<subject>/<Name>Page/`. The folder is the address and keeps its Dutch name; the
   page has an English name.
2. An entry in `MODULES` in `src/lib/dashboardModules.ts`. That puts it in the menu, the header and the search (⌘K).
   `shows` hides it from whoever has no use for it.
3. Its data comes from a loader with a query after it (TanStack Query, which keeps what a page loaded so coming back
   shows it at once), in `src/data/<subject>/`, in the file of its topic; a save is a `useSave` in that same file. Its
   address goes in `src/data/pageQueries.ts` with that query, so a link to the page fetches its data ahead.
   The page sits in the frame `DashboardPage`, which draws the header and, when loading fails, the same message with a
   retry on every page: `.claude/rules/dashboard-pages.md`, step by step in the skill
   `.claude/skills/new-dashboard-page/`. Notifications (`src/materials/dashboard/notifications/NotificationsPage/`)
   is the smallest page in this shape.
4. Styles of its own go in `<Name>Page.scss` in the page component's folder, listed in `dashboardStyles.ts`, under the
   page's main class: `.claude/rules/scss.md`, rules 2 and 3.
5. Hiding a page in the menu protects nothing. What someone may read or change is decided in the database (next step).

### …add a table?

A migration with the table **and its RLS policies** (row level security: the browser talks to the database directly, so
a hidden button stops nobody), a pgTAP test for every policy, and the regenerated types. The steps:
`.claude/skills/write-migration/SKILL.md`; the rules: `.claude/rules/database.md`. A migration is never pushed by
hand: the merge does it (see "Checks and deploy").

### …add a component?

First answer: **what is its meaning, in one sentence?** A Button is a button; a Media shows an image or a video. Whatever
does not fit that sentence does not go into the component: the page that wants it solves it there. Its folder, files,
props, story and how to tell what belongs: `.claude/rules/components.md`.

### …show a picture?

Every picture goes through `Media` (`src/materials/basics/Media/`). The component that draws it gives it three things,
each one value or one per screen width (`{ default, tablet, desktop }`, as `span` on a `Column`):
- `size`: the largest width it takes on that screen, in CSS pixels, never more than the page (`--page-size`). Measure it
  in Storybook: the panel "Beeldmaten" under a story, "Alle breakpoints meten", shows per picture the width it asks and
  the width it is drawn at the narrowest and widest width of every range, and the file a browser takes at 1×, 2× and 3×;
- `ratio`: its shape, a name such as `'16by10'` or `'1by1'` (the list is `MediaRatio` in `Media.tsx`);
- `crop`: the point that stays in view, `'50% 0%'` (top centre) unless you give another.

Media draws the picture with `next/image`. Every photo exists in a few widths besides its original
(`IMAGE_WIDTHS` in `src/lib/imageWidths.mjs`: `dac-meetup.webp`, `dac-meetup-640.webp` …). From `size` and `ratio` Media
tells the browser how wide the picture is per screen (`sizes`), and the browser takes the smallest width that is sharp
enough; the image loader (`src/lib/getImageUrl.ts`) gives the file of that width. The frame crops with `object-position`.
A content block passes only the picture (`src`, `alt`): the component decides how it is shown. Without `size` a
picture shows its original file; so do an SVG, a GIF and a picture from elsewhere (a Discord avatar).

Where the widths come from:
- **a photo uploaded in the dashboard**: the browser makes them before the upload (`src/data/uploadImage.ts`), at most
  2000 pixels, as WebP (JPEG in Safari). Removing or copying a photo takes its widths along (`getImagePaths`);
- **a photo in `public/media`**: `npm run images` (`scripts/makeImageWidths.mjs`, with sharp) makes them next to it. They
  go into git. A photo that is replaced gets a new file name: browsers keep a picture for a year (`public/.htaccess`).

### …try things with data?

- **The site and the dashboard**: `LOCAL_DEV=true`, then `npm run dev`. Everything you do lands in the test project.
- **As another rank** (member, yakuza, treasurer …): on `/login/` in `npm run dev` there is a form "Inloggen als
  testaccount". The test accounts exist only in the test project; their password is `TEST_ACCOUNT_PASSWORD` in your
  `.env.local`. The addresses are in the test project under Authentication › Users. They are never written in the code:
  the repository is public.
- **One component**: `npm run storybook`.
- **The database rules**: `supabase test db` (see "…add a table?").

## Styling

Stylesheets have no comments. Every `.scss` file gets `src/design-system/_tokens.scss` and `_interactions.scss` put in
front of it by the build (`styles.config.mjs`), so no file writes `@use`. The tokens, the colorsets, the mixins and how
a stylesheet is nested and loaded are all in one place: `.claude/rules/scss.md`.

## `npm run check`, and what to do when it fails

Run it before you call something done. It runs four tools after each other and stops at the first that fails:

| Tool | What it checks | A failure looks like | What you do |
| --- | --- | --- | --- |
| `tsc` (TypeScript) | that every value has the type the code expects | `src/app/…/page.tsx(12,5): error TS2322: Type 'string' is not assignable to type 'number'.` | open that file at that line; pass the right type, or fix the type |
| `eslint` | the code rules, among them the import rule below | `src/…/X.tsx  4:1  error  …  no-restricted-imports` | read the message; it says what to do |
| `knip` | files, exports and packages that nothing uses | `Unused files (1)  src/lib/oldHelper.ts` or `Unused exports (1)` | remove what is unused, or use it where it was meant to be |
| `scripts/checkNames.mjs` | that no class or custom property in a stylesheet, and no file name, in `src/` uses a Dutch word from the glossary in `.claude/rules/readable-code.md` | `src/…/x.scss:12: class "leden-row" uses the Dutch word "leden": use "members".` | rename it to the English word the message gives, in the stylesheet and the markup |

The rules that ESLint guards here:
- **`no-restricted-imports`**: never import from `src/app`; a page never imports another page. Where a file goes
  instead: `.claude/rules/placing-code.md`.
- **`import/order`**: imports sorted by where they come from (packages first, then `@/…`, then `./…`), with a page's
  own stylesheet last. Moving the line fixes it.
- **`@typescript-eslint/no-restricted-imports`**: a component in `src/materials` never imports `@/data/supabase` (the page
  loads, the component shows; a content block's own loader is the exception), and `src/lib` and `src/hooks` import only
  the props type of a component (`import type`).
- **`no-nested-ternary`**, **`@typescript-eslint/consistent-type-definitions`** (`type`, never `interface`) and
  **`@next/next/no-img-element`** (every picture through Media) are errors.

`npm run lint`, `npm run typecheck`, `npm run unused` and `npm run names` run one tool alone.

## Rules

The working rules live in `.claude/`, split the way Claude Code is built to use them; a person can read them as a
handbook.

**`CLAUDE.md`** (at the root): what is true everywhere. Its part "The rules in short" lists every rule in one line,
with the file that works it out.

**Rules** (`.claude/rules/`): how code is written here, one file per topic. The `paths:` at the top of a rule say which
files it is about; Claude Code loads it as soon as it reads or edits one of them.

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

**Plans** (`.claude/plans/`): the record of a large change: what is changed, why, in which phases, and how far it is.
`restructure-dashboard.md` is the plan for the dashboard's new shape; the rules already describe that shape, and the
plan's "Status" says which modules have it.

## Checks and deploy

- **On every pull request** (`.github/workflows/checks.yml`): `npm run check`, a build against the test project, and the
  pgTAP tests in a fresh local database.
- **Deploy** (`.github/workflows/deploy-directadmin.yml`): builds one of the two sites and copies `out/` to the web host
  with rsync. Every push to `develop` (a merged pull request) builds the test site, and every build of the test site
  first pushes the new migrations to the test database. The Edge Function `trigger-deploy` starts it too, after
  something is published, for the site of its own project (its secret `DEPLOY_SITE`). By hand in GitHub Actions, pick
  the branch and the site that belong together:
  - `test`: https://test.dutchanimecommunity.nl, built from `develop` and the test project. It gets a `robots.txt` and
    an `X-Robots-Tag` header, so search engines and AI crawlers stay away from the test data;
  - `live`: https://dutchanimecommunity.nl, built from `main` and the live project.
- **Live database** (`.github/workflows/migrate-live.yml`, on a push to `main` that brings new migrations): lists the
  migrations the push adds, waits until the owner approves the run in GitHub (it asks for a review, because it runs in
  the environment "live"), then pushes every migration the live database lacks. It does not build the live site: that
  is the deploy by hand.
  Approve the run before anything is published on live, or the live site is built against a database that lacks the
  new migrations. A migration never copies pages from test to live; it only changes what is already in the database it
  runs on.
- **Storybook** (`.github/workflows/deploy-storybook.yml`, on every push to `develop`): builds Storybook and copies it
  with rsync to its own subdomain on the web host, https://storybook.dutchanimecommunity.nl, with the same SSH secrets
  as the deploy. Storybook has no Supabase, so nothing from the database is published.
- **Rules for `develop` and `main`** (GitHub › Settings › Rules): they cannot be deleted or force-pushed, and a pull
  request into them merges only when "checks" and "database" are green. After a merge GitHub deletes the feature branch
  by itself; `develop` and `main` stay.

The workflows read these repository secrets (Settings › Secrets and variables › Actions). The values are in your
`.env.local`; the secret key and the test accounts' password are never needed in GitHub:

| Secret | Value | Used by |
| --- | --- | --- |
| `TEST_SUPABASE_URL`, `TEST_SUPABASE_PUBLISHABLE_KEY` | the test project's address and publishable key | checks, deploy of `test` |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | the live project's address and publishable key | deploy of `live` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the public half of the push key pair | deploy |
| `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY` | the web host | deploy, Storybook |

The site's own address, `NEXT_PUBLIC_SITE_URL`, is no secret: the deploy writes it in per site (the test site or the
live one), and on your computer it is `http://localhost:3000` from `.env.local`. Signing in with Discord sends you back
to its `/login/`, which must be listed under the allowed redirect URLs of that Supabase project, and the dashboard's
links to the site (an event's page, a survey) lead there.

The database addresses are not repository secrets but environment secrets (Settings › Environments), so only the job
that migrates can read them, and only from its own branch:

| Environment | Secret `DATABASE_URL` | Branch | Approval |
| --- | --- | --- | --- |
| `test` | `TEST_DATABASE_URL` from `.env.local` | `develop` | none: the merge is the approval |
| `live` | `LIVE_DATABASE_URL` from `.env.local` | `main` | the owner, per run |

## License

All rights reserved. The repository is public to be read, not to be reused: nobody may use, copy or distribute any
part of it without the owner's written permission. See [`LICENSE`](LICENSE).
