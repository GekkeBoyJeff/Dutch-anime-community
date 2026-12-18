# CLAUDE.md

How this codebase is built, and the rules Claude keeps while working in it. The goal: someone who has never seen the
project, a junior included, finds any piece of code in one guess and understands it without asking.

This file holds what is true everywhere. The rules in `.claude/rules/` work each topic out and load as soon as a
matching file is read or edited; the skills in `.claude/skills/` are procedures, step by step; the agent
`architecture-reviewer` reviews a plan or a change; the hooks in `.claude/settings.json` check every commit message and,
after every edit, the names in `src/` for Dutch words.
Claude Code lists the skills and the agent by itself; the README ("Rules") gives the overview.

## Git

- Never run `git add`, `git commit`, `git push`, `git stash` or anything else that touches the index, unless the owner
  asks in that message. One approval is not a standing mandate.
- Committing, pushing and merging go through `/commit-and-merge`, which only the owner starts: a feature branch, a
  pull request into `develop`, green checks, a merge. Never commit on `develop` or `main`, and never merge into `main`
  unless the owner asks for it. Only the steps of the move to `src/modules/` go through `/commit-and-merge-breaking`, into
  `feature/change-src-structure`, until that branch lands in `develop`.
- A branch is named after what it does: `feature/<verb>-<what>-<kind>`, in lower case with hyphens. The verb says what
  happens (`add`, `change`, `remove`, `fix`), then the part by its own name, then the kind of part in this project's
  word for it (`content-block`, `component`, `page`, `rule`, `skill`, `workflow`, `migration` …); a change across
  several parts takes the part it is about: `feature/change-thank-you-content-block`, `feature/change-branch-name-rule`.
  Never a name that only says the topic, such as `feature/thank-you-names`.
- To put a file back to HEAD use `git show HEAD:<path> > <path>`, never `git checkout` or `git restore`.
- Never name Claude, AI or an assistant in a commit, a pull request or a comment, and never add a co-author. The commit hook in
  `.claude/settings.json` refuses such a commit message, and one without "What:", "How:" and "Why:".

## Environment

- Node 26 (`.nvmrc`). Run `node -v` before any build, typecheck or test; `nvm use` if it is not 26.
- There are two hosted Supabase projects, test and live. `LOCAL_DEV` at the top of `.env.local` picks which one
  `npm run dev` and `npm run build` use (`true` = test; see `.env.example`). Never add a `.env.development.local`: it
  overrules that switch. Writing to either hosted project needs the owner's approval at that moment.
- Migrations follow the branch and are never pushed by hand: a merge into `develop` pushes them to the test project, and
  `develop` merged into `main` pushes them to live after the owner approves the run in GitHub (README, "Checks and deploy").
- The local database (`colima start`, then `supabase db start`) is only for `supabase test db` and `npm run db:types`;
  test data lives in the test project.
- Never stop a server the owner started (Storybook, the dev server): start your own on another port. Never `rm -rf .next`
  while a dev server runs.

## What is here

`README.md` is the handbook for people: how to start, the map of the folders ("Where things are"), a short "How do I…"
that links to the steps, what `npm run check` does, deploy and secrets, and an overview of the rules, skills, agent and
hooks in `.claude/`. Read the part you need (where a file belongs: "Where things are"); it is not loaded with this file.
The guides in Storybook (`src/stories/`: "Start here", "For designers", "For developers", whose "3. Adding things"
holds the steps) explain the framework with examples and link to the rules; the rules themselves stay here and in
`.claude/rules/`.

## 1. How to work

- Build the feature that was asked for, nothing next to it: no "while I'm here", no options nobody asked for, no
  fallback for a case that cannot happen. Something you notice on the way is noted for the owner, not built.
- Before writing, say which files you will create or change. **More than 6 new files for one feature: stop and explain
  why first.**
- **Build it the way the framework intends, at its root.** No quick fix on top of a weak setup: fix the setup. No extra
  file, folder, library, config entry or experimental flag for what the framework or an existing file already covers,
  and nothing built only for local use. Little code for a small thing.
- **One place, one source.** Nothing is described twice: no second list kept by hand next to the thing it describes, no
  two components or helpers that do the same job. The same things are unified (one viewer, one loader) and reused;
  what only looks alike stays apart (`readable-code.md`).
- When a feature is removed, its files, tables and packages go with it in the same change. `npm run unused` (knip) must
  stay clean.
- Ask before you assume. If a request can mean two things, say both and ask. When something comes up that the request
  does not cover, bring what you found and the options with their trade-offs, then wait; never present a finished
  decision. Questions go one at a time, each with your recommended choice; never ask again what the owner already
  answered. When the owner is away, keep building and keep the questions for the end.
- A big change starts with one complete, researched plan that the owner approves; then work it through to the end
  without reporting after every phase, and test everything.
- Report only what you checked: an agent you say is running, a step you call done, a page you call live. Building from
  a design board: compare the result with the board on screen (Playwright screenshots), not by reading the code.
- ESLint stays as it is: change its rules only when asked. When `npm run check` fails, explain in plain words what the
  message means and how it was fixed.
- A task given to a subagent is still a decision: put the rules it needs in its brief, word for word. Agents may read in
  parallel; edits to the same files and browser runs happen one at a time. Check what an agent actually did (`git
  status`, its report, the files) before saying it is done.

## 2. The rules in short

Each line holds everywhere; the rule after it works it out and loads by itself when you read or edit its files.

