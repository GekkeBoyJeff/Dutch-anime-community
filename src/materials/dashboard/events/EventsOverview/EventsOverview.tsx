// EventsOverview is "Evenementen › Overzicht" and "Concepten": what is coming per month as a timeline, then what has
// been. Everyone reads it; with edit access each event gets the ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen") and
// the header "Nieuw evenement". Drafts come back from the database only for the event team, and show with a "Concept"
// tag.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { eventsQuery, toEventListItem, useDeleteEvent } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildCopyEventUrl, buildEditEventUrl, PLAN_EVENT_URL } from '@/lib/events/buildEventUrls';
import { matchesSearch } from '@/lib/matchesSearch';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventList from '@/materials/dashboard/EventList/EventList';
import type { EventKind } from '@/materials/dashboard/EventList/EventList';
import DeleteEventDialog from '@/materials/dashboard/events/DeleteEventDialog/DeleteEventDialog';
import PastEventList from '@/materials/dashboard/events/PastEventList/PastEventList';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';

export type EventsOverviewProps = {
	// Shows only the drafts, without filters and without what has been: the page "Concepten". Defaults to false.
	isDraftsOnly?: boolean;
};

// The kind of event the list is filtered on, or every kind.
type EventKindFilter = 'all' | EventKind;

// The kinds of event to filter on, above the list.
const FILTERS: SegmentedControlItem<EventKindFilter>[] = [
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

// The ⋯ menu of one event, for whoever may change events. "Dupliceren" opens the form as a new draft, filled in from
// this event; "Verwijderen" asks first.
const buildEventActions = (loaded: LoadedEvent, onDelete: (loaded: LoadedEvent) => void): MenuItem[] => [
	{
		label: 'Aanpassen',
		icon: 'edit',
		url: buildEditEventUrl(loaded.event.id),
	},
	{
		label: 'Dupliceren',
		icon: 'copy',
		url: buildCopyEventUrl(loaded.event.id),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		onClick: () => onDelete(loaded),
	},
];

// How many of the coming events a filter holds.
const countByKind = (coming: LoadedEvent[], filter: EventKindFilter): number => {
	if (filter === 'all') {
		return coming.length;
	}

	return coming.filter((loaded) => loaded.event.kind === filter).length;
};

const EventsOverview = ({ isDraftsOnly = false }: EventsOverviewProps) => {
	const { modules, own } = useDashboard();
	const events = useQuery(eventsQuery(own.id));
	const deleteEvent = useDeleteEvent();
	const [filter, setFilter] = useState<EventKindFilter>('all');
	const [query, setQuery] = useState('');
	const [isAllPastShown, setIsAllPastShown] = useState(false);
	const [eventToDelete, setEventToDelete] = useState<LoadedEvent>();
	const canEdit = hasEditAccess(modules, 'events');

	const handleDelete = (message?: string) => {
		if (!eventToDelete) {
			return;
		}

		deleteEvent.mutate({
			loaded: eventToDelete,
			message,
		}, { onSuccess: () => setEventToDelete(undefined) });
	};

	return (
		<DashboardPage
			title={isDraftsOnly ? undefined : 'Evenementen'}
			isOwn
			actions={canEdit
				? [
					{
						value: 'Nieuw evenement',
						icon: 'plus',
						url: PLAN_EVENT_URL,
					},
				]
				: []}
			query={events}
			failedText="De evenementen zijn niet geladen."
		>
			{(loadedEvents) => {
				const coming = loadedEvents.filter((loaded) => !loaded.isPast && (!isDraftsOnly || loaded.event.status === 'concept'));
				const matching = coming.filter((loaded) => (filter === 'all' || loaded.event.kind === filter)
					&& matchesSearch([loaded.event.name], query));
				const thisYear = new Date().getFullYear();
				const pastThisYear = loadedEvents
					.filter((loaded) => loaded.isPast && loaded.event.status === 'published' && loaded.startsAt.getFullYear() === thisYear)
					.toReversed();
				const pastShown = isAllPastShown ? pastThisYear : pastThisYear.slice(0, PAST_PREVIEW_COUNT);

				return (
					<>
						{!isDraftsOnly && (
							<FilterBar
								filters={{
									items: FILTERS.map((option) => ({
										...option,
										count: countByKind(coming, option.value),
									})),
									value: filter,
									ariaLabel: 'Soort evenement',
									onValueChange: setFilter,
								}}
								search={{
									value: query,
									placeholder: 'Zoek een evenement',
									ariaLabel: 'Zoek een evenement',
									onValueChange: setQuery,
								}}
							/>
						)}

						{matching.length > 0 && (
							<EventList items={matching.map((loaded) => toEventListItem(loaded, false, canEdit ? buildEventActions(loaded, setEventToDelete) : undefined))} />
						)}

						{matching.length === 0 && (
							<EmptyState
								amelia="peeking"
								text={isDraftsOnly
									? 'Geen concepten. Een evenement dat je als concept bewaart, staat hier.'
									: 'Er staat nu niets in de agenda.'}
							/>
						)}

						{!isDraftsOnly && pastThisYear.length > 0 && (
							<PastEventList
								items={pastShown.map((loaded) => toEventListItem(loaded, false))}
								action={pastThisYear.length > PAST_PREVIEW_COUNT && !isAllPastShown
									? {
										value: `Alles uit ${thisYear}`,
										icon: 'arrow-right',
										iconPosition: 'end',
										onClick: () => setIsAllPastShown(true),
									}
									: undefined}
							/>
						)}

						<DeleteEventDialog
							event={eventToDelete}
							isPending={deleteEvent.isPending}
							onClose={() => setEventToDelete(undefined)}
							onConfirm={handleDelete}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default EventsOverview;
