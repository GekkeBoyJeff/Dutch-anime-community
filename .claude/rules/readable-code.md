---
paths:
  - src/**
  - supabase/**
  - scripts/**
  - .storybook/**
  - .github/**
  - .claude/hooks/**
  - .claude/skills/**/scripts/**
  - "/*.mjs"
---

# Readable code

The test for every file: someone who has never seen the project understands it without asking.

## Language

Everything in the code is English: names, types, files, CSS classes and custom properties, the keys and values the code
compares, comments and commits. Only what a visitor or an editor reads is Dutch: text on the screen, labels, messages,
notifications, and the addresses an editor gives a page. A route folder keeps its name, because the folder is the
address in the browser (`src/app/dashboard/leden/`), and so does a search parameter in an address, its name and its
values (`?deel=kosten`, `?terug=`); everything inside the folder is English, and nothing takes its name from the
folder: the page in `leden/` is `MembersPage`, its stylesheet `MembersPage.scss`, its main class `.members`. What the
database stores keeps its name too: tables, columns, enum values (`'concept'`) and a block's props; renaming one is the
owner's call ("Never rename", below). For each Dutch word in a folder or the domain, the table gives the English word;
`npm run check` and a hook after every edit hold the stylesheets and file names in `src/` to it
(`scripts/checkNames.mjs`).
Ambiguous words stay out of the table but follow it too: "concept" is `draft`, "lid" is `member`, "rooster" is `roster`.

<!-- glossary -->
| Dutch | English |
| --- | --- |
| aanmeldingen | signups |
| algemeen | general |
| antwoorden | answers |
| beheer | manage |
| berichten | messages |
| bibliotheek | library |
| bijlage | attachment |
| blokken | blocks |
| concepten | drafts |
| conventie | convention |
| declaratie | claim |
| declaraties | claims |
| enquete | survey |
| enquetes | surveys |
| evenement | event |
| evenementen | events |
| gegevens | details |
| geld | money |
| handboek | handbook |
| inhoud | content |
| inkomsten | incomes |
| interne | internal |
| jaaroverzicht | year-overview |
| jij | me |
| kopie | copy |
| kosten | costs |
| koppelingen | links |
| leden | members |
| logboek | log |
| meenemen | packing |
| meldingen | notifications |
| mijn | my |
| nieuw | new |
| nieuws | news |
| notities | notes |
| opnieuw | again |
| overzicht | overview |
| pagina | page |
| plannen | plan |
| programma | programme |
| resultaten | results |
| rol | role |
| rollen | roles |
| scannen | badge-scan |
| scherm | screen |
| terug | back |
| verwijderd | deleted |
| voorbeeld | preview |
| vraag | question |
| vragen | questions |
<!-- /glossary -->

## Names

- **A file is named after the one thing it exports or does** (`LoginButton.tsx`, `getStanding.ts`); the banned names are
  in `placing-code.md`. A file in `src/data/<subject>/` is named after its topic (`notes.ts`), as
  `dashboard-pages.md` says. A component carries its subject word in its name, because another subject may import it:
  `MemberLinkDialog`, `RejectClaimDialog`, never `LinkDialog` or `RejectDialog`.
- **Functions are verb + thing:** `getStanding`, `findRosterGaps`, `loadShifts`. Never an `xOf` name for a function that
  does something (`standingOf`, `gapsOf`): it hides what happens.
- **Types carry their domain word:** `EventDraft`, `MemberTab`, `LoadedEventCosts`, never `Draft`, `Part`, `Loaded`,
  `View`, `Filter` or `Cell` on their own: five different `Draft` types are five guesses.
- **Booleans** start with `is`, `has` or `can`. Handlers passed to an `onX` are `handleX`. A link is `url`, never `href`.
- **A name says what the thing is, not where it is shown:** `visibleEvents`, not `shownEvents`.
- **A class says what it does to its element**, in the markup and in the stylesheet, so it reads without the rest of
  the component. Modifiers are `is-*` or `has-*`, a prop value bare (`is-m`, not `is-size-m`). A state goes by that
  state when its CSS shows it (`is-open`, `is-new`, `is-chosen` on a chip that looks picked); a class that only hides
  or reorders goes by that (`is-hidden` for `display: none`, `is-last` for `order`), its width in the element's `bp()`.
  Never the reason behind it: actions a phone shows elsewhere are `is-hidden`, not `is-elsewhere`, and the roster days
  a phone leaves out are `is-hidden`, not the one it shows `is-chosen`. A width in a name only as `scss.md`, "Sizes
  and screen widths" allows.
- **Never rename** a content block's props, a table, a column, an enum value or an SQL function the app calls without
  the owner: stored data uses those names. A rename to the shared names below is the standing exception.

## The same thing, the same prop name

A different name per component makes a reader think the components work differently ("why call it `rules` when it can
be `items`, like everywhere else?").

| What | Prop name | Not |
| --- | --- | --- |
| the list a component shows | `items`; its type keeps the domain word: `items?: HouseRule[]` | `rules`, `cons`, `members`, `options`, `rows`, `posts` |
| a second list beside it | one of `actions` (buttons or links), `filters`, `tabs`, `facts` | a new word per component |
| one button or link object | `action` | `cta`, `button`, `link` |
| an image or video | `media` (`MediaProps`) | `photo`, `picture`, `image` |
| a link address | `url` | `href`, `link` |
| the head of a section | `heading` (`SectionHeadProps`) | separate `label`, `title` and `intro` next to a heading |
| the text of a small element (button, tag, title) | `value` | `text`, `label` |
| the running text of an item | `text` | `description`, `body`, `content` |
| an icon | `icon` (`IconName`), with `iconPosition` (`'start'` / `'end'`) where it can go either side | a boolean that switches on one fixed icon: `hasArrow`, `arrow`, `showChevron` |
| a member's face | `AvatarProps` | a copy such as `NavFace` or `AvatarStackPerson` |

An arrow is just an icon: the data says which (`icon="arrow-right"`). The same holds for types: the same thing has one
type, the one of the component that shows it; import it instead of copying a basic's props. Renaming a prop a content
block stores also renames it in the stored pages (`content-blocks.md`).

## Comments

Comments matter most where something is not obvious; there, a short what and why makes it clear. Where the code
already says it, leave the comment out.
- **A helper, hook or script** (`src/lib`, `src/hooks`, a script, a file in `src/data` with one export) starts with a
  header that says what it is, why it exists and how you use it:
  ```ts
  // What: counts the yellow and red warns that still count for a member, and whether they are banned.
  // Why: Leden, Jij and Start all show a member's standing, and must count the way give_warn() does in the database.
  // Use: const standing = getStanding(member.warns, member.isBanned);
  ```
- **A topic file in `src/data`** (`dashboard-pages.md`) starts with one header: which topic it holds and why it
  exists (who may read or change it). Each export then gets one to three sentences: where on screen it is used, what
  the database does beyond the call, and what it returns. No `Use:` line per save: every save is used the same way.
- **Every other file starts with one to three sentences**: what it is and why it exists, at the very top. For a
  component, that is its meaning sentence.
- **One comment line per prop** of a component in `src/materials`: what it does, and its default (`components.md`).
- **Inside the code**, comment only the why of what is not obvious: a security choice, an accessibility rule, a browser
  quirk, a framework rule. Explain a framework concept the first time a file relies on it. A dashboard file does not
  explain `'use client'`: `dashboard-pages.md` says once what it is and where it stands.
- **No comment where there is no logic.** A prop value, a layout choice, a class or a piece of markup reads for itself:
  `mode="fit"` needs no line saying that a wide logo then fits. The JSX a component returns holds no `{/* … */}`
  comment; the rare why the code cannot show (an accessibility rule, a security choice, a browser quirk) is one `//`
  line above the attribute it is about, and a why about logic sits above that logic, outside the JSX.
