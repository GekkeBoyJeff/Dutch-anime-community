---
paths:
  - src/materials/contentBlocks/**
  - src/**/*.editor.ts
  - src/lib/content/**
  - src/data/content/**
  - src/data/events/**
  - src/data/members/team.ts
  - src/data/money/supporters.ts
  - src/materials/dashboard/content/**
  - src/materials/site/**
  - src/app/dashboard/inhoud/pagina/**
  - src/app/[(]site[)]/**
---

# Content blocks

A content block is a whole page section. Editors add it to a page, fill its fields, and the web developer approves the
page. A page is stored in Supabase as a list of `{ id, block, props, hidden }`. A block stays simple: a component with
props, a story, the fields editors may change, and a loader only when it shows data from the database.

## One folder, one line

```
src/materials/contentBlocks/<Name>/
  <Name>.tsx          the block: props in, render (Columns/Column for layout)
  <Name>.scss
  <Name>.stories.tsx  Default args = the editor's startProps (one source for "a new block starts like this")
  <Name>.editor.ts    Dutch label, group, startProps, and the fields editors may change
```

A block that shows data from Supabase has a loader, in the topic file of its subject in `src/data`
(`src/data/events/eventBlocks.ts`, `src/data/content/postBlocks.ts`), and `contentBlocks.ts` imports it as the
block's `load`. A block that has not moved yet keeps its `load<Thing>.ts` in its folder (`placing-code.md`, "While the
code is being moved").

Plus one entry in `src/materials/contentBlocks/contentBlocks.ts`, in alphabetical order, and its stylesheet in
`src/design-system/globalStyles.ts`. The site, the preview and the editor all read that one list. There is no generator,
no generated file and no migration for a new block. The database checks only what holds for every block: who may edit,
approval by the web developer, the shape of a block, safe links, and no raw HTML.

## Rules for a block

0. **A block is named after its form, not after the one place it is used.** Describe what you see in frames:
   `[media | heading + text]` is `MediaText`, not `WhoAmeliaIs`, so the block can serve other pages too.
   - Two blocks with the same form are one block. What decides is the purpose of the block:
     - a small difference (the width of a swipe, an outline or a shadow, the shape of a photo) gets one look on every
       page;
     - the same content arranged differently is a layout prop: `isReversed` (MediaText), `isTextOnTop`
       (PhotoCardGrid), `columns` (CardGrid);
     - a block with a really different purpose stays a block of its own, named after its form.
   - Its label in "Blok toevoegen" is the Dutch name of its form ("Tekst met beeld", "Vragen", "Kaarten"), and its group
     is the group of that form (`BLOCK_GROUPS` in `src/lib/content/blockEditor.ts`).
   - Content that ties a block to one use (fixed text, Amelia, a fixed link) becomes editor data.
   - Only a data source is a reason for a block of its own: a loader that reads events, posts or the team. It is named
     after its form and what it lists (`EventTimeline`, `PostGrid`).
1. **One block, one job.** A `variant` that turns a block into something else is a block of its own. A page header
   that also held a contact form and the house rules, behind a variant the editor could not even set, is three blocks.
2. **No switch nobody sets.** Before adding a `has*` or `is*` prop, name the page that needs the other value. A switch
   no page sets, or one that is always on, is not a switch.
3. **Fixed Dutch text lives in the code.** The empty line, button words and the "1 person" sentence are not props.
4. **Data comes from the loader, not from the block.** A block never calls Supabase. Its loader, in `src/data`, reads
   at build time with the anon client and in the preview with the signed-in client, and returns a function that fills
   the stored props. Numbers that change all the time (who goes, places left) are laid over the built block by a small
   connected wrapper in `src/materials/site`, like `ConnectedEvent`. `src/data/content` and `src/data/events` may import
   the block list (`contentBlocks.ts`, `*.editor.ts`) at run time, and so may `src/lib/content`: it is the one list
   every block is read from.
5. **Layout with Columns/Column**, also for full width. Type with Title for headings and `body` classes for text. SCSS
   with the tokens and without comments (`scss.md`).
6. **Every block has `colorset`**: the editor's "Vlak" picker, one rule for all blocks. Stored objects are passed by
   name, never spread onto a DOM element (`components.md`, "Smells").
7. **Every value a visitor sees can be reached in the editor**: changed, emptied, and in a list added, removed and
   moved. A value that is stored but has no field can never be changed again. Only these stay out:
   - technique: a list item's key, the shape of a frame (`ratio`, `mode`), `className`;
   - the look of a button and its icon, which the design system decides;
   - what a loader fills in from the database. It always writes over the stored props, so never store a copy.
8. **The heading level comes from the block's place, never from the editor.** Every block with a title takes
   `level?: 1 | 2` and passes it to its SectionHead or Title (`` element={`h${level}`} ``). `PageBlocks` gives the first
   block on the page `1` and every other block `2`, so the page has one `<h1>` however it is arranged. Never store
   `level`.
9. **An anchor is an editor field.** A block whose Section takes an `id` adds `ANCHOR_SECTION`
    (`src/materials/basics/Section/Section.editor.ts`): the field "Anker", with lower-case letters, digits and hyphens.
    A part that the block's own contents link to has `kind: 'anchor'` with `isRequired`; a new part gets a unique one
    by itself.
10. **A list is locked (`isFixed`) only when its items stand for something outside the page**: the fields the contact
    form sends, the Ko-fi amounts, the team, the kinds of post a filter keeps. A list that only has room for a few gets
    `maxItems`, not a lock.
11. **Removing a photo leaves no empty frame.** Media draws nothing without a `src`. A block that sets a column or a
    frame aside for its picture checks `media?.src`, not `media`, because the editor keeps the description when the
    photo is taken out.

## The editor file

The kinds of field (`text`, `textarea`, `number`, `link`, `address`, `anchor`, `event`, `image`, `focus`, `choice`,
`icon`, `lines`, `list` …), their options and what they store are documented in `src/lib/content/blockEditor.ts`, in its
types and their comments: read it when you write or change an editor file. Shared parts: `HEADING_FIELDS`
(`SectionHead.editor.ts`) for a section head, `ANCHOR_SECTION` (`Section.editor.ts`) for the anchor.

## Adding a block

1. **Meaning and form:** write the meaning sentence and describe the block in frames. If `contentBlocks.ts` already has a
   block of that form, extend it with data or a layout prop instead.
2. **The folder:** component (Columns/Column, `level`, `colorset`), stylesheet, editor file (label, group, `startProps`,
   a field for every value a visitor sees), story (`Default` = `startProps`), and a loader in `src/data` only for data.
3. **Register it:** one entry in `contentBlocks.ts` (alphabetical, with `load` for a loader) and its stylesheet in
   `globalStyles.ts`, in the content-block tier.
4. **Check:** `npm run check`, then look at it in Storybook, in the page editor ("Blok toevoegen", its fields, the
   preview) and on a page in the dev server against the test project; say "unverified" for what you could not see.

## Changing or removing a prop, or renaming a block

It costs, in one change: the component, the editor file, the story, and a data migration that rewrites the stored
pages, history included (the skill write-migration). Check first whether live already has pages of its own: while
it has none, only test's pages are rewritten and a rename is cheap; once it has, ask the owner before renaming anything
on a block live uses.
