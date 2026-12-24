import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { combineQueries } from '@/data/combineQueries';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import { buildCopyEventUrl, buildEditEventUrl, buildNewEditionUrl, PLAN_EVENT_URL } from '@/lib/urls/buildEventUrls';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import type { SegmentedControlItem } from '@/materials/forms/SegmentedControl/SegmentedControl';
import DeleteEventDialog from '@/modules/events/components/DeleteEventDialog/DeleteEventDialog';
import EventList from '@/modules/events/components/EventList/EventList';
import type { EventKind, EventListItem } from '@/modules/events/components/EventList/EventList';
import PastEventList from '@/modules/events/components/PastEventList/PastEventList';
import { getEventPhotoUrl } from '@/modules/events/data/eventPhotos';
import type { EventListView, EventToDelete, LoadedEvent } from '@/modules/events/data/events';
import { eventsQuery, toEventListItem, toEventToDelete, useDeleteEvent } from '@/modules/events/data/events';
import type { UndatedDraft } from '@/modules/events/data/undatedDrafts';
import { undatedDraftsQuery } from '@/modules/events/data/undatedDrafts';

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
const buildEventActions = (loaded: LoadedEvent, onDelete: (event: EventToDelete) => void): MenuItem[] => [
	{
		label: 'Aanpassen',
		icon: 'edit',
		url: buildEditEventUrl(loaded.event),
	},
	{
		label: 'Dupliceren',
		icon: 'copy',
		url: buildCopyEventUrl(loaded.event),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		onClick: () => onDelete(toEventToDelete(loaded)),
	},
];

// A new edition whose days are not chosen yet as a row of "Concepten": it opens in its steps, and can be deleted.
const toUndatedItem = (draft: UndatedDraft, onDelete: (event: EventToDelete) => void): EventListItem => {
	const url = buildNewEditionUrl({
		eventId: draft.id,
		step: 'controleren',
	});

	return {
		id: String(draft.id),
		title: draft.name,
		kind: 'con',
		place: draft.place ?? undefined,
		photoUrl: draft.photo_path ? getEventPhotoUrl(draft.photo_path) : undefined,
		status: {
			value: 'Concept',
			detail: 'De dagen ontbreken nog',
			tone: 'muted',
			icon: 'edit',
		},
		url,
		actions: [
			{
				label: 'Aanpassen',
				icon: 'edit',
				url,
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: () => onDelete({
					id: draft.id,
					name: draft.name,
					photoPath: draft.photo_path,
					place: draft.place,
					listCount: 0,
				}),
			},
		],
	};
};

// How many of the coming events a filter holds.
const countByKind = (coming: LoadedEvent[], filter: EventKindFilter): number => {
	if (filter === 'all') {
		return coming.length;
	}

	return coming.filter((loaded) => loaded.event.kind === filter).length;
};

// What the page says when no event is left to show.
type EmptyListReason = {
	// Whether it is the page "Concepten".
	isDraftsOnly: boolean;
	// What was typed in the search, without spaces around it.
	search: string;
	// Empties the search.
	onClearSearch: () => void;
};

// Nothing found says what was searched and offers to empty the search; without a search nothing is planned yet, or on
// "Concepten" nothing is being planned.
const buildEmptyState = ({ isDraftsOnly, search, onClearSearch }: EmptyListReason): EmptyStateProps => {
	if (isDraftsOnly) {
		return {
			icon: 'edit',
			title: 'Geen concepten',
			text: 'Een evenement dat je als concept bewaart, staat hier.',
		};
	}

	if (search) {
		return {
			icon: 'search',
			title: `Niets gevonden voor ‘${search}’`,
			text: 'Zoek op een andere naam of plek. Ook wat geweest is, wordt doorzocht.',
			action: {
				value: 'Zoeken wissen',
				variant: 'outline',
				onClick: onClearSearch,
			},
		};
	}

	return {
		icon: 'calendar',
		title: 'Er staat nog niets gepland',
		text: 'Zodra er een meetup, een avond online of een con bij komt, staat hij hier. Je krijgt er ook een melding van.',
	};
};

