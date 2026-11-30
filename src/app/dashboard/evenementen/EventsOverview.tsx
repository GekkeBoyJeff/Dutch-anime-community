'use client';

// 'use client' makes this list also run in the browser: it loads the events there, with the member's session.

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Button from '@/materials/basics/Button/Button';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import EventList from '@/materials/dashboard/EventList/EventList';
import type { EventKind } from '@/materials/dashboard/EventList/EventList';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import DeleteEventDialog from './DeleteEventDialog';

import './evenementen.scss';

// "Evenementen › Overzicht" and "Concepten": what is coming per month as a timeline, then what has been. Everyone reads
// it; with edit access each event gets the ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen") and the header "Nieuw
// evenement". Concepts come back from the database only for the event team, and show with a "Concept" tag.

type EventsOverviewProps = {
	// Shows only the concepts, without filters and without what has been: the page "Concepten". Defaults to false.
	isConceptsOnly?: boolean;
};

type KindFilter = 'all' | EventKind;

// The kinds of event to filter on, above the list.
const FILTERS: {
	value: KindFilter;
	label: string;
}[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'meetup',
		label: 'Meetups',
	},
	{
		value: 'online',
		label: 'Online',
	},
	{
		value: 'con',
		label: 'Cons',
	},
];

// Under "Geweest" only the last few show, until "Alles uit <jaar>" opens the whole year.
const PAST_PREVIEW_COUNT = 3;

const PLAN_URL = '/dashboard/evenementen/plannen/';

const EventsOverview = ({ isConceptsOnly = false }: EventsOverviewProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [events, setEvents] = useState<LoadedEvent[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<KindFilter>('all');
	const [query, setQuery] = useState('');
	const [isAllPastShown, setIsAllPastShown] = useState(false);
	const [eventToDelete, setEventToDelete] = useState<LoadedEvent>();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');

	const showEvents = useCallback(() => {
		loadEvents()
			.then(setEvents)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showEvents();
	}, [showEvents]);

	const handleRetry = () => {
		setHasFailed(false);
		showEvents();
	};

	const handleDeleted = () => {
		setEventToDelete(undefined);
		showEvents();
	};

	// The ⋯ menu of one event. "Dupliceren" opens the form as a new concept, filled in from this event.
	const buildEventActions = (loaded: LoadedEvent) => {
		if (!canEdit) {
			return undefined;
		}

		return [
			{
				label: 'Aanpassen',
				icon: 'edit' as const,
				onClick: () => router.push(`${PLAN_URL}?id=${loaded.event.id}`),
			},
			{
				label: 'Dupliceren',
				icon: 'copy' as const,
				onClick: () => router.push(`${PLAN_URL}?kopie=${loaded.event.id}`),
			},
			{
				label: 'Verwijderen',
				icon: 'trash' as const,
				danger: true,
				onClick: () => setEventToDelete(loaded),
			},
		];
	};

	const all = events ?? [];
	const search = query.trim().toLowerCase();
	const coming = all.filter((loaded) => !loaded.isPast && (!isConceptsOnly || loaded.event.status === 'concept'));
	const matching = coming.filter((loaded) => (filter === 'all' || loaded.event.kind === filter)
		&& loaded.event.name.toLowerCase().includes(search));
	const thisYear = new Date().getFullYear();
	const pastThisYear = all
		.filter((loaded) => loaded.isPast && loaded.event.status === 'published' && loaded.startsAt.getFullYear() === thisYear)
		.toReversed();
	const pastShown = isAllPastShown ? pastThisYear : pastThisYear.slice(0, PAST_PREVIEW_COUNT);

	return (
		<>
			{/* isOwn: a member only reads "Evenementen", but signs up from this list, so it says no "Alleen lezen".
			    isOwn also lets actions show, so "Nieuw evenement" is only handed over with edit access. */}
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={isConceptsOnly ? undefined : 'Evenementen'}
				isOwn
				actions={canEdit
					? [
						{
							value: 'Nieuw evenement',
							icon: 'plus',
							url: PLAN_URL,
						},
					]
					: []}
			/>

			{hasFailed && (
				<InlineError
					text="De evenementen zijn niet geladen."
					onRetry={handleRetry}
				/>
			)}

			{events && !isConceptsOnly && (
				<div className="events-overview-filters">
					<SegmentedControl
						items={FILTERS.map((option) => ({
							...option,
							count: option.value === 'all'
								? coming.length
								: coming.filter((loaded) => loaded.event.kind === option.value).length,
						}))}
						value={filter}
						ariaLabel="Soort evenement"
						onValueChange={setFilter}
					/>
					<TextInput
						type="search"
						size="small"
						icon="search"
						placeholder="Zoek een evenement"
						aria-label="Zoek een evenement"
						value={query}
						onChange={(change) => setQuery(change.target.value)}
						className="events-overview-search"
					/>
				</div>
			)}

			{matching.length > 0 && (
				<EventList items={matching.map((loaded) => toEventListItem(loaded, false, buildEventActions(loaded)))} />
			)}

			{events && matching.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={isConceptsOnly
						? 'Geen concepten. Een evenement dat je als concept bewaart, staat hier.'
						: 'Er staat nu niets in de agenda.'}
				/>
			)}

			{!isConceptsOnly && pastThisYear.length > 0 && (
				<section className="events-overview-past">
					<div className="events-overview-past-head">
						<h2 className="title is-h4">Geweest</h2>
						{pastThisYear.length > PAST_PREVIEW_COUNT && !isAllPastShown && (
							<Button
								variant="outline"
								size="small"
								value={`Alles uit ${thisYear}`}
								icon="arrow-right"
								onClick={() => setIsAllPastShown(true)}
							/>
						)}
					</div>
					<EventList
						layout="rows"
						items={pastShown.map((loaded) => toEventListItem(loaded, false))}
					/>
				</section>
			)}

			<DeleteEventDialog
				event={eventToDelete}
				onClose={() => setEventToDelete(undefined)}
				onDeleted={handleDeleted}
			/>
		</>
	);
};

export default EventsOverview;
