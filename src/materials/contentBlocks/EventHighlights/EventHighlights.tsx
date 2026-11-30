'use client';

// EventHighlights is the "Uitgelichte evenementen" block: what happens next at DAC, as on Home: the next meetup large,
// the events after it as cards, the evenings of every week and a link to the whole agenda.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';
import Pill from '@/materials/basics/Pill/Pill';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import EventCard from '@/materials/components/EventCard/EventCard';
import type { EventCardProps } from '@/materials/components/EventCard/EventCard';
import FeaturedEvent from '@/materials/components/FeaturedEvent/FeaturedEvent';
import type { FeaturedEventProps } from '@/materials/components/FeaturedEvent/FeaturedEvent';
import List from '@/materials/components/List/List';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadLink, SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The kinds of event the filters choose between.
export type EventHighlightsKind = 'online' | 'meetup' | 'con' | 'creative';

// One filter above the agenda. A filter without a kind shows everything ("Alles").
export type EventHighlightsFilter = {
	// The text on the pill, e.g. "Meetups".
	value: string;
	// Which kind of event it shows. Leave it out for the filter that shows all of them.
	kind?: EventHighlightsKind;
};

// The next meetup, shown large, and the kind of event it is, so a filter can hide it.
export type EventHighlightsFeatured = FeaturedEventProps & {
	// Which kind of event it is, for the filters.
	kind?: EventHighlightsKind;
};

// One event card, and the kind of event it is, so a filter can hide it.
export type EventHighlightsItem = EventCardProps & {
	// Which kind of event it is, for the filters.
	kind?: EventHighlightsKind;
};

export type EventHighlightsProps = {
	// The section head: the label, the title and the intro.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The filter pills, in order. The first one is chosen when the page opens. Defaults to none.
	filters?: EventHighlightsFilter[];
	// The next meetup, large, above the cards. loadEventHighlights fills it from Evenementen.
	featured?: EventHighlightsFeatured;
	// The events after it, as cards: three in a row on a desktop, two on a tablet, one under the other on a phone.
	items?: EventHighlightsItem[];
	// The small title above the evenings that happen every week, e.g. "Elke week".
	weeklyTitle?: string;
	// The evenings that happen every week, side by side on a desktop.
	weekly?: ListItemProps[];
	// The link under everything to the whole agenda, e.g. "Hele agenda".
	action?: SectionHeadLink;
	// The section's colour: White ('white') where the section above is Paper. Defaults to Paper ('light').
	colorset?: Colorset;
};

const EventHighlights = ({
	heading,
	level = 2,
	filters = [],
	featured,
	items = [],
	weeklyTitle,
	weekly = [],
	action,
	colorset = 'light',
}: EventHighlightsProps) => {
	const [activeKind, setActiveKind] = useState<EventHighlightsKind | undefined>(filters[0]?.kind);

	const isShown = (kind: EventHighlightsKind | undefined) => !activeKind || kind === activeKind;
	const visibleEvents = items.filter((event) => isShown(event.kind));
	const isFeaturedShown = featured !== undefined && isShown(featured.kind);
	// A tablet shows the cards two by two. An odd last card would stand alone beside an empty half, so a tablet
	// leaves it out; it is still in the whole agenda.
	const hasLoneLastCard = visibleEvents.length > 1 && visibleEvents.length % 2 === 1;

	const handleFilter = (kind: EventHighlightsKind | undefined) => () => {
		setActiveKind(kind);
	};

	return (
		<Section
			colorset={colorset}
			className="event-highlights"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="event-highlights-head"
					/>
				)}

				{filters.length > 0 && (
					<div className="event-highlights-filters">
						{filters.map((filter) => (
							<Pill
								key={filter.value}
								value={filter.value}
								isActive={filter.kind === activeKind}
								onClick={handleFilter(filter.kind)}
							/>
						))}
					</div>
				)}

				<Columns>
					{featured && isFeaturedShown && (
						<Column span={12}>
							<FeaturedEvent {...featured} />
						</Column>
					)}
					{visibleEvents.map((event, index) => (
						<Column
							key={event.title}
							span={{
								default: 12,
								tablet: 6,
								desktop: 4,
							}}
							className={classNames('event-highlights-event', hasLoneLastCard && index === visibleEvents.length - 1 && 'is-lone')}
						>
							<EventCard {...event} />
						</Column>
					))}
				</Columns>

				{!isFeaturedShown && visibleEvents.length === 0 && (
					<p className="body event-highlights-empty">Nog niets gepland. Kijk in #aankondigingen op Discord wat eraan komt.</p>
				)}

				{weekly.length > 0 && (
					<div className="event-highlights-weekly">
						{weeklyTitle && (
							<p className="body is-caption event-highlights-weekly-title">{weeklyTitle}</p>
						)}
						<List
							items={weekly}
							hasColumns
						/>
					</div>
				)}

				{action && (
					<Link
						value={action.value}
						url={action.url}
						icon="arrow-right"
						className="event-highlights-link"
					/>
				)}
			</Container>
		</Section>
	);
};

export default EventHighlights;
