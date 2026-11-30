---
name: writing-readable-code
description: Makes code in this project readable for a junior who has never seen it — names that say what a thing does, comments that explain why instead of what, no references a reader cannot see, and plain code shapes. Use when writing or reviewing any TypeScript, TSX or SCSS here, renaming, adding or rewriting comments, simplifying a function, or when the user says leesbaar, junior, naamgeving, comments, "waarom", onduidelijk, onleesbaar, simplify.
---

# Writing readable code

The owner's test: someone who has never seen the project, a junior included, understands a file without asking. He found
names that did not say what a function does, few comments explaining *why*, and comments full of design-board numbers and
metaphors. CLAUDE.md holds the rules. This skill holds how to apply them, with examples.

## Names

- **Functions are verb + thing**: `getStanding`, `findRosterGaps`, `getFileName`. Not `standingOf` or `gapsOf`: an
  `xOf` name hides what happens.
- **Types carry their domain word**: `EventDraft`, `MemberTab`, `LoadedEventCosts`. Not `Draft`, `Part`, `Loaded`,
  `View`, `Filter` or `Cell`: there were five different `Draft` types.
- **Booleans** start with `is`/`has`/`can` (`isEmpty`, `isPlaying`). Handlers passed to an `onX` are `handleX`.
- **Links are `url`** everywhere, like Link, Button and Interactive.
- **The same thing has the same prop name in every component**, so a reader never wonders whether `rules`, `cons` and
  `items` work differently. The owner's question was: "what is the use of calling it rules when you can call it items?"

  | What | Prop name | Not |
  | --- | --- | --- |
  | the list a component shows | `items` (type keeps the domain word: `items?: HouseRule[]`) | `rules`, `cons`, `members`, `options`, `rows`, `posts` |
  | a second list beside it | `actions` (buttons/links), `filters`, `tabs`, `facts` | a new word per component |
  | one button or link object | `action` | `cta`, `button`, `link` |
  | an image or video | `media` (`MediaProps`) | `photo`, `picture`, `image` |
  | a link address | `url` | `href`, `link` |
  | the head of a section | `heading` (`SectionHeadProps`) | separate `label`/`title`/`intro` next to a heading |
  | the text of a small element (button, tag, title) | `value` | `text`, `label` |
  | the running text of an item | `text` | `description`, `body`, `content` |
  | an icon | `icon` (`IconName`), plus `iconPosition` (`'start'`/`'end'`) as on Button | a boolean that picks one fixed icon: `hasArrow`, `arrow`, `showChevron` |

  The owner on `hasArrow`: "een link heeft een icon dat toevallig een arrow is". The data says which icon
  (`icon="arrow-right"`); the component does not hide a fixed one behind a yes/no.

  Renaming a prop a content block stores also renames it in the stored pages (see building-content-blocks).
- **A name says what the thing is**, not where it is shown: `visibleEvents`, not `shownEvents`.
- **Never rename** a content block's props, a table, a column or an SQL function the app calls, without the owner. Stored
  data uses those names. The one standing exception is a rename to the shared names in the table above: the owner asked
  for those everywhere.

## Comments

Comments matter most where something is **not obvious**. There, a short *what* and *why* makes it clear. Where the code
already says it, leave the comment out.

- **A helper, loader or hook** (everything in `src/lib`, `src/hooks`, and the `load…`/`save…` files) **starts with a
  header**: what it is, why it exists, and how you use it, so nobody has to read the body to call it.

  ```ts
  // What: counts the yellow and red warns that still count for a member, and whether they are banned.
  // Why: Leden, Jij and Start all show a member's standing, and must count the way give_warn() does in the database.
  // Use: const standing = getStanding(member.warns, member.isBanned);
  ```

- **Every other file starts with 1–3 sentences**: what it is and why it exists, readable by someone who never saw the
  project. For a component, that is its meaning sentence. It sits at the very top, not after the types.
- **Inside the code**, comment only the *why* of what is not obvious: a security choice, an accessibility rule, a browser
  quirk, a framework rule. Explain a framework concept the first time a file relies on it.
- **One comment line per prop**: what it does, and its default.
- **Never point at things the reader cannot see**: no `DS6-52`, `V29`, "decision of 22 November", "the board", "plan
  R4". Write the rule itself.
- **No metaphors** ("the cream table", "the white sheet"). Say what is on the screen.
- **No comments that narrate a change** ("now uses X", "moved from Y") or repeat the code.
- **Dutch screen names in quotes**: "Inhoud › Posts", "Na afloop". Code and comments are English.
- **SCSS has no comments.**

| Before | After |
| --- | --- |
| "The frame of every public page: the menu bar on the cream table, the white sheet that holds the page's tiles, and the footer as a white card on the table under the sheet." | "The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it." |
| "Kosten is the whole event team's, also without Geld (decision of 22 November, before V29)." | "Everyone on the event team sees the "Kosten" tab, also without access to "Geld". Changing a cost stays with "Geld"." |
| "… so the site loads them in the browser (decision V2) …" | "The site is built ahead of time, so "who goes" and "places left" would be stale. The browser loads them and lays them over the built events." |
| "The notifications, under the bell (DS6-90 1.7) and on the phone's notifications page (1.9)." | "The signed-in member's notifications, under the bell and on the phone's "Meldingen" page." |

## Code shape

- **Write the obvious version.** A `for` loop with a named total beats a `reduce`.
- **No nested ternaries**, and no two ternaries in one line: give each part a name.
- **No chain of more than two array methods**: name the in-between (`const people = …; const sortedPeople = …`).
- **Return early** instead of nesting `if`s. A function of more than ~40 lines gets split or simplified.
  - Split inside the same file first, for example into `Sidebar` / `Rail` / `PhoneBar`.
  - A new file only when loading or saving is mixed with rendering (`loadEventDraft.ts`, `saveEventDraft.ts`).
- **Plain types**: `type`, never `interface`. No `Pick`/`Omit` unless nothing simpler exists.
- **Multiline formatting**:
  - an object literal with more than one key gets one key per line, in props and in data;
  - a JSX element with more than two props gets one prop per line, with the closing `>` on its own line;
  - children are always on their own lines.
- **No intermediate JSX variables** (`const header = (<… />)`): JSX stays in the tree.
- **Arrow-function components, tabs, single quotes.** CLAUDE.md wins over generic advice that asks for `function`.

## Reviewing a file

Read it as the junior would, top to bottom:
1. Does the header say what this is and why? For a helper, loader or hook, does it also say how to use it?
2. Can you tell from each name what it does without reading the body?
3. Is every non-obvious line explained by *why*?
4. Is there any code shape from the list above?

Fix those. Do not change behaviour in the same step: renames and comments are one change, logic another.
