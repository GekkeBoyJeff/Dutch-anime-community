import type { ComponentType } from 'react';

import type { PageBlock } from '@/lib/content/pageVersion';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';

// A page drawn from its stored blocks: each block becomes its content block with its props. Every page of the site and
// the preview in the page editor draw a page through this, so a page in the editor looks the same as on the site. Each
// block is one Section in the <main> of the site's layout. The first block that is on the page opens it: its title is
// the page's only <h1> (level 1), every other block's title an <h2>. So an editor who moves a block never has to choose.

export type PageBlocksProps = {
	// The blocks in their order on the page, as stored. A block the site does not know is left out.
	items: PageBlock[];
};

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
