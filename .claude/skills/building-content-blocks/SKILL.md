---
name: building-content-blocks
description: Builds and changes the content blocks that editors place on site pages through the page editor (Hero, MediaText, PageHeader, FaqList, CardGrid, EventTimeline …), and their editor fields and data loaders. Use when adding a new block, changing a block's props or editor fields, giving a block data from Supabase (events, posts, team), touching PageBlocks, the page editor (dashboard/inhoud/pagina), the preview (/voorbeeld), or when the user says contentblok, blok, paginabouwer, editor, "Blok toevoegen", velden.
paths:
  - src/materials/contentBlocks/**
  - src/app/dashboard/inhoud/pagina/**
  - src/app/(site)/**
---

# Building content blocks

A content block is a whole page section. Editors add it to a page, fill its fields, and the web developer approves the
page. A page is stored in Supabase as a list `{ id, block, props, hidden }`. The owner wants a block to be simple: a
component with props, a story, the fields the editors may change, and a loader only when it shows data.

## The model: one folder, one line

```
src/materials/contentBlocks/<Name>/
  <Name>.tsx          the block: props in, render (Columns/Column for layout)
  <Name>.scss
  <Name>.stories.tsx  Default args = the editor's startProps (one source for "a new block starts like this")
  <Name>.editor.ts    Dutch label, group, startProps, and the fields editors may change
  load<Thing>.ts      only for a block that shows data from Supabase
```

Plus one entry in `src/materials/contentBlocks/contentBlocks.ts`:

```ts
EventTimeline: {
	component: EventTimeline,
	editor: eventTimelineEditor,
	load: loadEventTimeline,
},
```

The site, the preview and the editor all read that one list.
- No generator, no generated file, no migration per block.
- The database checks only rules that hold for every block: who may edit, approval by the web developer, the block
  shape, safe links, and no raw HTML.

## Rules for a block

0. **A block is named after its form, not after the one place it is used.** Describe what you see in frames, e.g.
   `[media | heading + text]` is `MediaText`, not `WhoAmeliaIs`. Then the block can be used for other things too. The
   owner: "je kan een contentblock voor meer gebruiken dan alleen "whoAmeliaIs", je moet het blok omschrijven voor wat
   het is zodat het voor meerdere dingen kan worden gebruikt".
   - Two blocks with the same form are one block. Their difference is data, or at most a layout variant. The owner:
     "Het ligt aan het doel van het blok". So:
     - a minimal difference (swipe width, outline or shadow, the photo's shape) gets one look for every page;
     - the same content arranged differently is a layout prop: `isReversed` (MediaText), `isTextOnTop` (PhotoCardGrid),
       `columns` (CardGrid);
     - a block with a fundamentally different purpose stays its own block, named after its form.
   - Its label in "Blok toevoegen" is the Dutch name of its form ("Tekst met beeld", "Vragen", "Kaarten"), and its group
     is the group of that form: Koppen, Tekst, Kaarten, Lijsten, Beeld, Agenda en nieuws or Formulieren
     (`BLOCK_GROUPS` in `src/lib/blockEditor.ts`).
   - Content that ties a block to one use (fixed text, Amelia, a fixed link) becomes editor data.
   - Only a data source is a reason for its own block: a loader that reads events, posts or the team. Name such a block
     after its form and what it lists (`EventTimeline`, `PostGrid`).
1. **One block, one job.** If a block grows a `variant` that turns it into something else, that something else is its
   own block. PageHeader held a contact form and the house rules behind a variant the editor could not even set: that
   is three blocks.
2. **No switch nobody sets.**
   - Before adding a `has*`/`is*` prop, ask which page needs the other value. EventTimeline had eleven switches that no
     page ever set.
   - A switch that is always on is not a switch.
3. **Fixed Dutch text lives in the code.** The empty line, button words and the "1 person" sentence are not props.
   `emptyText` existed on eight blocks and was set on none.
4. **Data comes from the loader, not from the block.**
   - A block never calls Supabase. Its loader (in its folder) reads at build time with the anon client, and in the
     preview with the signed-in client.
   - It returns a function that fills the stored props.
   - Live numbers that change all the time (who goes, places left) are laid over the built block by a small connected
     wrapper in `src/app/(site)`, like `ConnectedEvent`.
5. **Layout with Columns/Column**, also for full width. Type with classes (`title is-h2`). SCSS tokens only, no SCSS
   comments.
6. **Every block has `colorset`**: the editor's "Vlak" picker, one rule for all blocks.
7. **Never spread a stored object onto a component that renders a DOM element** (`<Button {...action}/>`). Pass the named
   props (`value`, `url`): a stored object could carry `dangerouslySetInnerHTML`.
8. **Every value a visitor sees can be reached in the editor**: changed, emptied, and in a list added, removed and moved.
   What stays out is only what the editor cannot get wrong or cannot know:
   - technique: a list item's key, the shape of a frame (`ratio`, `mode`), `className`;
   - the look of a button and its icon, which the design system decides;
   - what a loader fills in from the database. It always writes over the stored props, so never store a copy.

   Check it when you add a prop: which field reaches it? A value that is stored but has no field can never be changed
   again.
9. **The heading level comes from the block's place, never from the editor.** Every block with a title takes
   `level?: 1 | 2` and passes it to its SectionHead or Title (`` element={`h${level}`} ``). `PageBlocks` gives the
   first block on the page `level={1}` and every other block `2`, so the page has one `<h1>` however the editor arranges
   it. Never store `level`.
10. **An anchor is an editor field.** A block whose Section takes an `id` adds `ANCHOR_SECTION`
    (`src/materials/basics/Section/Section.editor.ts`): the field "Anker", checked for lower-case letters, digits and
    hyphens. A part that a block's own contents link to has `kind: 'anchor'` with `isRequired`; a new part gets a unique
    one by itself.
11. **A list is locked (`isFixed`) only when its items stand for something outside the page**: the fields the contact
    form sends, the Ko-fi amounts, the team, the kinds of post a filter keeps. A list that only has room for a few gets
    `maxItems`, not a lock.
12. **Removing a photo leaves no empty frame.** Media draws nothing without a `src`. A block that sets a column or a
    frame aside for its picture checks `media?.src`, not `media`, because the editor keeps the description when the photo
    is taken out.

## Adding a block

1. Write the meaning sentence (see the designing-components skill). Check that no existing block already does this job.
2. Make the folder: component, scss, story, editor file, and a loader only if it shows data.
3. Add the one line to `contentBlocks.ts`.
4. Look at it in Storybook, in the page editor (Blok toevoegen, fields, preview), and on a page in the dev server against
   the test project (`LOCAL_DEV=true`).

## Changing or removing a prop

Live has no stored pages yet (24 Nov 2026). A rename or removal costs:
- the component;
- the editor file;
- the story;
- the test project's stored pages, updated in the same change.

The stored pages are updated with a migration that rewrites the key in every version, history included, with the
version-change trigger switched off so `edited_at` stays (see `20261125170000_split_page_header_blocks.sql`). Try it
first on a local copy of all versions, then push it to the test project only.

After go-live it also needs a data migration. Ask the owner before renaming anything on a live block.
