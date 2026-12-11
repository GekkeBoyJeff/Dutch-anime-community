// EventsCard is a card with the coming events as short rows, each with how many signed up (or the viewer's own place on
// the list), and a link to "Evenementen". The event team's and a member's Start, and the leaders', show it.

import { toEventListItem } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import Card from '@/materials/components/Card/Card';
import type { SectionHeadLink } from '@/materials/components/SectionHead/SectionHead';
import EventList from '@/materials/dashboard/EventList/EventList';

export type EventsCardProps = {
	// The name of the card: "Agenda" for a member, "Komend" for the event team.
	title: string;
	// The link to "Evenementen", in the head of the card.
	link: SectionHeadLink;
	// The events to list, in the order they happen; the card shows the first few.
	items: LoadedEvent[];
};

// How many coming events the card lists; the rest are one click away on "Evenementen".
const LIST_LENGTH = 4;

const EventsCard = ({
	title,
	link,
	items,
}: EventsCardProps) => (
	<Card
		title={title}
		link={link}
	>
		{items.length === 0 && <p className="body is-small">Er staat nu niets in de agenda.</p>}
		{items.length > 0 && (
			<EventList
				layout="rows"
				items={items.slice(0, LIST_LENGTH).map((loaded) => toEventListItem(loaded, false))}
			/>
		)}
	</Card>
);

export default EventsCard;
