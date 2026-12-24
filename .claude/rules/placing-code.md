---
paths:
  - src/**
---

# Placing code

One question decides: **does it know anything of members, money, events or another subject?**

| Answer | Where it lives |
| --- | --- |
| Yes | its module, `src/modules/<subject>/` |
| No, and you see it | a shape in `src/materials/` |
| No, and you do not see it | `src/data/`, `src/hooks/` or `src/lib/` |

Who uses a file never matters, so a file never moves because a second screen uses it.

## In a module

| Folder | What is in it |
| --- | --- |
| `pages/<Name>Page/` | a screen; its route in `src/app` is one line that re-exports it. A screen of the site whose route loads its data (`SignIn`, `Article`) is a component |
| `components/<Name>/` | a part, dialog or card, also when other subjects use it (`MemberCard`) |
| `data/<topic>.ts` | the loader, query and saves of one topic: the only code that talks to Supabase or the network |
| `lib/<verbThing>.ts` | a plain function, a constant, a type |
| `hooks/use<Thing>.ts` | a hook without markup and without loading |
| `<subject>StoryData.ts` | example rows that stories in more than one file show; for shapes, `src/materials/materialsStoryData.ts` |

A folder exists only when something is in it. A part that only one component uses stands beside it in the same folder,
without a story of its own (`BlockFields/BlockLinkField.tsx`). A file is one thing you read in one go: cut when a part
has state of its own or a second user, never to get under a number. One exported component per file; parts only it uses
may stay in the file.

A screen does not stand in its route folder in `src/app`: that puts Dutch folder names in import paths, and every screen
would be called `page.tsx`, so none is found by its name.

## Shared

- `src/materials/`: `basics`, `components`, `forms`, `structures`, `dashboard` (shapes for any screen of the dashboard) and
  `contentBlocks` (`content-blocks.md`).
- `src/data/`: the client, `useSave`, the cache, who is signed in. `src/lib/urls/`: every address, so subjects link to each
  other without using each other's code. Who is signed in, the internal roles and the menu (`viewer`, `internalRoles`,
  `dashboardModules`) are shared too, because every screen needs them. `src/lib/`: how a date, an amount, a list or a count reads (`formatDates`,
  `formatEuros` …), written once and never built with `Intl` anywhere else.
- `src/app/`: addresses, layouts and their providers. `src/stories/`: the guides.

## The subjects

`access` (Beheer), `apps`, `cons`, `content` (Inhoud and the site's pages, posts and media), `events`, `me` (Jij, signing in),
`members`, `messages` (Berichten), `money` (Geld), `notifications`, `pictionary`, `start`, `surveys`; and `dashboard` for what brings
them together: the search, the counts in the menu, what a page loads ahead. The subject is also the first word of every query
key. A new subject is one new folder, its menu entry in `src/lib/dashboardModules.ts`, and a word in this list.

## Who may use whom

`data`, `hooks`, `lib` → `materials` → `modules` → `app`: each uses only what stands before it. ESLint holds this, and says
what to do instead. A type may come from anywhere. Two exceptions: a content block loads through modules, and
`modules/content` reads the list of blocks, for the page editor and the site.

A module may use another one. When both then use each other, or the reason is only that two things look alike, ask first.
Copying from another module is never the way: what looks the same goes to `materials`, what calculates the same stays with the
subject it is about.

## Before you make something

1. Does it exist? Look in `src/materials` and the modules (the skill component-docs), and in the topic file for loading.
2. Does a component nearly do it, and does a second place need the same? Add it there (`components.md`).
3. Moving and changing are separate commits.

## Names of files

- After the one thing it exports or does: `getStanding.ts`, `useSave.ts`; a data file after its topic: `notes.ts`.
- Unique in all of `src`, because a file is found by its name (`npm run names`). A component carries its subject word:
  `MemberLinkDialog`, not `LinkDialog`. A page ends in `Page`, in English, never after its Dutch address.
- Never `utils`, `helpers`, `common`, `misc`, `manager` or `service`, and no `index.ts` that re-exports.
- No file for a call that works the same wherever it stands (`toSorted`, a plural one screen says).
