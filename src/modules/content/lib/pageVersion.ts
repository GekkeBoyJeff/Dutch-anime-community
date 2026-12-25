// What: a version of a page with its own menu bar and footer, which the editor also handles as blocks, and how a
// loader's fill is laid over one block. The shape of a stored page and the type of a loader stand in sitePages.ts.
// Why: the build and the preview fill a block the same way. The editor shows a page's own menu bar and footer in its
// list like blocks, and the list of changes and the problems check them like blocks.
// Use: a block is filled with `fillBlock(block, fills[block.block])`; `getBlocksWithOwnParts(draft)`,
// `toPartBlock('footer', footer)`, `isPartId(selectedId)`.

import type { FillBlock, PageBlock, PageContent } from '@/modules/content/data/sitePages';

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

// The blocks of a version with its own menu bar on top and its own footer below, so they are compared and checked like
// blocks: making one is "erbij".
export const getBlocksWithOwnParts = (content: PageContent): PageBlock[] => [
	...(content.navigation ? [toPartBlock('navigation', content.navigation)] : []),
	...content.blocks,
	...(content.footer ? [toPartBlock('footer', content.footer)] : []),
];
