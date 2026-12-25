---
paths:
  - src/materials/**
  - src/modules/*/pages/**
  - src/modules/*/components/**
---

# Components

A component is one job with a name. The `/** */` block directly above it says it in one sentence, "<Name> is …", and Storybook
shows it on the Docs page; needing "and" twice means two components. The block is read as Markdown: a tag and a name with
underscores go between backticks (`` `<button>` ``, `` `module_access` ``), and no line starts with a sign Markdown reads as a
heading, quote, table or list (`#`, `>`, `|`, `-`, `*` or `+` with a space after it, a number with `.` or `)`).

## Props

1. A prop says what to show, never a yes or no that hides a value: `icon="arrow-right"`, not `hasArrow`.
2. Every prop has a consumer that passes it. What one consumer wants, that consumer solves.
3. Content is data, never markup: `title="Te doen"`, not an element. Only a component whose job is to hold others takes `children`.
4. One way to control: `open` with `onOpenChange`, `value` with `onValueChange`. No `defaultOpen`, and no `ref` nobody passes.
5. Fixed Dutch words stand in the component, not in a prop.
6. Never spread a stored object onto an element: it could carry `dangerouslySetInnerHTML`.

## Schemas

- Every shape has `<Name>.schema.js` beside `<Name>.jsx`, a part in its own folder inside a block's or a shape's folder
  too; a content block has none (its editor file gives its schema). One export, `<name>Schema`: a plain object in JSON
  Schema (draft-07) with `title` the name of the shape, per prop its explanation as its `description` (a tag between
  backticks), and what holds for the shape as a whole (what it takes from another shape or an HTML element, and what
  it leaves out of that) as the `description` of the schema itself. Storybook makes the table of props on the Docs page
  from it. Change the schema in the commit that changes the component, then run `npm run shapes:types` and commit
  `src/types/shapes.ts` with it.
- The words it may use: `title`, `description`, `type`, `enum`, `properties`, `required`, `additionalProperties`,
  `items`, `anyOf`, and two of this project: `kind` for a value JSON Schema has no type for, or any value (`function`,
  `node`, `ref`, `component`, `element`, `date`, `regexp`, `any`), and `takesHtmlAttributes` for a shape that hands the
  rest to an HTML element (`takesHtmlAttributes: 'HTMLAttributes'`, an interface of `@types/react`). No `$ref`: it
  throws in jsonschema. No `default`: it stands in the component, where Storybook reads it; a description may name it
  in words, and nothing compares those with the component.
- A schema that holds another shape imports that schema (`{ ...buttonSchema, description: '…' }`,
  `const { children, ref, ...clickableProperties } = interactiveSchema.properties`). A list of values that the shape
  uses too stands in a plain `.js` file beside the component (`colorsets.js`), and the schema imports it from there
  (`enum: COLORSETS`). No file in `src` imports a schema but another schema, its own component neither: it would end up
  in the site. Storybook's preview and the check read them all.
- `npm run check` (`scripts/checkShapes.mjs`) lays every use of a shape in `src`, in JSX and in the args of its stories,
  beside its schema: a name it does not take, a required prop that is missing, a written-out value it does not allow.
  A story's required props count over its args, its meta's and the tag its `render` hands the args to. It lays every
  schema beside its own component: a prop the component takes that the schema does not name, a name it never takes
  (unless the rest it passes on takes it), a required prop that gets a default, and an optional one the component calls
  or reads a field of without testing it.
- It does not see a computed value (a variable, a call, a field of a row), the value of an HTML attribute (only its
  name), what a function gets, that `value` is one of `items`, an object another file builds instead of exporting it
  as a `const` written out, in a `const` object of the code handed over whole (`items={FILL_MODES}`) a name the shape
  does not take, because other code may read that name (a `const` written in a story or a story data file may hold no
  such name), a name inside an item built elsewhere (`.map()`) only partly, and the required props of a story whose
  `render` does not hand its args to the shape. Beside its own component it compares only the names the component
  takes out of its argument: not the type, kind or values a prop takes, not the names inside an item or an object, and
  that a prop is required only when the component calls it or reads a field of it. Nothing else checks those: a shape
  is JavaScript.
