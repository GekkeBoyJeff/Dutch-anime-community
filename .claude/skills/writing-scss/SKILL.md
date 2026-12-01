---
name: writing-scss
description: Writes and restructures the SCSS of this project so its nesting follows the component's own markup as deep as it goes, every rule is targeted for a reason, the design system's tokens are used for spacing, text and colour, and every other value lives in the component that needs it, with sizes per screen width through classes. Use when writing, changing, reviewing or restructuring any .scss file, when adding a size, a breakpoint or a token, when a style applies in the wrong place or not at all, or when the user says scss, styling, stylesheet, nesten, genest, diep, selector, specificity, css, tokens, spacing, breakpoint, maten, "waarom wordt dit getarget".
paths:
  - "**/*.scss"
---

# Writing SCSS

The owner: "scss zo diep mogelijk genest … de scss moet diep zijn, daar is het voor bedoeld zodat er met een reden getarget
word." A stylesheet is read like the markup it styles. Where a rule sits in the nesting says where the element is and why
it gets that style.

## Critical rules

1. **Nesting follows the component's own markup, as deep as it goes.** Every class sits under the class of its nearest
   ancestor element that carries a class of the same component (the same root prefix). The indentation of the SCSS is the
   tree of the component's own classes.
2. **Skip what belongs to another component.** Wrappers such as Columns/Column, Container and Section have their own
   classes. Nest through *this* component's classes only, so a basic can change its markup without breaking this file.
3. **One root per file**: the component's name (`.card-grid`), and everything inside it. Global utilities (`.title`,
   `.body`, `.sr-only`) live in `src/design-system/base.scss` and are not nested.
4. **Modifiers and states sit on the element they belong to**: `&.is-active`, `&:hover`, `&:focus-visible`,
   `&[aria-expanded='true']`.
   - A modifier on the root that changes a deeper element is written on the root (`&.is-numbered`), with the same path
     inside it down to that element. Then it always has one class more than the base rule, and so always wins.
5. **A media query sits inside the rule it changes** (`@include bp(tablet) { … }`). Never a block at the bottom that repeats
   selectors.
6. **Target by class.** Use an element selector (`li`, `p`, `a`) only where there is no class to target, such as rich text
   from the editor.
7. **The tokens are the design system; every other value belongs to the component that needs it.** See "Values: tokens
   or the component" and "Sizes and screen widths" below.
8. **No SCSS comments.** The root class is the component's name; modifiers are `is-*` and `has-*`.

## Values: tokens or the component

The build puts `src/design-system/_tokens.scss` and `_interactions.scss` in front of every `.scss` file
(`styles.config.mjs`), so their variables, functions and mixins work everywhere without `@use`. Together they are the
design system.

**Always from the tokens:**

| What | Token |
| --- | --- |
| padding, margin, gap, and the offset of a positioned part (`inset`, `inset-block-start`, `inset-inline-end` …) | `spacing(step)`: `xs` 4, `s` 8, `m` 12, `l` 16, `xl` 24, `2xl` 32, `3xl` 48, `4xl` 64, `5xl` 96, `6xl` 128 px |
| text | `@include type(step)`, or the classes in the markup (`title is-h3`, `body is-small`) |
| every colour | a colour role: `$background`, `$color`, `$color-secondary`, `$border`, `$action` … |
| corners, lines, shadows, motion, layers | `$rounded-*`, `$line` / `$line-strong`, `$shadow-*`, `$speed` / `$ease`, `$z-*` |

- A distance between two steps takes the nearest step: a pixel off is better than a loose value. The bullet before a line
  of `body is-small` text (line 20.3 px high, bullet 4 px) sits `spacing(s)` from the top, not `calc(0.5lh - …)`.
- Units that step outside the scale (`lh`, `ch`) are not used for spacing and offsets. Only when nothing else works.
- No fixed heights: a height comes from the line height of the text plus the padding.

**Everything else lives in the component:** a width, the size of a dot or a face, a lift on hover, the measurements of the
member card, a screen height a media query asks for. It is written where it is used, so nobody searches for it:
- **used by one rule**: in that rule (`inline-size: 0.5rem;` on a dot);
- **used by several rules of the component**: a custom property on their nearest shared class.
  `.team-member { --team-member-face: 6rem; }`, read as `var(--team-member-face)` by the band and the face under it;
- **needed in a media query**: a `$` variable at the top of the rule block that uses it
  (`.card-viewer { $short-screen-height: 30rem; … }`), because `var()` does not work inside `@media`.

No mixin that only holds values: write the values on the class and override them where they change (next section). A
mixin in a component file is for something that does work, such as picking a type step for the card's own sizes
(`card-type` in MemberCard) or joining two media conditions (`card-viewer-phone`).

Never put one component's value in `_tokens.scss`. It holds only the design system and the few lists that components
share without containing each other (`$ranks`, `$metal-ranks`).

## Sizes and screen widths

The screen widths are `$breakpoints` (`_breakpoints.scss`, written from `breakpoints.mjs`): `tablet` 48rem, `desktop`
80rem. Everything is mobile-first:
- the rule itself is the phone;
- `@include bp(tablet) { … }` changes it from the tablet width up, `@include bp(desktop) { … }` from the desktop width up;
- `@include bp(tablet, true) { … }` is only below the tablet width, for what a phone needs and wider screens must not get.