- **Never point at things the reader cannot see:** no design-board codes, decision codes, dates of decisions, "the
  board", a plan or a ticket. Write the rule itself.
- **No names of real people** in code, comments, docs, rules or skills: the repository is public. Say the role ("the
  owner", "a member", "the treasurer"). Two places name the owner: the copyright line in `LICENSE`, and the line
  "Website gemaakt door …" at the bottom of the site's footer (`Footer`), which links to the maker's site.
  A picture or an example (a README screenshot, a story) shows no real person either: no name, face, e-mail address,
  IBAN or Discord name. Take it from the test project, and blur or crop what remains.
- **No metaphors** ("the cream table"): say what is on the screen. **No comments that narrate a change** ("now uses
  X", "moved from Y") or repeat the code.
- **Dutch screen names in quotes:** "Inhoud › Posts", "Na afloop". **SCSS has no comments.**

| Before | After |
| --- | --- |
| "The frame of every public page: the menu bar on the cream table, the white sheet that holds the page's tiles …" | "The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it." |
| "Kosten is the whole event team's, also without Geld (decision of 22 November, before V29)." | "Everyone on the event team sees the "Kosten" tab, also without access to "Geld". Changing a cost stays with "Geld"." |
| "The notifications, under the bell (DS6-90 1.7) and on the notifications page (1.9)." | "The signed-in member's notifications, under the bell and on the "Meldingen" page." |

## Code shape

- **Write the obvious version.** A `for` loop with a named total beats a `reduce` with `Math.min` inside.
- **Write a thing once (DRY).** What means the same in two places, so that changing one means changing the other,
  lives in one place: a named constant, a function, one rule. What only looks alike stays apart, and so does anything
  whose shared version is harder to read than the copies; a shared version that needs an `if` on who is calling is the
  usual sign. Where a shared style goes: `scss.md`.
- **No nested ternaries**, and no two ternaries in one line: give each part a name.
- **No chain of more than two array methods**: name the in-between (`const people = …; const sortedPeople = …`).
- **Return early** instead of nesting `if`s. A function of more than about 40 lines gets split or simplified: first
  inside the same file (`Sidebar`, `TopBar`, `TabBar`), a new file only when loading or saving is mixed with
  rendering.
- **Plain types:** `type`, never `interface`; no `Pick`, `Omit` or conditional types unless nothing simpler exists.
- **No Zod** unless data comes from outside and must be checked (a form, an API answer).

## Formatting

- Arrow-function components (`const X = (…) => {}` and `export default X`), tabs, single quotes.
- An object literal with more than one key gets one key per line, in props and in data.
- A JSX element with more than two props gets one prop per line, with the closing `>` on its own line; children are
  always on their own lines.
- No intermediate JSX variables (`const titleNode = (<… />)`): JSX stays in the tree, and repeating a few lines is fine.

## Reviewing a file

Read it top to bottom as someone new would: does the header say what it is and why (and for a helper, how to use it)?
Can you tell from each name what it does? Is every line that is not obvious explained by why? Is any code shape from
the list above in it? Fix those, and never change behaviour in the same step: renames and comments are one change,
logic another.
