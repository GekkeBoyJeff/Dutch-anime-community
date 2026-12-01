# Dutch Anime Community — website

The website and the dashboard of the Dutch Anime Community (DAC), the Dutch-language anime community on
[Discord](https://discord.gg/dutchanimecommunity).

- **The site** (`/`, `/agenda/`, `/nieuws/` …) is made of pages that the team builds in the dashboard's page editor, block
  by block.
- **The dashboard** (`/dashboard/`) is where the team plans events, keeps the money, handles members and messages, and
  edits the site. You sign in with Discord.

Built with Next.js 16 (App Router, **static export**), React 19, Sass and Supabase. Code and comments are in English; the
text on the site is in Dutch.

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

Never add a `.env.development.local`: Next.js reads it after `.env.local`, so it would overrule that switch.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app/(site)/` | the public site. `[[...slug]]/page.tsx` builds every page made in the page editor, at its own address; a folder of its own only where the code makes the page (`login`, `events/[slug]`, `nieuws/[slug]`) |
| `src/app/(site)/voorbeeld/` | the preview the page editor shows while you edit |
| `src/app/dashboard/` | the dashboard. One folder per module (`evenementen`, `geld`, `leden`, `inhoud`, `berichten`, `beheer`, `jij` …) |
| `src/app/e/` | a survey that a member fills in from a link |
| `src/materials/basics/` | the smallest pieces: Button, Title, Media, Columns/Column, Section … |
| `src/materials/components/` | pieces built from basics: Card, Modal, Menu, Tabs, MemberCard … |
| `src/materials/forms/` | form fields: Field, TextInput, Select, NumberField … |
| `src/materials/contentBlocks/` | the blocks a page is built from (Hero, MediaText, EventTimeline, TeamGrid …), each named after its form, and `contentBlocks.ts`, the list of them |
| `src/materials/structures/` | the frame of the site: Navigation, Footer, Article |
| `src/materials/dashboard/` | pieces only the dashboard uses: DashboardMenu, DashboardHeader, EventList … |
| `src/lib/` | plain helpers used in several places: the Supabase client, loaders, `dashboardModules.ts` (the dashboard's map) |
| `src/hooks/` | React hooks used in several places |
| `src/design-system/` | colours (`theme.scss`), spacing and type tokens, breakpoints, the base styles, and `globalStyles.ts`: every stylesheet every page shares, in one fixed order |
| `supabase/migrations/` | the database, one change per file, in date order |
| `supabase/tests/` | pgTAP tests: one per table policy or SQL function |
| `supabase/functions/` | Edge Functions: the few things that need a secret or an outside API (Discord, Ko-fi, mail, push) |
| `.claude/skills/` | the working rules for Claude Code, with the why and examples (see "Rules" below) |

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

One folder and one line, explained step by step in `.claude/skills/building-content-blocks/SKILL.md`:
1. `src/materials/contentBlocks/<Name>/` with `<Name>.tsx`, `<Name>.scss`, `<Name>.stories.tsx` and `<Name>.editor.ts`. The
   editor file says which fields the editor shows and what a new block starts with. Name the block after its form, what
   you see, not after the one page it is for: `MediaText`, not `WhoAmeliaIs`. If a block of that form exists, use it.
2. One line in `src/materials/contentBlocks/contentBlocks.ts`.
3. If the block shows data from the database (events, posts …): a loader in the same folder (`load<What>.ts`, such as
   `TeamGrid/loadTeam.ts`), named as `load` on the block's line in `contentBlocks.ts`. It fills that data in when the page is
   built.

### …add a page to the dashboard?

1. A folder in its module: `src/app/dashboard/<module>/<page>/page.tsx`.
2. An entry in `MODULES` in `src/lib/dashboardModules.ts`. That puts it in the menu, the header and the search (⌘K).
   `shows` hides it from whoever has no use for it.
3. Hiding a page in the menu protects nothing. What someone may read or change is decided in the database (next step).

### …add a table?

1. A migration in `supabase/migrations/`, named after what it does (`20261201000000_create_events.sql`), with the table
   **and its RLS policies**. RLS (row level security) is the only real protection: the browser talks to the database
   directly, so a hidden button stops nobody.
2. A pgTAP test in `supabase/tests/` for every policy and SQL function: who may read, who may change, who may not.
   Run it with `colima start`, `supabase db start`, then `supabase test db`. Every test makes its own rows.
3. `npm run db:types` writes the TypeScript types from the database into `src/types/database.types.ts`.
4. Push the migration to the test project first. The live project only with the owner's go-ahead.

### …add a component?

First answer: **what is its meaning, in one sentence?** A Button is a button; a Media shows an image or a video. Whatever
does not fit that sentence does not go into the component: the page that wants it solves it there. The rules, and how to
tell, are in `.claude/skills/designing-components/SKILL.md`.

Then: a folder in the right tier of `src/materials/`, with `<Name>.tsx`, `<Name>.scss` and `<Name>.stories.tsx`, and one
line for the stylesheet in `src/design-system/globalStyles.ts` (a dashboard component: `src/materials/dashboard/dashboardStyles.ts`), in
its tier, after the components it uses. The component itself does not import its stylesheet: one list keeps the order
of all styles the same on every page. The story shows what the component is, with plain data. A colour theme is the
Storybook colorset switch, not a story.

### …show a picture?

Every picture goes through `Media` (`src/materials/basics/Media/`). The component that draws it gives it three things,
each one value or one per screen width (`{ default, tablet, desktop }`, as `span` on a `Column`):
- `size`: the largest width it takes on that screen, in CSS pixels, never more than the page (`--page-size`). Measure it
  on the site at the widest phone (767), the widest tablet (1279) and a large screen;
- `ratio`: its shape, a name such as `'16by10'` or `'1by1'` (the list is `MediaRatio` in `Media.tsx`);
- `crop`: the point that stays in view, `'50% 0%'` (top centre) unless you give another.

Media draws the picture with `next/image`. Every photo exists in a few widths besides its original
(`IMAGE_WIDTHS` in `src/lib/imageWidths.mjs`: `dac-meetup.webp`, `dac-meetup-640.webp` …). From `size` and `ratio` Media
tells the browser how wide the picture is per screen (`sizes`), and the browser takes the smallest width that is sharp
enough; the image loader (`src/lib/getImageUrl.ts`) gives the file of that width. The frame crops with `object-position`.
A content block passes only the picture (`src`, `alt`): the component decides how it is shown. Without `size` a
picture shows its original file; so do an SVG, a GIF and a picture from elsewhere (a Discord avatar).

Where the widths come from:
- **a photo uploaded in the dashboard**: the browser makes them before the upload (`src/lib/uploadImage.ts`), at most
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

Stylesheets have no comments, so the tools they use are explained here. Every `.scss` file gets
`src/design-system/_tokens.scss` and `_interactions.scss` put in front of it by the build (`styles.config.mjs`), so no
file writes `@use`. These tokens are the design system: every padding, margin, gap and offset is a `spacing()` step (the
nearest one, no `lh` or `ch`), all text a `type()` step, every colour a colour role. Any other value (a width, the size
of a dot, the measurements of the member card) belongs to the one component that needs it, in its own stylesheet, on the
deepest class that uses it. A variant is a plain class chosen with a prop (`size="m"` → `.is-m`), and what changes with
the screen width is written inside the rule with `@include bp()`. Only the layout pieces (Column, Media, PhotoPlaceholder,
UserChip) take a value per screen width as a prop, because the block that places them decides it. No fixed heights.

| Tool | What it does | Example |
| --- | --- | --- |
| `spacing(step)` | one step of the spacing scale: `xs` 4, `s` 8, `m` 12, `l` 16, `xl` 24, `2xl` 32, `3xl` 48, `4xl` 64, `5xl` 96, `6xl` 128 px. Every margin, padding and gap is one of these | `gap: spacing(m);` |
| `@include type(step)` | a whole type step (size, line height, weight, tracking): `jumbo`, `display`, `title-1` … `title-4`, `body-large`, `body`, `small`, `caption`. The phone size below the tablet width, the desktop size from there (the four largest steps have their own tablet size) | `@include type(title-3);` |
| `@include type-size(step)` | only the font size of a step, for text that keeps its own line height and weight | |
| `@include bp(name)` | a media query, mobile first: the rule applies from that width up (`tablet`, `desktop`). `bp(tablet, true)` is only on a phone; `bp(desktop, $max: true)` is phone and tablet | `@include bp(tablet) { … }` |
| `@include media-ratios` | the classes of a picture's frame shape (`is-16by10`, `is-1by1-tablet` …), one per ratio in `$media-ratios` and per screen width; Media and PhotoPlaceholder put them on their frame | |
| `@include on-colorset(name)` | a rule that only applies inside one colorset, whether the colorset sits on the component's own root or on a section around it | `@include on-colorset(dark) { … }` |
| `$rounded-xs` … `$rounded-full` | the corners: `xs` tags, `s` small images and list items, `m` the member card, `l` the page panel, `full` buttons, filters and avatars. Cards and sections use `$card-radius` and `$section-radius` | |
| `$line`, `$line-strong` | the width of a hairline and of a firmer line | |
| `$speed`, `$speed-fast`, `$ease` | motion: lifting and tilting take `$speed`, a colour change `$speed-fast`. All motion stops under "reduce motion" | |

**Colours come from the colorset**, never as a fixed value. A colorset is a set of colour roles for one kind of surface.
There are five: `white`, `light`, `secondary`, `primary` and `dark`. Each one is a `[data-colorset='…']` block in
`src/design-system/theme.scss`, and its name is also in `COLORSETS` in `src/materials/basics/Section/Section.tsx`. A
Section puts the attribute on its element, and everything inside reads the roles:
- `$background`, `$color`, `$color-secondary`, `$color-tertiary`: the surface and its text;
- `$border`, `$border-strong`, `$card`, `$control`, `$hover`, `$tag`, `$selected`, `$focus`: what sits on it;
- `$action`, `$action-hover`, `$on-action`: the main button. It is yellow, except on `primary`, where it turns ink.

A few colours are the same on every surface: Discord, the glass and photo fills (they sit on a photo, not on the
colorset), the rank metals of the member card, the status colours and the chart colours.

Mixins for interaction (`_interactions.scss`):
- `interactive`: the hover and focus of anything you can press;
- `link-underline`: the underline of a text link;
- `overlay-backdrop` and `popup-enter-exit`: the dim layer behind a dialog, and how a popup comes and goes;
- `field-control`: the look every text field shares (input, text area, select, number field);
- `soft-lines`: the gold lines behind a member card.

Type in markup is class-based: `<p className="title is-h3">`, `<p className="body is-small">`. What text looks like
comes from the class, not from the element.

## `npm run check`, and what to do when it fails

Run it before you call something done. It runs three tools after each other and stops at the first that fails:

| Tool | What it checks | A failure looks like | What you do |
| --- | --- | --- | --- |
| `tsc` (TypeScript) | that every value has the type the code expects | `src/app/…/page.tsx(12,5): error TS2322: Type 'string' is not assignable to type 'number'.` | open that file at that line; pass the right type, or fix the type |
| `eslint` | the code rules, among them the import rule below | `src/…/X.tsx  4:1  error  …  no-restricted-imports` | read the message; it says what to do |
| `knip` | files, exports and packages that nothing uses | `Unused files (1)  src/lib/oldHelper.ts` or `Unused exports (1)` | remove what is unused, or use it where it was meant to be |

The rules that ESLint guards here:
- **`no-restricted-imports`**: never import from `src/app`. A page never imports another page. Code used by one page
  goes in that page's folder (`./X`); code used by a whole module in the module's folder (`../X`); code used in several
  places in `src/lib`, `src/hooks` or `src/materials`.
- **`import/order`**: imports sorted by where they come from (packages first, then `@/…`, then `./…`), with a page's
  own stylesheet last. Moving the line fixes it.

`npm run lint`, `npm run typecheck` and `npm run unused` run one tool alone.

## Rules

`CLAUDE.md` holds the rules for writing code here: where a file goes, how things are named, how to comment, what a
component may do. The skills in `.claude/skills/` explain each rule with examples. Claude Code loads them by itself when
you work in the matching folders; a person can read them as a handbook.

| Skill | Covers |
| --- | --- |
| `designing-components` | what belongs in a component, its props, its story |
| `placing-code` | where a file goes and how it is imported |
| `building-content-blocks` | blocks, their editor fields and loaders |
| `testing-with-data` | `LOCAL_DEV`, the test accounts, Storybook, pgTAP, the Supabase traps |
| `writing-readable-code` | names, comments, the shape of code |
| `writing-scss` | SCSS nested as deep as the markup, and the traps of doing so |
| `executing-the-readability-plan` | the clean-up of November 2026, phase by phase |

## Checks and deploy

- **On every pull request** (`.github/workflows/checks.yml`): `npm run check`, a build against the test project, and the
  pgTAP tests in a fresh local database.
- **Deploy** (`.github/workflows/deploy-directadmin.yml`): builds one of the two sites and copies `out/` to the web host
  with rsync. Every push to `develop` (a merged pull request) builds the test site. The Edge Function `trigger-deploy`
  starts it too, after something is published, for the site of its own project (its secret `DEPLOY_SITE`). By hand in
  GitHub Actions, pick the branch and the site that belong together:
  - `test`: https://test.dutchanimecommunity.nl, built from `develop` and the test project. It gets a `robots.txt` and
    an `X-Robots-Tag` header, so search engines and AI crawlers stay away from the test data;
  - `live`: https://dutchanimecommunity.nl, built from `main` and the live project.
- **Storybook** (`.github/workflows/deploy-storybook.yml`, on every push to `develop`): builds Storybook and copies it
  with rsync to its own subdomain on the web host, https://storybook.dutchanimecommunity.nl, with the same SSH secrets
  as the deploy. Storybook has no Supabase, so nothing from the database is published.
- **Rules for `develop` and `main`** (GitHub › Settings › Rules): they cannot be deleted or force-pushed, and a pull
  request into them merges only when "checks" and "database" are green. After a merge GitHub deletes the feature branch
  by itself; `develop` and `main` stay.

The workflows read these repository secrets (Settings › Secrets and variables › Actions). The values are in your
`.env.local`; the database addresses, the secret key and the test accounts' password are never needed in GitHub:

| Secret | Value | Used by |
| --- | --- | --- |
| `TEST_SUPABASE_URL`, `TEST_SUPABASE_PUBLISHABLE_KEY` | the test project's address and publishable key | checks, deploy of `test` |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | the live project's address and publishable key | deploy of `live` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the public half of the push key pair | deploy |
| `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY` | the web host | deploy, Storybook |
