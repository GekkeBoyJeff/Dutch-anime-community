// The Sass settings that Next.js (next.config.mjs) and Storybook (.storybook/main.js) share, so a
// component stylesheet compiles the same way in both.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { breakpoints } from './src/design-system/breakpoints.mjs';

const designSystemDir = join(dirname(fileURLToPath(import.meta.url)), 'src/design-system');

// Lets a stylesheet write `@use "tokens"` instead of a relative path to src/design-system.
export const SCSS_LOAD_PATHS = [designSystemDir];

// Put in front of every .scss file: the tokens (spacing(), type(), colours) and the interaction mixins.
export const SCSS_PRELUDE = '@use "tokens" as *;\n@use "interactions" as *;';

// The screen widths live once, in breakpoints.mjs, because TypeScript needs them too. Sass cannot
// import a JavaScript file, so this writes them into _breakpoints.scss (gitignored) every time the
// config loads.
const entries = Object.entries(breakpoints)
	.map(([name, value]) => `\t${name}: ${value},`)
	.join('\n');

writeFileSync(
	join(designSystemDir, '_breakpoints.scss'),
	`// Written by styles.config.mjs from breakpoints.mjs. Do not edit.\n$breakpoints: (\n${entries}\n);\n`,
);
