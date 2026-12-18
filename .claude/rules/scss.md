---
paths:
  - "**/*.scss"
  - src/design-system/**
---

# SCSS

A stylesheet is read like the markup it styles: where a rule sits in the nesting says where the element is and why it
gets that style. So the SCSS is nested as deep as the component's markup goes, and every rule is targeted for a reason.

## Critical rules

1. **Nesting follows the component's own markup, as deep as it goes.** Every class sits under the class of its nearest
   ancestor element that carries a class of the same component (the same root prefix). The indentation of the SCSS is
   the tree of the component's own classes.
2. **One main class; a placed component by its own root class.** A component or block has one main class, its root
   (`.grouped-cards`), on its outermost element, also when that is a Section; its own elements carry classes with that
   prefix. The same holds for a part of a page, its own file or a section inline in `page.tsx`, whose outermost element
   is a placed component (its Columns, a Card, a Modal it opens): its main class goes there (`.con-overview`, `<Columns
   className="media-tiles">`), because it has no element of its own. A part's own name says what the part is (`con-day`,
   `media-tiles`, `person`), and a part with a folder of its own has its own root, also when one page shows it
   (`.leaders-start`); a second name for the page itself (`start-page`) is not a part: those elements take
   the page's prefix, in the page component or in a part inside its file (`MemberStatusRow` in `StartPage.tsx`, class `.start-own`). A page we
   build in code with styles of its own has one main class, its own English name (the name of its page component without
   "Page": `PackingPage` → `.packing`, never the Dutch folder `meenemen`), on its own outermost element; in the
   dashboard that is a wrapper with `display: contents`, because the page's frame, DashboardPage, lays out the page.
   When that name is already another class, the module's name goes in front (`.content-media`). A module's root page is
   named the same way (`CostsPage` → `.costs`). The stylesheet sits in the page component's folder, named after the
   component like every component's (`PackingPage/PackingPage.scss`, which holds `.packing`). A component you place in
   it, Section, Columns, Column and Stack included, gets no class of its own: it is styled through its own root class
   (`.media`, `.column`, `.icon`, `.button`), nested under the main class or under the own element it sits in
   (`.grouped-cards … .grouped-cards-poster .media`), which is specific enough and keeps older or other rules from
   overriding it. Only two of the same component under one parent that need different styles (a text column beside a
   photo column) get a class to tell them apart. Never target a placed component's inner classes (`.media-asset`,
   `.media-frame`): what it lets you change inside comes from a custom property it reads, with today's value as its
   fallback (`--media-radius`, `--media-background`). When it has no handle for a value you need, give it one. A
   different look rather than a value (a type step, a layout) is a variant of that component once a second consumer
   needs it; until then, put it to the owner.
3. **One root per file**: the component's name (`.card-grid`), and everything inside it. A page's stylesheet holds its
   main class and nothing else of its own: what several pages of a module share stays in the module's stylesheet, and
   a part that renders in `<body>` (a Modal, a Menu, a PrintSheet) keeps a root of its own, outside the page's class;
   when one page opens it, that root sits in the page's own stylesheet, after its main class.
   Global utilities (`.title`, `.body`, `.sr-only`) live in `src/design-system/base.scss` and are not nested.
4. **Modifiers and states sit on the element they belong to**: `&.is-active`, `&:hover`, `&:focus-visible`,
   `&[aria-expanded='true']`. A modifier on the root that changes a deeper element is written on the root
   (`&.is-numbered`) with the same path inside it down to that element, so it always has one class more than the base
   rule and always wins.
5. **A media or feature query sits inside the rule it changes** (`@include bp(tablet) { … }`, `@supports`), never in a block at the bottom
   that repeats selectors. **A modifier that changes only at one width goes inside the element's `bp()` for that
   width**, not into a `bp()` of its own:
   ```scss
   .card-grid {
   	.card-grid-card {
   		@include bp(tablet, true) {
   			inline-size: 100%;

   			&.is-hidden {
   				display: none;
   			}
   		}
   	}
   }
   ```
   never `&.is-hidden { @include bp(tablet, true) { display: none; } }` beside the element's own. A modifier with styles
   at other widths too keeps its `bp()` inside itself, so the modifier stays in one place; a child element keeps its
   own `bp()` in its own rule (rule 1).
6. **Target by class.** An element selector (`li`, `p`, `a`) only where there is no class to target, such as rich text
   from the editor.
7. **The tokens are the design system; every other value belongs to the component that needs it** (below).
8. **No SCSS comments.** How to name a class or a modifier: `readable-code.md`, "Names".

## Values: tokens or the component

The build puts `src/design-system/_tokens.scss` and `_interactions.scss` in front of every `.scss` file
(`styles.config.mjs`), so their variables, functions and mixins work everywhere without `@use`.

| Tool | What it does, and what it is always used for |
| --- | --- |
| `spacing(step)` | one step of the scale: `xs` 4, `s` 8, `m` 12, `l` 16, `xl` 24, `2xl` 32, `3xl` 48, `4xl` 64, `5xl` 96, `6xl` 128 px. Every padding, margin, gap and the offset of a positioned part (`inset`, `inset-block-start` …) |
| `page-margin(side)` | the room between a page's frame and the edge of the screen on one side (`top`, `right`, `bottom`, `left`): the page margin of this width (`--page-margin` in `base.scss`), or the phone's safe area there when that is larger. The site's frame (SiteFrame) and the dashboard's (DashboardShell) take it for the room between their white panel and the screen, so the panel stands in the same place in both; the menu below the desktop width (MenuPanel) takes it at its sides |
| `@include type(step)` | a whole type step (size, line height, weight, tracking): `jumbo`, `display`, `headline`, `title-1` … `title-4`, `body-large`, `body`, `small`, `caption`. The phone size below the tablet width, the desktop size from there (the five largest steps have a tablet size of their own). Or the `body` classes in the markup (`body is-small`); a heading's look through Title |
| `@include type-size(step)` | only the font size of a step, for text that keeps its own line height and weight |
| `@include bp(name)` | a media query, mobile first (below) |
| `@include media-ratios` | the classes of a picture's frame shape (`is-16by10`, `is-1by1-tablet` …), one per ratio in `$media-ratios` and per screen width; only Media and PhotoPlaceholder use them |
| `@include on-colorset(name)` | a rule that applies only inside one colorset, on the component's own root or on a section around it |
| colour roles | every colour (below) |
| `$rounded-xs` … `$rounded-full` | the corners: `xs` tags, `s` small images and list items, `m` the member card, `l` the page panel, `full` buttons, filters and avatars; cards and sections use `$card-radius` and `$section-radius` |
| `$line`, `$line-strong` | the width of a hairline and of a firmer line |
| `$shadow-*`, `$z-*` | shadows and layers |
| `$speed`, `$speed-fast`, `$ease` | motion: lifting, tilting and a sliding marker take `$speed`, a colour change and a press `$speed-fast`; all motion stops under "reduce motion" |

`_interactions.scss` holds the mixins for interaction: `interactive` (the hover and focus of anything you can press),
`press` (the small shrink while it is pressed), `focus-outline` (the keyboard focus ring Interactive draws, for a ring on
any other element), `link-underline` (the underline of a text link), `overlay-backdrop` and `popup-enter-exit` (the dim
layer behind a dialog, which fades as a sheet is dragged down, and how a popup comes and goes), `bottom-sheet` and
`bottom-sheet-viewport` (a sheet from the bottom of a phone with its handle, and the layer that holds it at the bottom:
Modal's and Menu's), `children-enter-in-turn` (on a dashboard page, what a layout
piece holds entering one after another), `field-control` (the look every text field shares), `option-list` (the
popup list of options, with each option's row and its check: Select and Combobox), `switch-control` (the track and
thumb of every switch: Switch and the switch row in Menu), `choice-card` (the bordered card of a choice: RadioGroup's
card and box, Checkbox's card), `tab-row` (a row of tabs over a line, the chosen one dark: Tabs and SegmentedControl's
tabs), `dot-grid` (the background of small dots in one colour, 1rem apart or as far apart as the component says) and
`soft-lines` (the gold lines behind a member card).

- **Logical properties:** `inline-size`, `block-size`, `margin-block`, `padding-inline`, `inset-inline-start` …, not
  `width`, `height`, `margin-top` or `left`. They follow the direction of the text; the physical ones only where no
  logical one exists.
- A distance between two steps takes the nearest step: a pixel off is better than a loose value
  (`calc(spacing(4xl) + spacing(s))` is 72 px, so it becomes `spacing(4xl)`).
- `lh` and `ch` are not used for spacing and offsets, only when nothing else works.
- No fixed heights: a height comes from the line height of the text plus the padding.
- `base.scss` already takes the margin off every element, the padding and bullets off every list (`ul`, `ol`), and
  the padding, border and background off every `button`; a component never repeats that. A `margin: 0` or
  `padding: 0` that undoes what a parent or another class on the same element gives (the space FieldSet or Content
  puts between their children, a card's padding) is not a repeat.

**Everything else lives in the component:** a width, the size of a dot, a face or a logo, a lift on hover, the
measurements of the member card, a screen height a media query asks for. A size is never built from `spacing()`; it is
the component's own value, written where it is used:
- used by one rule: in that rule (`inline-size: 0.5rem;` on a dot);
- used by several rules of the component: a custom property on their nearest shared class
  (`.navigation { --navigation-dot: 0.4375rem; }`);
- needed in a media query: a `$` variable at the top of the rule block that uses it
  (`.card-viewer { $short-screen-height: 30rem; … }`), because `var()` does not work inside `@media`.

No mixin in a component file that only holds values: write the values on the class and override them where they change.
A mixin in a component file does work, such as picking a type step for the card's own sizes or joining two media
conditions. Never put one component's value in `_tokens.scss`: it holds only the design system and the few lists
components share without containing each other (`$ranks`, `$metal-ranks`).

## Sizes and screen widths

The screen widths are `$breakpoints` (`_breakpoints.scss`, written from `breakpoints.mjs`): `tablet` 48rem, `desktop`
80rem. Mobile-first: the rule itself is the phone; `@include bp(tablet)` and `@include bp(desktop)` change it from that
width up; `@include bp(tablet, true)` is only below the tablet width.

- **A component's own look per screen width is written in its own rule, with `bp()`.** No class is named after a
  breakpoint for it. A variant is a plain class chosen with a prop (`size="m"` → `.is-m`), and a variant that changes
  with the screen width says so inside its own rule:
  ```scss
  .member-card {
  	--member-card-width: 21.25rem;

  	&.is-m {
  		--member-card-width: 17rem;

  		@include bp(tablet) {
  			--member-card-width: 21.25rem;
  		}
  	}
  }
  ```
- **The exception: the layout pieces a consumer places per screen width**: Column (`span`), Media and PhotoPlaceholder
  (`ratio`) and UserChip (`layout`). The block that places them names a value per screen width through a responsive
  prop (`src/lib/responsive.ts`): one value, or `{ default, tablet, desktop }`; `buildResponsiveClasses('is', span)`
  turns `{ default: 12, desktop: 6 }` into `is-12 is-6-desktop`. Columns (`scroll`) takes the width of a cell while the
  row scrolls, for the phone and the tablet (`ColumnsScroll`), as custom properties, and marks the tablet with
  `is-scroll-tablet`.
- **A component that holds another one** passes the variant (`size="l"`) and never reads its numbers. If it must make
  room for it, it holds it in its flow and takes its room from it (the stage of CardViewer is a flex box around the
  card, so it is as wide as the card plus its margin).

## Where a stylesheet is loaded

- A component does not import its stylesheet. It is listed in `src/design-system/globalStyles.ts` (the dashboard's
  components, the pages and parts of `src/materials/dashboard/<subject>/` included, in
  `src/materials/dashboard/dashboardStyles.ts`), in its tier, after the components it uses. One list makes one
  stylesheet and a cascade that does not change with how the bundler splits files.
- A screen of the public site (`src/materials/site/<Name>/`) is the exception: the route that shows it imports its
  stylesheet, as `not-found.tsx` imports its own, so the public pages keep their CSS per page. No route runs in
  Storybook, so the screen's story imports it too, as its last import (`import './SignIn.scss';`). A screen of the site
  that a dashboard part shows (SurveyForm in "Doorlopen") is listed in `dashboardStyles.ts` too, right before that
  part: its route imports it for the site, the list for the dashboard.
- These are global stylesheets, so the root class is the component's name (a page's: its name without "Page", rule 2),
  and the file is `<Name>.scss` in the component's folder.
- Movement for loading and entering lives in the stylesheet of the component that `components.md`, "Loading and
  movement", names for it; a control's feedback in that control's own stylesheet, and rows in `animateListRows`. A
  dashboard page's cards enter through `children-enter-in-turn` (`components.md`, "Loading and movement"). The page
  transition is `DashboardPage.scss`'s: its names, and its `::view-transition-*` pseudo-elements, which hang on
  `<html>` and so keep a root of their own after the main class (`:root[data-page-transition-phase]`); an element of
  another component that it holds still is named in that component's own stylesheet (the tab bar at the bottom, the toasts),
  or through a handle the component reads (`--tabs-marker-name`).

## Type, layout and colour

- **Type is class-based:** `body is-small` on running text; a heading's look comes from Title (`components.md`, rule
  11). What text looks like comes from the class, not from the element.
- **Layout is composed with Columns, Column and Stack**, not with `display: grid`, or a flex column with the grid's gap,
  in a component.
- **Colours come from the colorset**, never as a fixed value. A colorset is a set of colour roles for one kind of
  surface; there are six (`white`, `light`, `secondary`, `primary`, `yellow`, `dark`), each a `[data-colorset='…']`
  block in `src/design-system/theme.scss` whose name is also listed in `COLORSETS` in
  `src/materials/basics/Section/Section.tsx`, and in the database's `private.is_block_shape()`, so a section saves it.
  A Section puts the attribute on its element, and everything inside reads the roles:
  - `$background`, `$color`, `$color-secondary`, `$color-tertiary`: the surface and its text;
  - `$border`, `$border-strong`, `$card`, `$control`, `$hover`, `$tag`, `$selected`, `$focus`: what sits on it;
  - `$action`, `$action-hover`, `$on-action`: the main button, yellow except on `primary` and `yellow`, where it
    turns ink.

  A few colours are the same on every surface: Discord, the glass and photo fills (they sit on a photo), the rank
  metals of the member card, the status colours and the chart colours.
- **The Section owns the background.** A surface gets its colour from the colorset of the Section around it; a
  component paints its own background only when it is a card, a control or an overlay (with its own colorset), and a
  block never takes a background prop.

## The traps of nesting deeper

- **Specificity:** deeper means more classes, and a stronger selector. Moving a rule deeper can make it win where it
  used to lose, or the other way round, with no error message. Check every property two rules both set: of two rules
  with the same strength, the later one wins, and nesting one of them deeper ends that.
- **A consumer that styles another component's insides** (`.footer .media-asset`) loses when the component's own rule
  is deeper, and breaks when the component changes its markup: rule 2 forbids it. The component's root class nested in
  the consumer's own classes (`.footer .footer-logo .media`) always has the stronger selector.
- **Portals:** Base UI renders popups (Menu, Select, Modal, Tooltip, toasts) at the end of `<body>`, outside the
  component's root. Nest those parts under the popup's own root class, as the DOM really is, not as the JSX reads.
- **The same class at two depths:** put its rule at their nearest common ancestor; do not copy it.
- **Two classes that share a style:** at the same depth under the same parent, when they are the same kind of part
  (two lines of running text, two side panels), what they share goes in one rule
  (`.card-viewer-name, .card-viewer-handle { … }`) and each keeps its own rule for the rest. One line that two
  different parts happen to have in common is no reason to share. Under different parents never: each keeps its own
  rule, also when that repeats a declaration. An inherited property (colour, font) that every part repeats goes on
  the root once; other lines that repeat under many parents mean the part is a component of its own.

## Restructuring a stylesheet

1. Capture before (the skill compare-before-after), on every page and story that uses the component.
2. Write down the tree of the component's own classes from its `.tsx` (indentation = nesting), from its main class
   down, with the root classes of the components it places where it styles them, and nothing of their insides.
3. Move every rule to its node in that tree, keeping the declarations exactly as they are; root modifiers per rule 4.
4. Check every property two rules both set (the traps above), then compare after, and `npm run build` compiles without
   Sass warnings.

Markup `card-grid` › `card-grid-card` › (`card-grid-marks` › `card-grid-number`), `card-grid-text` becomes:

```scss
.card-grid {
	.card-grid-card {
		.card-grid-marks {
			.card-grid-number { … }
		}

		.card-grid-text { … }
	}
}
```

never the flat `.card-grid { .card-grid-card { … } .card-grid-marks { … } .card-grid-number { … } }`, where a rule
applies wherever the class turns up.
