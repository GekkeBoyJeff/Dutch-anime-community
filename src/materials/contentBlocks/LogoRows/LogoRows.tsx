// LogoRows is the "Logo’s" block: a section head, and under it the logos of a list of organisations, such as the cons DAC
// goes to, sliding past from edge to edge in two rows that move the opposite way, or in one row on Home. Each logo is as
// heavy as the next, and one without a logo shows its name.

import Container from '@/materials/basics/Container/Container';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import MarqueeTicker from '@/materials/components/MarqueeTicker/MarqueeTicker';
import type { MarqueeItem } from '@/materials/components/MarqueeTicker/MarqueeTicker';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One organisation with its logo.
export type LogoRowsItem = {
	// The name: 'Dutch Comic Con'. It shows while there is no logo, and a screen reader reads it for the logo.
	name: string;
	// The logo. Defaults to none: the name.
	media?: MediaProps;
};

export type LogoRowsProps = {
	// The section head: label, title, intro and a link under it ('Hier waren we.', 'Voor cons en partners').
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The organisations, in their order. Defaults to none.
	items?: LogoRowsItem[];
	// grid: two rows (Over DAC); strip: one row, so the page stays short (Home). Defaults to grid.
	layout?: 'grid' | 'strip';
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
};

// Below this many logos two rows would each hold the same few logos over and over, so they stay in one row.
const MIN_ITEMS_FOR_TWO_ROWS = 6;

// Seconds for one logo to pass; each row's speed follows from how many logos it holds.
const SECONDS_PER_ITEM = 8;

// The logos per row: one row, or two that share them out in turn (the first, third, fifth logo in the top row), so
// both rows are mixed and equally long.
const splitIntoRows = (items: MarqueeItem[], layout: LogoRowsProps['layout']): MarqueeItem[][] => {
	if (layout === 'strip' || items.length < MIN_ITEMS_FOR_TWO_ROWS) {
		return [items];
	}

	const topRow = items.filter((_, index) => index % 2 === 0);
	const bottomRow = items.filter((_, index) => index % 2 === 1);

	return [topRow, bottomRow];
};

const LogoRows = ({
	heading,
	level = 2,
	items = [],
	layout = 'grid',
	colorset = 'white',
}: LogoRowsProps) => {
	const logos: MarqueeItem[] = items.map((item) => ({
		label: item.name,
		media: item.media,
	}));
	const rows = splitIntoRows(logos, layout);

	return (
		<Section
			colorset={colorset}
			className="logo-rows"
		>
			{heading && (
				<Container>
					<SectionHead
						{...heading}
						level={level}
						className="logo-rows-head"
					/>
				</Container>
			)}

			{/* The rows run from edge to edge of the section, wider than the page's columns, so they stand outside the
			    Container and its Columns. */}
			{logos.length > 0 && (
				<div className="logo-rows-logos">
					{rows.map((row, index) => (
						<MarqueeTicker
							key={index}
							items={row}
							variant="plain"
							speed={row.length * SECONDS_PER_ITEM}
							direction={index % 2 === 0 ? 'left' : 'right'}
							ariaLabel="Logo’s"
						/>
					))}
				</div>
			)}
		</Section>
	);
};

export default LogoRows;
