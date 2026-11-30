// CellGrid is the "Cellen" block: a grid of cells, each with a name and a line, such as the cons DAC was at, and a last
// cell for organisers that leads to "Voor cons en partners".

import { classNames } from '@/lib/classNames';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One con DAC was at.
export type CellGridItem = {
	// The name of the con: 'Dutch Comic Con'.
	name: string;
	// What DAC does there: 'Stand en DAC Meet', 'Events in de zaal', 'Meetup'.
	line?: string;
};

export type CellGridProps = {
	// The section head: label, title and intro ('Hier waren we.').
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The cons, in their order. Defaults to none.
	items?: CellGridItem[];
	// grid: four in a row (Over DAC, Partners); strip: all in one row on a desktop (Home). Defaults to grid.
	layout?: 'grid' | 'strip';
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
};

const CellGrid = ({
	heading,
	level = 2,
	items = [],
	layout = 'grid',
	colorset = 'white',
}: CellGridProps) => {
	return (
		<Section
			colorset={colorset}
			className={classNames('cell-grid', `is-${layout}`)}
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="cell-grid-head"
					/>
				)}

				{/* A list, so a screen reader says how many cons there are. The cells wrap with flex instead of Columns,
				because the strip's row of eight does not fit the twelve columns of the grid. */}
				<ul className="cell-grid-cells">
					{items.map((con) => (
						<li
							key={con.name}
							className="cell-grid-cell"
						>
							<span className="cell-grid-name">{con.name}</span>
							{con.line && <span className="body is-small cell-grid-line">{con.line}</span>}
						</li>
					))}
					<li className="cell-grid-cell is-organiser">
						<span className="body is-small cell-grid-line">Organiseer je een con?</span>
						<Link
							value="Voor cons en partners"
							url="/partners"
							icon="arrow-right"
						/>
					</li>
				</ul>
			</Container>
		</Section>
	);
};

export default CellGrid;
