'use client';

// LogoRows is the "Logo’s" block: a section head, and under it the logos of a list of organisations, such as the cons DAC
// goes to, sliding past from edge to edge in two rows that move the opposite way, or in one row. Each logo is as heavy as
// the next, and one without a logo shows its name. A button under the rows stops them and sets them going again.

// 'use client' makes this block also run in the browser: whether the rows stand still is state there.
import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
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
	// How many rows the logos slide in: 2, or 1 so the page stays short (Home). With fewer than six logos they always
	// stand in one row (see MIN_ITEMS_FOR_TWO_ROWS). Defaults to 2.
	rows?: 1 | 2;
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
};

// Below this many logos two rows would each hold the same two or three logos over and over, so they stay in one row.
// The editor says so under "Rijen".
const MIN_ITEMS_FOR_TWO_ROWS = 6;

// Seconds for one logo to pass; each row's speed follows from how many logos it holds.
const SECONDS_PER_ITEM = 8;

// The logos per row: one row, or two that share them out in turn (the first, third, fifth logo in the top row), so
// both rows are mixed and equally long.
const splitIntoRows = (items: MarqueeItem[], rows: 1 | 2): MarqueeItem[][] => {
	if (rows === 1 || items.length < MIN_ITEMS_FOR_TWO_ROWS) {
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
	rows = 2,
	colorset = 'white',
}: LogoRowsProps) => {
	const [isPaused, setIsPaused] = useState(false);

	const logos: MarqueeItem[] = items.map((item) => ({
		value: item.name,
		media: item.media,
	}));
	const logosPerRow = splitIntoRows(logos, rows);

	const handleTogglePause = () => {
		setIsPaused(!isPaused);
	};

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

			{logos.length > 0 && (
				<>
					{/* The rows run from edge to edge of the section, wider than the page's columns, so they stand outside
					    the Container and its Columns. */}
					<div className="logo-rows-logos">
						{logosPerRow.map((rowLogos, index) => (
							<MarqueeTicker
								// The rows never change order, so their place is their key.
								key={index}
								items={rowLogos}
								variant="plain"
								speed={rowLogos.length * SECONDS_PER_ITEM}
								direction={index % 2 === 0 ? 'left' : 'right'}
								isPaused={isPaused}
							/>
						))}
					</div>
					<Container>
						<Button
							variant="secondary"
							size="small"
							icon={isPaused ? 'play' : 'pause'}
							ariaLabel={isPaused ? 'Logo’s weer laten bewegen' : 'Logo’s stilzetten'}
							onClick={handleTogglePause}
							className="logo-rows-pause"
						/>
					</Container>
				</>
			)}
		</Section>
	);
};

export default LogoRows;
