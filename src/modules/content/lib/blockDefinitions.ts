// What: the page editor's knowledge of blocks: for every block a page can hold, its name ("Zo zijn we gegroeid"), its
// group in "Blok toevoegen" and its fields in groups ("Kop", "Vlak"), the menu bar and the footer around the blocks
// included.
// Why: a page is stored as a list of blocks with their props (table page_versions). Each content block describes its
// fields in its own <Name>.editor.ts, listed in contentBlocks.ts; the menu bar and the footer around the blocks are
// edited with the same fields. The list, the fields, the preview and the dialogs of the editor all read the blocks
// through here.
// Use: const definition = getBlockDefinition(block);

import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import { footerEditor } from '@/materials/structures/Footer/Footer.editor';
import { navigationEditor } from '@/materials/structures/Navigation/Navigation.editor';
import type { BlockEditor, BlockField, FieldSection } from '@/modules/content/lib/blockEditor';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

// The parts around the blocks of every page: the menu bar and the footer, Home's or a page's own. They are no blocks of
// the page: "Blok toevoegen" leaves them out, and they have no colour of their own.
export const SITE_PARTS: Record<string, BlockEditor> = {
	Navigation: navigationEditor,
	Footer: footerEditor,
};

// The group "Vlak" that every block has, the same for all: the colour set of its section, one of the five. It stands
// last in every block.
const COLORSET_FIELD_SECTION: FieldSection = {
	title: 'Vlak',
	text: 'De kleur van de tegel. Twee keer dezelfde kleur naast elkaar kan niet.',
	fields: [{
		kind: 'colorset',
		path: 'colorset',
	}],
};

// Everything the editor knows about each kind of block: the content blocks with the group "Vlak" last, then the parts of
// the site, which have no colour set of their own.
export const BLOCKS: Record<string, BlockEditor> = {};

for (const [name, block] of Object.entries(CONTENT_BLOCKS)) {
	BLOCKS[name] = {
		...block.editor,
		sections: [
			...block.editor.sections,
			{
				...COLORSET_FIELD_SECTION,
				text: block.editor.colorsetText ?? COLORSET_FIELD_SECTION.text,
			},
		],
	};
}

for (const [name, editor] of Object.entries(SITE_PARTS)) {
	BLOCKS[name] = editor;
}

// The definition of a block, or a plain one for a block the editor does not know (it still shows in the list).
export const getBlockDefinition = (block: PageBlock): BlockEditor => BLOCKS[block.block] ?? {
	label: block.block,
	sections: [],
};

// Every field of a block, the fields of its groups one after the other.
export const getAllFields = (definition: BlockEditor): BlockField[] => definition.sections.flatMap((section) => section.fields);