**A component's own look per screen width is written in its own rule, with `bp()`.** No class is named after a
breakpoint for it: saying "from this width" is what `bp()` is for. A variant is a plain class chosen with a prop
(`size="m"` → `.is-m`), and a variant that changes with the screen width says so inside its own rule:

```scss
.member-card {
	--member-card-width: 21.25rem;
	--member-card-avatar: 7.5rem;

	&.is-m {
		--member-card-width: 17rem;
		--member-card-avatar: 6rem;

		@include bp(tablet) {
			--member-card-width: 21.25rem;
			--member-card-avatar: 7.5rem;
		}
	}
}
```

L is the card's own size, so it stands on `.member-card`. `size="m"` gives `.is-m`: M on a phone, so the card fits beside
the margins, and L again from the tablet width up, where there is room. The consumer only picks the variant; when the
card grows is the card's own design.

**The exception: the layout pieces a consumer places per screen width.** Column (`span`), Media and PhotoPlaceholder
(`ratio`) and UserChip (`layout`) are building blocks of a layout. The same Column is 12 wide in one block and 4 in
another, and the same photo is square in one place and wide in the next. So the block that places them must name a value
per screen width. They take a responsive prop (`src/lib/responsive.ts`): one value, or `{ default, tablet, desktop }`,
where `default` is the phone and each value holds from that width up. `buildResponsiveClasses('is', span)` turns
`{ default: 12, desktop: 6 }` into `is-12 is-6-desktop`, and their stylesheet makes those classes with a loop over
`$breakpoints` inside `bp()` (`Column.scss`, the `media-ratios` mixin). Only these layout pieces do that. A component's own
size or look per screen width never does.

**A component that holds another one** passes the variant (`size="l"`) and never reads its numbers. If it must make room
for it, it holds it in its flow and takes its room from it: the stage of CardViewer is a flex box with the card
in it, so the stage is as wide as the card plus its margin, whatever size the card has.

## Why deep
- You see where an element is, so the reason it is targeted is visible without opening the TSX.
- A rule applies only in its place. A class name used elsewhere cannot pick up the rule by accident.

## The traps

**Specificity.** Deeper means more classes, and more classes means a stronger selector. Moving a rule deeper can make it
win where it used to lose (or the other way round), with no error message.
- **Root modifiers**: solve them with rule 4.
- **A consumer that styles another component's insides** (`.footer .media-asset`). If Media's own rule gets deeper than
  the consumer's, the consumer loses.
  - Best: a consumer styles another component only through the class it passes to that component's root (`className`).
  - Where it must reach inside, nest the consumer's path down to that part, so it has at least as many classes as the
    component's own rule. Its stylesheet loads later, so on equal strength it wins.
- **Later rules that won by order.** Two rules with the same strength: the later one wins. Nesting one of them deeper
  ends that. Check every property that two rules both set.

**Portals.** Base UI renders popups (Menu, Select, Modal, Tooltip, toasts) in a portal at the end of `<body>`, outside the
component's root. Nest those parts under the popup's own root class, as the DOM really is, not as the JSX reads.

**The same class at two depths.** If one class appears under two different parents, put its rule at their nearest common
ancestor. Do not copy it.

**Two classes that share a style.** Two classes at the same depth, under the same parent, may share one rule
(`.card-viewer-name, .card-viewer-handle { … }` inside the text). Two different classes under different
parents never do: each goes under its own parent, also when that repeats a declaration (`.member-card-favorite-title`
under the favourite, `.member-card-team-title` under the team line).

## Restructuring a file
1. Open the `.tsx` next to it and write down the tree of the component's own classes (indentation = nesting). Include the
   classes it passes to basics through `className`: they are this component's classes.
2. Move every rule to its node in that tree. Keep the declarations exactly as they are.
3. Apply rule 4 to root modifiers.
4. Prove nothing changed:
   - compare the computed style of every element on the pages that use the component, before and after (a Playwright
     script that walks all elements and compares `getComputedStyle`);
   - compare screenshots;
   - `npm run build` must compile without Sass warnings.

## Example: CardGrid

Markup (own classes only): `card-grid` › `card-grid-head`, `card-grid-card` › (`card-grid-marks` › `card-grid-number` |
`card-grid-icon` | `card-grid-code`), `card-grid-text`, `card-grid-action`.

Flat (before):
```scss
.card-grid {
	.card-grid-card { … }
	.card-grid-marks { … }
	.card-grid-number { … }
	.card-grid-text { … }
}
```

Deep (after):
```scss
.card-grid {
	.card-grid-head { … }

	.card-grid-card {
		…

		.card-grid-marks {
			…

			.card-grid-number { … }
			.card-grid-icon { … }
			.card-grid-code { … }
		}

		.card-grid-text { … }
		.card-grid-action { … }
	}
}
```

## Example: a root modifier on a deep element
```scss
.photo-timeline {
	.photo-timeline-line {
		.photo-timeline-moment {
			.photo-timeline-dot { background-color: $background; }

			&.is-end {
				.photo-timeline-dot { background-color: $action; }
			}
		}
	}
}
```
`.is-end` sits on the moment itself, so it is written on the moment, and its dot rule is one class stronger than the base
dot rule.
