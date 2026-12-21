// PageHeader is the "Paginakop" block: the head of an info page in words (the word from the menu, a one-sentence title and
// an intro) and, on "Op de con", the next con in a card under it. Without a title only the card stands there, as a strip
// under the head on a photo (Hero) above it.

import { classNames } from '@/lib/classNames';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import NextConCard from '@/materials/components/NextConCard/NextConCard';
import type { NextConCardProps } from '@/materials/components/NextConCard/NextConCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type PageHeaderProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the page (see SectionHeadProps): the word from the menu ('Op de con'), one sentence with a full stop
	// ('Kom langs op de con.'), an intro on columns 9–12 from the desktop up, and maybe one button under it,
	// for a page that leads somewhere at once. Without a title only the next con stands there. Defaults to none.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// The next con in a card under the words (Op de con). Leave it out for none.
	nextCon?: NextConCardProps;
};

const PageHeader = ({
	colorset = 'white',
	heading,
	level = 1,
	nextCon,
}: PageHeaderProps) => {
	// A head with the next con gets more space above and below than one with only words.
	const hasNextCon = Boolean(nextCon?.title);
	const hasHeading = Boolean(heading?.title);

	return (
		<Section
			element="header"
			colorset={colorset}
			size={hasNextCon ? 'm' : 's'}
			className={classNames('page-header', !hasHeading && 'is-next-con-only')}
		>
			<Container>
				{heading && hasHeading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}
				{nextCon && hasNextCon && (
					<NextConCard {...nextCon} />
				)}
			</Container>
		</Section>
	);
};

export default PageHeader;
