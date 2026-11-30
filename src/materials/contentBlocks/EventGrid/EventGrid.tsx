// EventGrid is the "Evenementen naast elkaar" block: the next few events as cards in a row, under the page of one
// event, so whoever does not go to this one sees what else is coming.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import EventCard from '@/materials/components/EventCard/EventCard';
import type { EventCardProps } from '@/materials/components/EventCard/EventCard';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type EventGridProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The section head above the cards: label, title, intro and the link to the whole agenda.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The next events, three in a row on a desktop. loadEventGrid fills them from Evenementen. Defaults to none.
	items?: EventCardProps[];
};

const EventGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
}: EventGridProps) => {
	return (
		<Section
			colorset={colorset}
			className="event-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="event-grid-head"
					/>
				)}

				<Columns>
					{items.map((item) => (
						<Column
							key={item.title}
							span={{
								default: 12,
								tablet: 6,
								desktop: 4,
							}}
							className="event-grid-item"
						>
							<EventCard {...item} />
						</Column>
					))}
				</Columns>

				{items.length === 0 && (
					<p className="body event-grid-empty">Nog niets anders gepland.</p>
				)}
			</Container>
		</Section>
	);
};

export default EventGrid;
