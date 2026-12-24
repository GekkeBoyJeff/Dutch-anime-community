import type { ComponentType } from 'react';

import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

export type PageBlocksProps = {
	// The blocks in their order on the page, as stored. A block the site does not know is left out.
	items: PageBlock[];
};

/**
 * PageBlocks is a page drawn from its stored blocks: each block its content block with its props, the first one on the
 * page opening it with the page's only `<h1>`. Every page of the site and the preview in the page editor draw a page
 * through this, so a page in the editor looks the same as on the site. Each block is one Section in the `<main>` of the
 * site's layout; every block's title after the first is an `<h2>`, so an editor who moves a block never has to choose.
 */
const PageBlocks = ({ items }: PageBlocksProps) => {
	// The preview also shows a hidden block while it is chosen; it is not on the site, so it never opens the page.
	const openingBlock = items.find((block) => !block.hidden && CONTENT_BLOCKS[block.block]);

	return items.map((block) => {
		const Block = CONTENT_BLOCKS[block.block]?.component as ComponentType<Record<string, unknown>> | undefined;

		if (!Block) {
			return null;
		}

		return (
			<Block
				key={block.id}
				{...block.props}
				level={block === openingBlock ? 1 : 2}
			/>
		);
	});
};

export default PageBlocks;
