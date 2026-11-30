'use client';

// 'use client' makes this component also run in the browser: it loads your events there, with your session.

import { useEffect, useState } from 'react';

import { loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Link from '@/materials/basics/Link/Link';
import Card from '@/materials/components/Card/Card';
import EventList from '@/materials/dashboard/EventList/EventList';
import InlineError from '@/materials/dashboard/InlineError/InlineError';

import './MyEvents.scss';

// "Je evenementen" on "Jij › Overzicht": the coming events you signed up for or wait for, as short rows, with a link
// to the agenda ("Evenementen › Overzicht"). The events come from the same loader as the pages of "Evenementen", so
// the lines read the same ("Je bent aangemeld", "Wachtlijst · plek 3").

const MyEvents = () => {
	const [events, setEvents] = useState<LoadedEvent[]>();
	const [hasFailed, setHasFailed] = useState(false);

	useEffect(() => {
		loadEvents()
			.then((loaded) => setEvents(loaded.filter((event) => event.ownStatus !== undefined && !event.isPast)))
			.catch(() => setHasFailed(true));
	}, []);

	return (
		<Card
			className="my-events"
			header={(
				<div className="my-events-head">
					<p className="title is-h4">Je evenementen</p>
					<Link
						value="Agenda"
						url="/dashboard/evenementen/"
						icon="arrow-right"
					/>
				</div>
			)}
		>
			{hasFailed && <InlineError text="Je evenementen zijn niet geladen." />}
			{events && events.length === 0 && <p className="body is-small">Je hebt je nog nergens voor aangemeld.</p>}
			{events && events.length > 0 && (
				<EventList
					layout="rows"
					items={events.map((loaded) => toEventListItem(loaded, true))}
				/>
			)}
		</Card>
	);
};

export default MyEvents;
