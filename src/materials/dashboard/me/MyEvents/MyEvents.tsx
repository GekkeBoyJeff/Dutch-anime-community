import { useQuery } from '@tanstack/react-query';

import { ownEventsQuery } from '@/data/me/ownEvents';
import { useDashboard } from '@/hooks/useDashboard';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import EventList from '@/materials/dashboard/EventList/EventList';


// "Je evenementen" on "Jij › Overzicht": the coming events you signed up for or wait for, as short rows, with a link
// to the agenda ("Evenementen › Overzicht"). It loads them itself, beside the card the page loads, and shows nothing
// in the card while they load.

const MyEvents = () => {
	const { own } = useDashboard();
	const events = useQuery(ownEventsQuery(own.id));
	const items = events.data;

	return (
		<Card
			className="my-events"
			title="Je evenementen"
			link={{
				value: 'Agenda',
				url: '/dashboard/evenementen/',
			}}
		>
			{items === undefined && events.isError && (
				<InlineError
					text="Je evenementen zijn niet geladen."
					onRetry={() => events.refetch()}
				/>
			)}
			{items && items.length === 0 && <p className="body is-small">Je hebt je nog nergens voor aangemeld.</p>}
			{items && items.length > 0 && (
				<EventList
					layout="rows"
					items={items}
				/>
			)}
		</Card>
	);
};

export default MyEvents;