- A part of a subject has no schema: of its uses the check does not see a value, what a spread holds, the args of its
  stories, any use of a part that takes a rest or hands its props on whole, and a missing prop unless the part calls it
  or reads a field of it without testing it.

## A shape and a subject's part

- A shape (`src/materials`) gets everything as props. It loads nothing, and knows no subject.
- A part of a module may read a query and call a save from `data`.
- Placement and spacing belong to whoever places the component, through its root class or a custom property it reads.

## What goes through one component

| What | Through |
| --- | --- |
| a picture or video, a logo too | `Media` |
| a link or button | `Button`, `Link`, `Interactive` |
| a heading, or text that looks like one | `Title`; text from outside the team as `text`, never as `value` |
| rich text | `Content`; a mail `MailHtml` |
| a row of a list | `ListItem` |
| an icon or number on a coloured shape | `IconMark` |
| a message that stays in the page | `Alert` |
| a person, address or filter in a pill | `Chip` |
| a moment on a line through time | `TimelineItem` |
| a number on its own | `CountUp` |
| loading, failing and entering of a page | `DashboardPage`; of a part `QueryContent` |

No component adds a spinner, a skeleton or an entering movement of its own. How things move, and why, is in Storybook, "For
developers › Movement".

## Stories

- A shape in `src/materials` has a story, except what you cannot see; a part of a block only when it shows something
  the story of its block does not.
- A part of a subject has a story when it gets everything as props, also when it saves, or loads only after a click or
  while you type. A part that loads as soon as it is drawn, itself or through a part it draws, has none. `MailHtml` loads
  and keeps its story: that story guards that a script in a received mail does not run.
- A page has none: `e2e/addresses.spec.js` opens every address of the dashboard with each tab or step its address
  picks, `/voorbeeld/`, `/enquete/` and `/account-verwijderd/`.
- `args` are the props, as plain data: no wrapper, no `style`, no JSX. A story gives every prop the schema requires, a
  function as `fn()` from `storybook/test`.
- Where a story stands follows the first word of its title (`.storybook/preview.jsx`): `ContentBlocks`, `Structures`
  and `Site` on a page of the site, `Basics` and `Components` in a section of a page, `Dashboard` as a part of the
  dashboard, `Forms` and any other on its own. A story whose title does not say where it stands names it in its meta:
  `parameters: { frame: 'page' }`, `'section'`, `'dashboard'` or `'none'` (on its own, for a part that draws a frame of
  its own). A page of the dashboard (`dashboardFrame: true`), the dashboard's frame (`siteFrame: false`) and a part of a
  tool that fills the screen (`fullScreenTool: true`) stand where that setting puts them.
- A story file has no header and does not describe its component (`docs.description.component`): the Docs page shows the
  component's own.
- `Default`, and one for each variant that looks really different. No stories for a theme, hover, focus or disabled.
- Example data that stories in more than one file show stands in `<subject>StoryData.js` (`placing-code.md`); a story
  never imports from another story.
- What a story's component asks the database, such as a search, is answered with Mock Service Worker (`parameters.msw`).
- Waiting, a failed load and a detail that does not exist look the same on every page inside `DashboardPage`, so only its
  story shows them. The two editors and Anime Pictionary draw their own, which no story shows, apart from the game's
  failed catalog (`AnimeChooser`, `Failed`).
- The clock stands still in Storybook, so a story writes plain dates.
- `npm run test:stories` opens every story. It fails when one throws, when its data does not load, or on a new accessibility
  problem. A story that means to fail is called `Failed…`.

## Adding a shape

1. Create `src/materials/<tier>/<Name>/` with `<Name>.jsx` (the component), `<Name>.schema.js`
   ("Schemas"), `<Name>.scss` and `<Name>.stories.jsx`. A basic uses only basics; `dashboard` is for a shape only the
   dashboard draws.
2. Run `npm run shapes:types` and commit `src/types/shapes.ts` with the shape.
3. List its stylesheet in `globalStyles.js`, or in `dashboardStyles.js`, after the components it uses (`scss.md`).
4. A picture goes through `Media` with `size` (the widest it is drawn: the panel "Beeldmaten" under its story), `ratio`
   and `crop`. A photo in `public/media` gets its widths from `npm run images`; one that is replaced gets a new name,
   because browsers keep a picture for a year.
