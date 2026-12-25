---
paths:
  - src/materials/contentBlocks/**
  - src/**/*.editor.js
  - src/modules/content/**
  - src/modules/*/data/*Blocks.ts
  - src/modules/members/data/team.ts
  - src/modules/money/data/supporters.ts
  - src/app/[(]site[)]/**
---

# Content blocks

A block is a whole section of a page that editors fill in. A page is stored as a list of `{ id, block, props, hidden }`.

## Rules

1. **Named after its form, not its use:** `[media | heading + text]` is `MediaText`. Two blocks of one form are one block; the same
   content arranged differently is a layout prop. Only a loader is a reason for a block of its own.
2. **Every value a visitor sees has a field**: changed, emptied, and in a list added, removed and moved. Left out are only
   technique (a key, the shape of a frame), the look of a button, what a loader fills in, and names that stand for a database value.
3. No switch that no page sets, and no `variant` that makes it another block.
4. Every block has `colorset`, and is laid out with Columns and Column.
5. **`level` comes from the block's place** (`PageBlocks` gives the first block 1) and is never stored.
6. A block whose Section takes an `id` adds `ANCHOR_SECTION`; a part its own contents link to has a field of kind `anchor`.
7. A list is locked (`isFixed`) only when its items stand for something outside the page. Room for a few is `maxItems`.
8. A frame for a picture checks `media?.src`: the description stays when the photo goes. A frame with a placeholder
   passes `media` to `PhotoPlaceholder`, which checks it.
9. Numbers that change all the time (who goes) are laid over the built block in the browser, as `ConnectedEvent` does.

The kinds of field are documented in `blockEditor.js`. Use the shared fields instead of writing them out: `HEADING_FIELDS` and
`createHeadingWordFields` (`SectionHead.editor.js`), `createActionsField` and, for a list of buttons that differs,
`createButtonLookFields` (`Actions.editor.js`), `createPhotoFields` (`Media.editor.js`) and `ANCHOR_SECTION` (`Section.editor.js`).

## Changing what is stored

Renaming or removing a prop costs, in one change: the component, the editor file, the story, and a migration that rewrites the
stored pages, their history too (the skill write-migration). Once live uses the block, ask the owner first.

What a block stores is laid beside the schema `storedBlockSchema.js` makes from its editor file: in its test with `startProps`, and
in the site's build with every block of a live page, and a page's own menu bar and footer beside `Navigation.editor.js` and
`Footer.editor.js`. The build's log says how many it read. A prop no field holds, a value of the wrong kind or a block that is gone is
reported in the build's log, in GitHub also on the run's summary page. The build stops on it only where the test project already
holds every migration the code needs: in a pull request into main, in a pull request into develop that changes nothing in
`supabase/migrations/`, and in the deploy after a merge into develop. Everywhere else it only reports: in a pull request into
develop with a migration (the test project gets that migration only after the merge), in a pull request into any other branch,
after a publication, in a run started by hand and on your own computer. A workflow makes its build stop with `STORED_VALUES=stop`
on the build step. The way out is a field or a migration, and a prop goes on that file's lists of props without a field only when
the owner agrees.

## Adding a block

1. Is it a new form (rule 1)?
2. A folder `src/materials/contentBlocks/<Name>/` with the component, its stylesheet, its story (`Default` is the editor's
   `startProps`) and `<Name>.editor.js`: its Dutch label, its group, `startProps` and the fields.
3. Register it in `contentBlocks.js`, in alphabetical order, and its stylesheet in `globalStyles.js`. No migration is needed.
4. A block that shows data: a `BlockLoader` (`sitePages.ts`) in the `data` of its subject (`eventBlocks.ts`), which
   `contentBlocks.js` names as `load`.
5. Look at the block on a page in the page editor's preview.