/**
 * EventsOverview is "Evenementen › Overzicht" and "Concepten": one row per event, what is coming and then what has
 * been. Everyone reads it, and a member sees how each event stands for them; with edit access the rows give the event
 * team's numbers and a ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen"), the filters say how many events they hold,
 * and the header has "Nieuw evenement". The kind and the search narrow both lists. Drafts come back from the database
 * only for the event team, and say "Concept"; "Concepten" also lists the new editions whose days are not chosen yet.
 */
const EventsOverview = ({ isDraftsOnly = false }: EventsOverviewProps) => {
	const { modules, own } = useDashboard();
	const events = useQuery(eventsQuery(own.id));
	const undatedDrafts = useQuery({
		...undatedDraftsQuery(),
		enabled: isDraftsOnly,
	});
	const frame = combineQueries([events, undatedDrafts], {
		loadedEvents: events.data ?? [],
		undated: undatedDrafts.data ?? [],
	});
	const deleteEvent = useDeleteEvent();
	const [filter, setFilter] = useState<EventKindFilter>('all');
	const [query, setQuery] = useState('');
	const [isAllPastShown, setIsAllPastShown] = useState(false);
	const [eventToDelete, setEventToDelete] = useState<EventToDelete>();
	const canEdit = hasEditAccess(modules, 'events');
	const view: EventListView = canEdit ? 'team' : 'member';
	const search = query.trim();

	const toItem = (loaded: LoadedEvent): EventListItem => toEventListItem(loaded, view, canEdit ? buildEventActions(loaded, setEventToDelete) : undefined);

	const handleDelete = (message?: string) => {
		if (!eventToDelete) {
			return;
		}

		deleteEvent.mutate({
			event: eventToDelete,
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
						mobilePlace: 'inline',
					},
				]
				: []}
			query={frame}
			failedText="De evenementen zijn niet geladen."
		>
			{({ loadedEvents, undated }) => {
				const isMatching = (loaded: LoadedEvent): boolean => (filter === 'all' || loaded.event.kind === filter)
					&& matchesSearch([loaded.event.name, loaded.event.place], search);
				const coming = loadedEvents.filter((loaded) => !loaded.isPast && (!isDraftsOnly || loaded.event.status === 'concept'));
				const matching = coming.filter(isMatching);
				const items = [...undated.map((draft) => toUndatedItem(draft, setEventToDelete)), ...matching.map(toItem)];
				const thisYear = new Date().getFullYear();
				// A search looks through every event that has been; without one "Geweest" is about this year.
				const pastFromOldest = loadedEvents.filter((loaded) => loaded.isPast
					&& loaded.event.status === 'published'
					&& (search !== '' || loaded.startsAt.getFullYear() === thisYear)
					&& isMatching(loaded));
				const past = isDraftsOnly ? [] : pastFromOldest.toReversed();
				const hasMorePast = past.length > PAST_PREVIEW_COUNT && !isAllPastShown && search === '';
				const visiblePast = hasMorePast ? past.slice(0, PAST_PREVIEW_COUNT) : past;

				return (
					<>
						{!isDraftsOnly && (
							<FilterBar
								filters={{
									variant: 'track',
									items: canEdit
										? FILTERS.map((option) => ({
											...option,
											count: countByKind(coming, option.value),
										}))
										: FILTERS,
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

						{items.length > 0 && (
							<EventList items={items} />
						)}

						{items.length === 0 && (search === '' || past.length === 0) && (
							<Card variant="filled">
								<EmptyState
									{...buildEmptyState({
										isDraftsOnly,
										search,
										onClearSearch: () => setQuery(''),
									})}
								/>
							</Card>
						)}

						{visiblePast.length > 0 && (
							<PastEventList
								items={visiblePast.map(toItem)}
								action={hasMorePast
									? {
										value: `Alles uit ${thisYear}`,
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
