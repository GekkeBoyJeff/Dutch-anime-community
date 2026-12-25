---
paths:
  - src/**
  - supabase/**
  - scripts/**
  - e2e/**
  - .storybook/**
  - .github/**
  - "/*.mjs"
---

# Readable code

The test for every file: someone who has never seen the project understands it without asking.

## Language

Everything in the code is English; only what a visitor or editor reads is Dutch. A route folder keeps its Dutch name because it
is the address, but nothing takes its name from it: the page in `meenemen/` is `PackingPage` with the class `.packing`. `npm run names`
gives the English word for a Dutch one. Never rename a table, a column, an enum value or a block's props without the owner:
stored data uses them.

## Names

- A function is a verb and a thing: `getStanding`, `findRosterGaps`, never `standingOf`.
- A type carries its domain word: `EventDraft`, never `Draft`, `Loaded`, `View` or `Filter`.
- A boolean starts with `is`, `has` or `can`; what an `onX` gets is `handleX`.
- A name says what a thing is, not where it shows or why: `is-hidden`, not `is-elsewhere`.
- The same thing has the same prop name everywhere: `items` (a list), `actions`, `filters`, `tabs`, `facts`, `action`, `media`, `url`,
  `heading`, `value` (the text of a small element), `text` (running text), `icon`. A type is imported, never copied.

## Comments

- Write a comment only for a why the code cannot show: security, accessibility, a browser quirk, the cache, an agreement
  with the database. A file gets at most one sentence at its top, and only when its name does not say it. A component
  in `src/materials` or a module has a `/** */` block directly above it instead (`components.md`), and a migration a
  header of its own (`database.md`).
- An export of a data file gets one to three sentences.
- What a function takes is explained once. A shape's props in its schema's `description`, never in its component, and
  the props of a part whose type stands in a data file (`MemberCardProps` in `team.ts`) only there; any other function
  that takes an object explains each name in a `//` line above that name where it destructures it, and one with plain
  parameters in the comment above it, in a sentence or as `name: what it is` lines (`name.part:` for a part of one
  that is an object). What a function returns is said in a sentence, with `returns.name: what it is` lines under it
  only for the parts of an object that a sentence cannot hold. A constant that is a list of objects explains the
  fields of its items the same way, as `field: what it is` lines above it. Of a part that is not a shape the check sees
  only the names, given and taken, so these lines are all that says what each one holds.
- Nothing that repeats the code or tells what changed, and none in the JSX or in SCSS.
- Never point at what a reader cannot see (a plan, a board, a ticket, a date), and never name a real person: the repository is
  public.
- This is for what you write: a header or a prop's line that is already there is not shortened or removed for it.

## Shape

- The obvious version: a loop with a named total beats a clever `reduce`. Return early. No chain of more than two array methods.
- Write what means the same once. What only looks alike stays apart; a shared version that asks who is calling is the sign.
- In the TypeScript files (CLAUDE.md, "Where things are"), in what you write by hand: plain `type`s; no `Pick`, `Omit`
  or conditional types unless nothing simpler exists. No Zod, unless data comes from outside.
- Arrow functions, tabs, single quotes. An element with more than two props gets one per line; in new code an object that fits
  on one line may stay on one line.
- No JSX in a variable: it stays in the tree.
