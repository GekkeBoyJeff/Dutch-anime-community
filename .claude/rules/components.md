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

- Every component with a folder has one. `args` are the props, as plain data: no wrapper, no `style`, no JSX.
- A story file has no header and does not describe its component (`docs.description.component`): the Docs page shows the
  component's own.
- `Default`, and one for each variant that looks really different. No stories for a theme, hover, focus or disabled.
- A component that loads answers its requests with Mock Service Worker (`parameters.msw`), and has a story for each state it
  draws: loaded, empty, missing. A failed load looks the same everywhere, so only `DashboardPage` has to show it.
- The clock stands still in Storybook, so a story writes plain dates.
- `npm run test:stories` opens every story. It fails when one throws, when its data does not load, or on a new accessibility
  problem. A story that means to fail is called `Failed…`.

## Adding a shape

1. Create `src/materials/<tier>/<Name>/` with `<Name>.tsx` (the component and its `<Name>Props`), `<Name>.scss` and
   `<Name>.stories.tsx`. A basic uses only basics; `dashboard` is for a shape only the dashboard draws.
2. List its stylesheet in `globalStyles.ts`, or in `dashboardStyles.ts`, after the components it uses (`scss.md`).
3. A picture goes through `Media` with `size` (the widest it is drawn: the panel "Beeldmaten" under its story), `ratio`
   and `crop`. A photo in `public/media` gets its widths from `npm run images`; one that is replaced gets a new name,
   because browsers keep a picture for a year.
