import { EVENTS_URL, OWN_SIGNUPS_URL } from '@/lib/urls/buildEventUrls';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Swiper from '@/materials/components/Swiper/Swiper';
import EventCard from '@/modules/events/components/EventCard/EventCard';
import type { EventCardProps } from '@/modules/events/components/EventCard/EventCard';

export type PlannedEventsProps = {
	// The coming events: a member's own first, then by date; the event team's by date.
	items: EventCardProps[];
};

/**
 * PlannedEvents is "Op de planning" on Start, on the page colour under the greeting: the coming events as cards in a
 * row you swipe or step through, with "Alles" to every event, or, with nothing planned, one card that says a
 * notification follows and leads to the events the member went to.
 */
const PlannedEvents = ({ items }: PlannedEventsProps) => (
	<section className="planned-events">
		{items.length > 0 ? (
			<Swiper
				title="Op de planning"
				link={{
					value: 'Alles',
					url: EVENTS_URL,
				}}
			>
				{items.map((item) => (
					<EventCard
						key={item.url}
						{...item}
						variant="full-bleed"
					/>
				))}
			</Swiper>
		) : (
			<>
				<Title
					value="Op de planning"
					size="part"
					element="h2"
				/>
				<Card>
					<EmptyState
						amelia="peeking"
						title="Er staat nu niets op de planning"
						text="Zodra er een nieuw event is, krijg je een melding."
						action={{
							value: 'Bekijk wat er geweest is',
							url: OWN_SIGNUPS_URL,
							variant: 'outline',
						}}
					/>
				</Card>
			</>
		)}
	</section>
);

export default PlannedEvents;
