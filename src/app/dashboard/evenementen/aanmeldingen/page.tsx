'use client';

// 'use client' makes this page also run in the browser: it loads your sign-ups there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EventList from '@/materials/dashboard/EventList/EventList';

import '../evenementen.scss';

// "Evenementen › Mijn aanmeldingen", at /dashboard/evenementen/aanmeldingen/: the events you signed up for or wait
// for, per month, then the ones you went to.

const SignupsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [events, setEvents] = useState<LoadedEvent[]>();
	const [hasFailed, setHasFailed] = useState(false);

	const showEvents = useCallback(() => {
		loadEvents()
			.then((loaded) => setEvents(loaded.filter((event) => event.ownStatus !== undefined)))
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showEvents();
	}, [showEvents]);

	const handleRetry = () => {
		setHasFailed(false);
		showEvents();
	};

	const coming = (events ?? []).filter((loaded) => !loaded.isPast);
	const past = (events ?? []).filter((loaded) => loaded.isPast && loaded.ownStatus === 'signed_up').toReversed();

	return (
		<>
			{/* The viewer's own sign-ups, so no "Alleen lezen", also for a member who only reads "Evenementen". */}
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				isOwn
			/>

			{hasFailed && (
				<InlineError
					text="Je aanmeldingen zijn niet geladen."
					onRetry={handleRetry}
				/>
			)}

			{/* On a computer the coming events stand per month; on a phone as one short list under "Komend". Both lists
			    are on the page, and evenementen.scss shows only the one that fits the width. */}
			{coming.length > 0 && (
				<section className="my-signups-coming">
					<h2 className="title is-h4 my-signups-heading">Komend</h2>
					<EventList
						items={coming.map((loaded) => toEventListItem(loaded, true))}
						className="my-signups-timeline"
					/>
					<EventList
						layout="rows"
						items={coming.map((loaded) => toEventListItem(loaded, true))}
						className="my-signups-rows"
					/>
				</section>
			)}

			{events && events.length === 0 && (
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
				<section className="events-overview-past">
					<div className="events-overview-past-head">
						<h2 className="title is-h4">Geweest</h2>
					</div>
					<EventList
						layout="rows"
						items={past.map((loaded) => toEventListItem(loaded, true))}
					/>
				</section>
			)}
		</>
	);
};

export default SignupsPage;
