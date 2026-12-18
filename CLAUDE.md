# CLAUDE.md

The goal of this codebase: someone who has never seen it, a junior included, finds any piece of code in one guess and understands
it without asking, also without an assistant.

This file holds what is true everywhere. The rules in `.claude/rules/` load by themselves when a matching file is read or edited.
What a tool can check is not written down: ESLint, knip and the names check say it when it matters. Explanations for people are
the guides in Storybook (`src/stories/`) and the README.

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
- The local database (`colima start`, then `supabase db start`) is for `supabase test db`, `npm run db:types` and, with
  `supabase start`, the route tests; other test data lives in the test project.
- Never stop a server the owner started (Storybook, the dev server): start your own on another port. Never `rm -rf .next`
  while a dev server runs.

## How to work

- Build what was asked for, nothing next to it: no options nobody asked for, no fallback for a case that cannot happen. What you
  notice on the way is noted for the owner.
- Build it the way the framework intends, at its root: no quick fix on a weak setup, no file, package or flag for what is there
  already. Nothing is described twice.
- **Measure before you advise.** A remark of the owner is a problem to look into, not a decision to carry out. Say which way is
  best and what it is based on, also when that is not what was said.
- Ask before you assume, one question at a time, each with your recommended choice; never what was answered before. When the owner
  is away, keep building and keep the questions for the end.
- A big change starts with one researched plan that the owner approves, and is then worked through to the end.
- Before writing, say which files you will create or change.
- ESLint stays as it is: change its rules only when asked. When `npm run check` fails, explain in plain words what the message
  means and how it was fixed.
- Report only what you checked. Building from a design board: compare with the board on screen, not by reading the code.
- A task for a subagent stays yours: give it the rules it needs, word for word, and check what it did. Agents may read at the same
  time; edits to the same files and browser runs happen one after the other.
- **One task per conversation.** Everything read stays in it and is read again at every step, so a long one costs the most and
  forgets the most.
- When a feature goes, its files, tables and packages go in the same change. A component that nothing uses is the owner's call.

## Where things are

`src/modules/<subject>/` holds everything of one subject; `src/materials/` the shapes any screen can fill; `src/data`, `src/hooks` and
`src/lib` what every subject shares; `src/app` the addresses. Which file goes where: `placing-code.md`.

## Tests

Run what your change touches; everything together runs once, in GitHub, on every pull request.

| You change | You run |
| --- | --- |
| a text or a style | look at it once, at one width; at two when the layout changes |
| something of one subject | `npx tsc --noEmit`, and its story |
| a shape others use | the same, and two screens that use it |
| loading or saving | `npx tsc --noEmit`, its test, and one real save |
| a migration | only its own pgTAP file: `supabase test db supabase/tests/<name>.test.sql` |
| who may do what, or money | everything about it, for every role |

Write a test for what breaks silently and costs a lot: a policy or SQL function (pgTAP), a calculation with real branches (Vitest,
beside its file), a route nobody may lose (`e2e/`). Not for a label or a date.

## Done means

1. `npm run check` passes: once, just before the commit.
2. What the table above asks was run, and the screen was looked at, or the claim says "unverified".
3. A change across several subjects, to the rules, the workflows or the database went through the skill review-changes. A change
   within one subject does not need it.
4. The report says what was run and what came out.

## Commands

```bash
npm run dev               # dev server on :3000
npm run build             # static export into out/, then the service worker (out/sw.js)
npm run start             # the built site (out/) on :3000
npm run check             # tsc + eslint + knip + Dutch names: run before saying something is done
npm test                  # the Vitest tests (*.test.ts beside the file they test)
npm run test:stories      # every story once in Chrome, in about half a minute
npm run test:routes       # five routes through the real app, on the local Supabase (supabase start first)
npm run unused            # knip alone: unused files, exports and packages
npm run names             # the names alone: no Dutch word, no name twice (scripts/checkNames.mjs)
npm run storybook         # the component library on :6006
npm run images            # make the widths of the photos in public/media, after adding or replacing one
npm run pictionary        # build Pictionary's anime catalog in public/apps/pictionary from AniList
npm run mail-banner       # make the picture with DAC's name under a mail's closing, then deploy mail-sync
npm run db:types          # the TypeScript types from the local database
npm run db:files          # supabase/database/: the database as it is now, to read; GitHub does this in a pull request
supabase db start         # the local database only (after colima start)
supabase db reset         # rebuild the local database from supabase/migrations
supabase test db          # the pgTAP tests on the local database
```

@AGENTS.md
