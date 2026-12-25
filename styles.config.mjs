// The Sass settings that Next.js (next.config.mjs) and Storybook (.storybook/main.js) share, so a
// component stylesheet compiles the same way in both.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { breakpoints } from './src/design-system/breakpoints.mjs';

// Lets a stylesheet write `@use "tokens"` instead of a relative path to src/design-system.
export const SCSS_LOAD_PATHS = [join(dirname(fileURLToPath(import.meta.url)), 'src/design-system')];

// The screen widths live once, in breakpoints.mjs, because TypeScript needs them too. Sass cannot import a JavaScript
// file, so the prelude hands them to the tokens as their Sass map $breakpoints (`@use "tokens" with`).
const scssBreakpoints = Object.entries(breakpoints)
	.map(([name, value]) => `${name}: ${value}`)
	.join(', ');

// Put in front of every stylesheet that code imports (the two lists, a route, a story): the tokens (spacing(), type(),
// colours, bp() with the screen widths) and the interaction mixins. A partial that a stylesheet loads with `@use` does
// not get it, so it writes its own `@use "tokens" as *;`.
export const SCSS_PRELUDE = `@use "tokens" as * with ($breakpoints: (${scssBreakpoints}));\n@use "interactions" as *;`;
