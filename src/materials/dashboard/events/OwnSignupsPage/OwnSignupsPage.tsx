'use client';

// OwnSignupsPage is "Evenementen › Mijn aanmeldingen", at /dashboard/evenementen/aanmeldingen/: the events you signed
// up for or wait for, per month, then the ones you went to; without any, a cream card that leads to the overview.

import { useQuery } from '@tanstack/react-query';

import { eventsQuery, toEventListItem } from '@/data/events/events';
import { useDashboard } from '@/hooks/useDashboard';
import { EVENTS_URL } from '@/lib/events/buildEventUrls';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventList from '@/materials/dashboard/EventList/EventList';
import PastEventList from '@/materials/dashboard/events/PastEventList/PastEventList';

const OwnSignupsPage = () => {
	const { own } = useDashboard();
	const events = useQuery(eventsQuery(own.id));

	return (
		<div className="own-signups">
			<DashboardPage
				isOwn
				query={events}
				failedText="Je aanmeldingen zijn niet geladen."
			>
				{(loadedEvents) => {
					const ownEvents = loadedEvents.filter((loaded) => loaded.ownStatus !== undefined);
					const coming = ownEvents.filter((loaded) => !loaded.isPast);
					const past = ownEvents.filter((loaded) => loaded.isPast && loaded.ownStatus === 'signed_up').toReversed();

					return (
						<>
							{coming.length > 0 && (
								<section className="own-signups-coming">
									<Title
										value="Komend"
										size={4}
										element="h2"
									/>
									<EventList items={coming.map((loaded) => toEventListItem(loaded, true))} />
									<EventList
										layout="rows"
										items={coming.map((loaded) => toEventListItem(loaded, true))}
									/>
								</section>
							)}

							{ownEvents.length === 0 && (
								<Card variant="filled">
									<EmptyState
										amelia="waving"
										title="Je bent nog nergens voor aangemeld"
										text="Meld je aan voor een meetup of watchparty, dan staat hij hier en bovenaan Start."
										action={{
											value: 'Naar het overzicht',
											url: EVENTS_URL,
											variant: 'tertiary',
										}}
									/>
								</Card>
							)}

							{past.length > 0 && <PastEventList items={past.map((loaded) => toEventListItem(loaded, true))} />}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default OwnSignupsPage;
