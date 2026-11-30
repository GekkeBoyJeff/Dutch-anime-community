---
name: writing-scss
description: Writes and restructures the SCSS of this project so its nesting follows the component's own markup as deep as it goes, and every rule is targeted for a reason. Use when writing, changing, reviewing or restructuring any .scss file, when a style applies in the wrong place or not at all, or when the user says scss, styling, stylesheet, nesten, genest, diep, selector, specificity, css, "waarom wordt dit getarget".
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
7. Tokens only, no SCSS comments, root class = the component's name, modifiers `is-*`/`has-*` (CLAUDE.md §7).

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
