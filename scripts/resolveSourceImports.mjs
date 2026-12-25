// What: teaches Node the `@/…` paths of the project (`@/` is src/), so a script can load a file of src that imports
// another file the way every file of the project does.
// Why: Node knows no `@/`; the build does, through jsconfig.json. A schema imports another schema with it, and may
// take a list from the plain file beside its component (Icon.schema.js the names of the icons from icons.js).
// Use: resolveSourceImports(), once, before the first import() of a file in src (checkShapes.mjs, writeShapeTypes.mjs).

import { existsSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCE_FOLDER = resolve('src');

export const resolveSourceImports = () => {
	registerHooks({
		resolve: (specifier, context, nextResolve) => {
			if (specifier.startsWith('@/')) {
				const base = join(SOURCE_FOLDER, specifier.slice(2));
				const path = ['', '.js'].map((extension) => `${base}${extension}`).find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
	
				if (path) {
					return nextResolve(pathToFileURL(path).href, context);
				}
			}
	
			return nextResolve(specifier, context);
		},
	});
};
