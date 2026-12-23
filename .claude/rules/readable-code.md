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
is the address, but nothing takes its name from it: the page in `leden/` is `MembersPage` with the class `.members`. `npm run names`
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

- A file starts with what it is and why it exists, in a few lines; a new one in **at most five**, and shorten an older one when you
  work in it. A helper, hook or script has `What:`, `Why:` and `Use:`. What does not fit belongs in a guide in Storybook.
- A prop gets one line: what it does, and its default. An export of a data file gets one to three sentences.
- Elsewhere only the why of what is not obvious: security, accessibility, a browser quirk. Nothing that repeats the code or tells
  what changed, and none in the JSX or in SCSS.
- Never point at what a reader cannot see (a plan, a board, a ticket, a date), and never name a real person: the repository is
  public.

## Shape

- The obvious version: a loop with a named total beats a clever `reduce`. Return early. No chain of more than two array methods.
- Write what means the same once. What only looks alike stays apart; a shared version that asks who is calling is the sign.
- Plain `type`s; no `Pick`, `Omit` or conditional types unless nothing simpler exists. No Zod, unless data comes from outside.
- Arrow functions, tabs, single quotes; an object with more than one key and an element with more than two props get one per line.
- No JSX in a variable: it stays in the tree.
