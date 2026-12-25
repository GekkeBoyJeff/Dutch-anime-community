---
paths:
  - "**/*.scss"
  - src/design-system/**
---

# SCSS

A stylesheet reads like the markup it styles. The tools (`spacing()`, `type()`, `bp()`, the mixins) and the traps of nesting are
explained in Storybook, "For developers › Styling".

## Nesting

1. **Nest as deep as the component's own markup.** Each class stands under the class of its nearest ancestor of the same
   component, so the indentation is the tree.
2. **One root class per file**, the component's name (`.card-grid`); a page's is its name without "Page" (`PackingPage` →
   `.packing`), on its own root, or given as `className` to the frame that draws it (`DashboardPage`, `PictionaryFrame`,
   `CameraScreen`). Its own elements carry that name as a prefix. A page gets a root class and a stylesheet only
   when it has something to style. What a component needs on `body` or `:root` (a frame's background, a size that
   other parts read) stands at the top of its own stylesheet, as `body:has(.<its root>)` or `:root`.
3. **A component you place gets no class of its own**, except a page's root class (rule 2). Style it through its root class under
   yours (`.card-grid .media`), or through a custom property it reads (`--media-radius`). Never reach for its inner classes.
4. **A modifier stands on its element** (`&.is-open`, `&[aria-expanded='true']`), and a media query inside the rule it changes. A
   modifier that differs at one width goes inside the element's `bp()` for that width.
5. An element selector only where there is no class, such as an editor's text.
6. A popup (Modal, Menu, Select) renders in `<body>`, so it keeps a root class of its own.
7. No comments.

```scss
.card-grid {
	.card-grid-card {
		.card-grid-text { … }

		@include bp(tablet, true) {
			inline-size: 100%;
		}
	}
}
```

## Values

- Padding, margin, gap and offset: `spacing(step)`, the nearest step. Text: the `body` classes, Title or `type(step)`.
- Colours: the roles of the colorset (`$color`, `$border`, `$action` …), never a fixed value. The Section owns the background; a
  component paints its own only when it is a card, a control or an overlay.
- Every other size belongs to the component that needs it: in the rule, or as a custom property on the nearest shared class when
  more rules use it. Never in `_tokens.scss`, and never built from `spacing()`.
- Logical properties: `inline-size`, `margin-block`, `inset-inline-start`. No fixed heights.
- `base.scss` already resets margins, lists and buttons: do not repeat it.

## Layout and widths

- Compose with Columns, Column and Stack, not with a grid of your own.
- Mobile first: the rule is the phone, `bp(tablet)` and `bp(desktop)` change it from there. No class is named after a width.
- Movement uses only `opacity` and transforms, and stops under "reduce motion".

## Where it is loaded

A stylesheet is listed in `src/design-system/globalStyles.ts`, or for the dashboard in
`src/design-system/dashboardStyles.ts`, after the components it uses: one list makes one cascade. A screen of the site is
imported by its route instead, and by its story when it has one.
