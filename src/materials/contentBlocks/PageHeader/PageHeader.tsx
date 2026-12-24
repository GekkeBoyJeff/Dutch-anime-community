import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type PageHeaderProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the page (see SectionHeadProps): the word from the menu ('Contact'), one sentence with a full stop
	// ('Zo bereik je ons.'), an intro on columns 9–12 from the desktop up, and maybe one button under it,
	// for a page that leads somewhere at once.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
};

/**
 * PageHeader is the "Paginakop" block: the head of an info page in words (the word from the menu, a one-sentence title
 * and an intro), on white, as on Contact and Privacy. A head with a photo is the Hero block.
 */
const PageHeader = ({
	colorset = 'white',
	heading,
	level = 1,
}: PageHeaderProps) => {
	return (
		<Section
			element="header"
			colorset={colorset}
			size="s"
			className="page-header"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
				/>
			</Container>
		</Section>
	);
};

export default PageHeader;
