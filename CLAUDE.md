# CLAUDE.md

The goal of this codebase: someone who has never seen it, a junior included, finds any piece of code in one guess and understands
it without asking, also without an assistant.

This file holds what is true everywhere. The rules in `.claude/rules/` load by themselves when a matching file is read or edited.
What a tool can check is not written down: ESLint, knip, the names check and the shapes check say it when it matters. Explanations for people are
the README and the rule of their topic; Storybook shows what exists, with three reference pages.

## Git

- Never run `git add`, `git commit`, `git push`, `git stash` or anything else that touches the index, unless the owner
  asks in that message. One approval is not a standing mandate; the next point is the only exception.
- Committing, pushing and merging go through `/commit-and-merge`: a feature branch, a pull request into `develop` or the
  base the owner named, green checks, a merge. One pull request per task, not per file or per step. The owner starts it,
  or the assistant when the owner said so in that conversation for that piece of work. Never commit on `develop` or
  `main`, and never merge into `main` unless the owner asks for it.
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
- **Count before you add.** Before a new file, ask: does it exist already, can something be removed instead, and can it
  stand in the file that uses it? The budget, in places (a new file, or a line in a list kept by hand):

  | You add | Places |
  | --- | --- |
  | a text, a style, a prop | 0 |
  | a function of a few lines that two screens use | 0: in the file of its topic in `lib/`; 1 when its topic has none |
  | a small part of one screen | 1: `<Part>.jsx` beside the screen, styled in the screen's stylesheet |
  | a shape in `src/materials` | 5: `.jsx`, `.schema.js`, `.scss`, story, its line in the list of stylesheets |

  A block, a page, a table and a subject: the recipe at the end of `content-blocks.md`, `dashboard-pages.md`,
  `database.md` and `placing-code.md`. When it costs more, the structure is wrong: say so instead of making the files. A
  change that adds more lines than it removes says why in its report.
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
- When a feature goes, its files, tables and packages go in the same change. A component nothing uses is the owner's
  call: name it in the report, with its lines.

## Where things are

`src/modules/<subject>/` holds everything of one subject; `src/materials/` the shapes any screen can fill; `src/data`, `src/hooks` and
`src/lib` what every subject shares; `src/app` the addresses. Which file goes where: `placing-code.md`.

The code is JavaScript. The data files (`src/data`, `src/modules/<subject>/data`) are TypeScript, because they read and
write the database through its generated types, and so is `src/types`, which holds the types they read;
`npm run typecheck` (`tsconfig.data.json`) checks them. The Edge Functions (`supabase/functions`) are TypeScript too:
Supabase runs them in Deno.

## Tests

Run what your change touches; everything together runs once, in GitHub, on every pull request (the database tests when
it changes what they read).

| You change | You run |
| --- | --- |
| a text or a style | look at it once, at one width; at two when the layout changes |
| something of one subject | `npm run typecheck`, `npm run shapes` and `npm run lint`, and its story; a screen, or a part that loads, has none: `npm run test:routes -- addresses -g '<address of the screen> opens'` opens that screen on the local Supabase |
| a shape others use | the same, and two screens that use it |
| loading or saving | `npm run typecheck`, its test, and one real save |
| a migration | every pgTAP test, which takes a few seconds: `supabase test db` |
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
npm run dev            # dev server on :3000
npm run check          # shapes + shape types + tsc on the data files + eslint + knip + names
npm test               # the Vitest tests
npm run test:stories   # every story once in Chrome
npm run storybook      # the component library on :6006
supabase db start      # the local database only (after colima start)
supabase db reset      # rebuild the local database from supabase/migrations
supabase test db       # the pgTAP tests on the local database
```

The other scripts are in `package.json`, each with a line in the README.

@AGENTS.md
