// What: the shape of a stored page (its blocks and its settings), a version with its own menu bar and footer, which the
// editor also handles as blocks, the type of a loader that fills a content block with data from Supabase, and how such
// a fill is laid over one block.
// Why: the site's build, the preview and the page editor all read and write the same stored page (table page_versions),
// and every content block's loader has the same shape, so they share these types; the build and the preview fill a
// block the same way. The editor shows a page's own menu bar and footer in its list like blocks, and the list of
// changes and the problems check them like blocks.
// Use: import type { PageBlock, PageSettings } from '@/modules/content/lib/pageVersion'; a loader is
// `const loadX: BlockLoader = async (supabase) => { …; return (props) => ({ … }); };`; a block is filled with
// `fillBlock(block, fills[block.block])`; `getBlocksWithOwnParts(draft)`, `toPartBlock('footer', footer)`,
// `isPartId(selectedId)`.

import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Json } from '@/types/database.types';

// One block of a page, as stored: which content block, its props, and whether it is hidden. The id keeps a block
// recognisable between versions. A hidden block stays in the editor but is not on the site.
export type PageBlock = {
	id: string;
	block: string;
	props: { [key: string]: Json | undefined };
	hidden?: boolean;
};

// The settings of the page itself (the gear in the editor), stored on the version and live on approval.
export type PageSettings = {
	title: string;
	path: string;
	description: string;
	shareImagePath: string;
	isVisible: boolean;
	// The address of the menu item that is current on this page ("Actief in het menu"); empty for none.
	activeMenuUrl: string;
};

// Fills one stored block with what was read: the props it gets on top of its stored props. undefined means there is
// nothing to show, and the site leaves the block out.
export type FillBlock = (props: PageBlock['props']) => Record<string, unknown> | undefined;

// Reads what one kind of block shows, once per page, with the build's client (signed out) or the preview's (signed in),
// and returns how to fill each block of that kind.
export type BlockLoader = (supabase: SupabaseClient<Database>) => Promise<FillBlock>;

// One block with what its fill gives laid over its stored props. Without a fill for its kind it stays as stored;
// undefined when the fill gives nothing to show.
export const fillBlock = (block: PageBlock, fill: FillBlock | undefined): PageBlock | undefined => {
	if (!fill) {
		return block;
	}

	const data = fill(block.props);

	if (!data) {
		return undefined;
	}

	return {
		...block,
		// The stored props are JSON; what a loader gives is the block's own props, which are JSON as well.
		props: {
			...block.props,
			...data,
		} as PageBlock['props'],
	};
};

// The menu bar or the footer of a page, by the id the editor knows it by.
export type PartId = 'navigation' | 'footer';

// Whether an id is that of the menu bar or the footer rather than of a block.
export const isPartId = (id?: string): id is PartId => id === 'navigation' || id === 'footer';

// The menu bar or the footer as a block, for the list, the fields, the preview and the list of changes.
export const toPartBlock = (id: PartId, props: PageBlock['props']): PageBlock => ({
	id,
	block: id === 'navigation' ? 'Navigation' : 'Footer',
	props,
});

// A version of a page as it is compared and checked: its blocks, its settings, and its own menu bar and footer (none
// when it follows Home's).
export type PageContent = {
	blocks: PageBlock[];
	settings: PageSettings;
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
};

// The blocks of a version with its own menu bar on top and its own footer below, so they are compared and checked like
// blocks: making one is "erbij".
export const getBlocksWithOwnParts = (content: PageContent): PageBlock[] => [
	...(content.navigation ? [toPartBlock('navigation', content.navigation)] : []),
	...content.blocks,
	...(content.footer ? [toPartBlock('footer', content.footer)] : []),
];
