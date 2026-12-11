// OwnEvents is "Je evenementen" on "Jij › Overzicht": the coming events you signed up for or wait for, as short rows,
// with a link to the agenda ("Evenementen › Overzicht"). It loads them itself, beside the card the page loads, and shows
// nothing in the card while they load.

import { useQuery } from '@tanstack/react-query';

import { ownEventsQuery } from '@/data/me/ownEvents';
import { useDashboard } from '@/hooks/useDashboard';
import { EVENTS_URL } from '@/lib/events/buildEventUrls';
import Card from '@/materials/components/Card/Card';
import EventList from '@/materials/dashboard/EventList/EventList';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

const OwnEvents = () => {
	const { own } = useDashboard();
	const events = useQuery(ownEventsQuery(own.id));

	return (
		<Card
			title="Je evenementen"
			link={{
				value: 'Agenda',
				url: EVENTS_URL,
			}}
		>
			<QueryContent
				query={events}
				failedText="Je evenementen zijn niet geladen."
			>
				{(items) => (
					<>
						{items.length === 0 && <p className="body is-small">Je hebt je nog nergens voor aangemeld.</p>}
						{items.length > 0 && (
							<EventList
								layout="rows"
								items={items}
							/>
						)}
					</>
				)}
			</QueryContent>
		</Card>
	);
};

export default OwnEvents;
