'use client';

// 'use client' makes this page also run in the browser: it loads your sign-ups there, with your session.

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { eventsQuery, toEventListItem } from '@/lib/loadEvents';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventList from '@/materials/dashboard/EventList/EventList';

import '../events.scss';
import './signups.scss';

// "Evenementen › Mijn aanmeldingen", at /dashboard/evenementen/aanmeldingen/: the events you signed up for or wait
// for, per month, then the ones you went to.

const SignupsPage = () => {
	const { own } = useDashboard();
	const events = useQuery(eventsQuery(own.id));

	return (
		<div className="signups">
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
								<section className="signups-coming">
									<Title
										value="Komend"
										size={4}
										element="h2"
									/>
									<EventList
										items={coming.map((loaded) => toEventListItem(loaded, true))}
										className="signups-timeline"
									/>
									<EventList
										layout="rows"
										items={coming.map((loaded) => toEventListItem(loaded, true))}
										className="signups-rows"
									/>
								</section>
							)}

							{ownEvents.length === 0 && (
								<EmptyState
									amelia="waving"
									title="Nog nergens aangemeld"
									text="Kijk in het overzicht wat er komt."
									action={{
										value: 'Naar het overzicht',
										url: '/dashboard/evenementen/',
										variant: 'outline',
									}}
								/>
							)}

							{past.length > 0 && (
								<section className="events-past">
									<div className="events-past-head">
										<Title
											value="Geweest"
											size={4}
											element="h2"
										/>
									</div>
									<EventList
										layout="rows"
										items={past.map((loaded) => toEventListItem(loaded, true))}
									/>
								</section>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default SignupsPage;
