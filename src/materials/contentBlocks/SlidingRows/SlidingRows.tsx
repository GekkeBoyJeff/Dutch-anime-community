'use client';

// SlidingRows is the "Schuivende rijen" block: a section head, and under it a list of names, such as the cons DAC goes
// to, sliding past from edge to edge in two rows that move the opposite way, or in one row. A name with a logo shows the
// logo, as heavy as the logos beside it. A button under the rows stops them and sets them going again.

// 'use client' makes this block also run in the browser: whether the rows stand still is state there.
import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Container from '@/materials/basics/Container/Container';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import SlidingRow from '@/materials/components/SlidingRow/SlidingRow';
import type { SlidingItem } from '@/materials/components/SlidingRow/SlidingRow';

// One name in the rows, such as a con, with its logo when there is one.
export type SlidingRowsItem = {
	// The name: 'Dutch Comic Con'. It shows while there is no logo, and a screen reader reads it for the logo.
	name: string;
	// The logo, shown instead of the name. Defaults to none: the name.
	media?: MediaProps;
};

export type SlidingRowsProps = {
	// The section head: label, title, intro and a link under it ('Hier waren we.', 'Voor cons en partners').
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The names, in their order. Defaults to none.
	items?: SlidingRowsItem[];
	// How many rows the names slide in: 2, or 1 so the page stays short (Home). With fewer than six names they always
	// stand in one row (see MIN_ITEMS_FOR_TWO_ROWS). Defaults to 2.
	rows?: 1 | 2;
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
};

// Below this many names two rows would each hold the same two or three over and over, so they stay in one row. The
// editor says so under "Rijen".
const MIN_ITEMS_FOR_TWO_ROWS = 6;

// The names per row: one row, or two that share them out in turn (the first, third, fifth name in the top row), so
// both rows are mixed and equally long.
const splitIntoRows = (items: SlidingItem[], rows: 1 | 2): SlidingItem[][] => {
	if (rows === 1 || items.length < MIN_ITEMS_FOR_TWO_ROWS) {
		return [items];
	}

	const topRow = items.filter((_, index) => index % 2 === 0);
	const bottomRow = items.filter((_, index) => index % 2 === 1);

	return [topRow, bottomRow];
};

const SlidingRows = ({
	heading,
	level = 2,
	items = [],
	rows = 2,
	colorset = 'white',
}: SlidingRowsProps) => {
	const [isPaused, setIsPaused] = useState(false);

	const slidingItems: SlidingItem[] = items.map((item) => ({
		value: item.name,
		media: item.media,
	}));
	const itemsPerRow = splitIntoRows(slidingItems, rows);

	const handleTogglePause = () => {
		setIsPaused(!isPaused);
	};

	return (
		<Section
			colorset={colorset}
			className="sliding-rows"
		>
			{heading && (
				<Container>
					<SectionHead
						{...heading}
						level={level}
						className="sliding-rows-head"
					/>
				</Container>
			)}

			{slidingItems.length > 0 && (
				<>
					{/* The rows run from edge to edge of the section, wider than the page's columns, so they stand outside
					    the Container and its Columns. */}
					<div className="sliding-rows-names">
						{itemsPerRow.map((rowItems, index) => (
							<SlidingRow
								// The rows never change order, so their place is their key.
								key={index}
								items={rowItems}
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
							ariaLabel={isPaused ? 'Rijen weer laten bewegen' : 'Rijen stilzetten'}
							onClick={handleTogglePause}
							className="sliding-rows-pause"
						/>
					</Container>
				</>
			)}
		</Section>
	);
};

export default SlidingRows;