- **Where code lives** (`placing-code.md`): what a file is and what subject it is about decide, never how many screens
  use it, so nothing moves when a second screen needs it. Everything that talks to the outside world in
  `src/data/<subject>/`; a subject's pages and parts in `src/materials/dashboard/<subject>/`; shapes any screen fills
  in the tiers of `src/materials`; hooks in `src/hooks`, plain functions in `src/lib` (with a subject folder when they
  are about one); a route file in `src/app` is one line. A call whose options must be the same everywhere (a date, an
  amount) is one function in `src/lib`. Never import `@/app/…`; imports flow `src/app` → `src/materials` → `src/data`
  → `src/lib`.
- **Names and comments** (`readable-code.md`): a name says what a thing does (`getStanding`, `EventDraft`, `isOpen`,
  `handleSave`, `url`), and the same thing has the same prop name everywhere (`items`, `media`, `url`, `heading`,
  `value`, `text`, `icon`). Every file starts with what it is and why; a helper with What, Why and Use; a topic file
  in `src/data` with its topic, then a few sentences per export. Never point at what a reader cannot see (a board, a
  decision code, a date).
- **Language** (`readable-code.md`): everything in the code is English (names, files, classes, keys, comments); only
  what a visitor or editor reads is Dutch. A route folder keeps its Dutch name because it is the address, but nothing
  takes its name from it: the page in `leden/` is `MembersPage` with the class `.members`; the glossary gives the
  English word for each Dutch one.
- **Code shape** (`readable-code.md`): the obvious version, the same thing written once, no nested ternaries, return
  early, `type` and never `interface`; arrow-function components, tabs, single quotes, more than two props one per line.
- **Components** (`components.md`): one job, with its meaning sentence as the header comment. Props describe data
  (`icon="arrow-right"`, never `hasArrow`; `title="Te doen"`, never markup in a prop: only a component that holds
  others takes it, as `children`); no prop nobody passes; every picture through Media, every link or button through
  Button, Link or Interactive (also in a page), every heading through Title; a story is data. Every component in
  `src/materials` gets stories, a subject's pages and parts too, their requests answered by Mock Service Worker. Loading
  and movement are built once, in DashboardPage, Media, Avatar and Link, never per page.
- **Content blocks** (`content-blocks.md`): named after their form, not their one use; one folder plus one line in
  `contentBlocks.ts`; every value a visitor sees can be reached in the editor.
- **Dashboard pages** (`dashboard-pages.md`): loading and saving in `src/data/<subject>/`, one file per topic; a query
  after each loader (`xQuery()`, its key starting with its subject); every save through `useSave`, which loads again
  what it changed; types from the database; the page inside `DashboardPage`; `'use client'` only in a page component
  and the layout; no loading in a `useEffect`.
- **Styling** (`scss.md`): SCSS nested as deep as the markup; one main class per component, and a component placed in
  it only through its own root class nested under that (no class of its own) and the custom properties it reads; a
  modifier that changes at one width inside the element's `bp()`; `spacing()`, `type()` and the colour roles from the
  tokens, every other value in the component that needs it; no SCSS comments.
- **Database** (`database.md`): RLS on every table is the only real security; a pgTAP test for every policy and
  SQL function; one migration per change.
- **A change that must look the same** (the skill compare-before-after): compare before and after, and explain
  every difference.

## 3. Tests: few, aimed, and only what matters

- **Test what breaks silently and costs a lot:** RLS policies and SQL functions (pgTAP in `supabase/tests/`), and a
  calculation with real branches (money, capacity). Do not test that a label renders or a date formats.
- **Run only what the change touches:** `supabase test db` only when a migration changed. Everything together runs in
  CI (`.github/workflows/checks.yml`) on every pull request.
- A test lives next to the file it tests: `getStanding.test.ts` beside `getStanding.ts`.
- Vitest runs the JavaScript tests (`npm test`): a `*.test.ts` beside the file it tests, run in CI with the rest.

## 4. Done means

1. `npm run check` (tsc + eslint + knip + names) passes, and you read the whole output, never a `tail`.
2. The related tests pass; `supabase test db` if a migration changed.
3. The page is opened in the dev server and looked at, or the claim says "unverified".
4. A change that adds or moves files, components, routes, rules, workflows or database objects went through the skill
   review-changes, and each "must" and "should" finding is fixed or put to the owner.
5. Report what was run, with its output. Never claim it works without that.

## Commands

```bash
npm run dev               # dev server on :3000
npm run build             # static export into out/, then the service worker (out/sw.js)
npm run start             # the built site (out/) on :3000
npm run check             # tsc + eslint + knip + Dutch names: run before saying something is done
npm test                  # the Vitest tests (*.test.ts beside the file they test)
npm run unused            # knip alone: unused files, exports and packages
npm run names             # the Dutch-names check alone (scripts/checkNames.mjs)
npm run storybook         # the component library on :6006
npm run images            # make the widths of the photos in public/media, after adding or replacing one
npm run pictionary        # build Pictionary's anime catalog in public/apps/pictionary from AniList
npm run mail-banner       # make the picture with DAC's name under a mail's closing, then deploy mail-sync
npm run db:types          # the TypeScript types from the local database
supabase db start         # the local database only (after colima start)
supabase db reset         # rebuild the local database from supabase/migrations
supabase test db          # the pgTAP tests on the local database
```

@AGENTS.md
