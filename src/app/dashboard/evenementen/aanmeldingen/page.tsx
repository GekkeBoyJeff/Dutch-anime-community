'use client';

// 'use client' makes this page also run in the browser: it loads your sign-ups there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EventList from '@/materials/dashboard/EventList/EventList';

import '../evenementen.scss';
import './aanmeldingen.scss';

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
		<div className="aanmeldingen">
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

			{coming.length > 0 && (
				<section className="my-signups-coming">
					<Title
						value="Komend"
						size={4}
						element="h2"
					/>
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
		</div>
	);
};

export default SignupsPage;
