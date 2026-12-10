// One event as its page shows it, publishing it and deleting it. A member reads a published event and its programme;
// the people on its list come through event_people(), because a member may not read the members table, and the exact
// address only for those with a spot and the event team (RLS). The event team publishes and deletes.

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/data/events/convention';
import type { LoadedConvention } from '@/data/events/convention';
import { countEventList, loadEvents } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import type { SignupPerson } from '@/materials/dashboard/events/SignupList/SignupList';
import type { Tables } from '@/types/database.types';

// Everything the page shows about one event.
export type EventDetails = {
	loaded: LoadedEvent;
	programme: Tables<'programme_items'>[];
	people: SignupPerson[];
	// The names of the people on the event (hosts, the maker, who signed up), by member id.
	names: Map<number, string>;
	// The exact address, only for those with a spot and the event team.
	address?: string;
	// For a con: its days, staff, roster and packing list. Null for any other event.
	convention: LoadedConvention | null;
};

// The event's kind comes first: a con is loaded with its con (which holds the event), any other event on its own, so
// the event is read once.
const loadEventDetails = async (eventId: number, ownMemberId: number, client: QueryClient): Promise<EventDetails | null> => {
	const supabase = getSupabase();
	const [kindResult, programmeResult, peopleResult, signupsResult, addressResult] = await Promise.all([
		supabase.from('events').select('kind').eq('id', eventId).maybeSingle().throwOnError(),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at').order('id').throwOnError(),
		supabase.rpc('event_people', { target_event: eventId }).throwOnError(),
		supabase.from('signups').select('member_id, status, created_at').eq('event_id', eventId).order('created_at').order('id').throwOnError(),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle().throwOnError(),
	]);

	if (!kindResult.data) {
		return null;
	}

	const convention = kindResult.data.kind === 'con' ? await client.fetchQuery(conventionQuery(eventId, ownMemberId)) : null;
	const loaded = convention ? convention.loaded : (await loadEvents(ownMemberId, eventId))[0];

	if (!loaded) {
		return null;
	}

	const peopleById = new Map(peopleResult.data.map((person) => [person.member_id, person]));
	const people: SignupPerson[] = signupsResult.data.map((signup) => {
		const person = peopleById.get(signup.member_id);

		return {
			memberId: signup.member_id,
			name: person?.name ?? 'Verwijderd lid',
			avatarUrl: person?.avatar_url ?? undefined,
			rank: person?.rank,
			status: signup.status,
			since: signup.created_at,
		};
	});

	return {
		loaded,
		programme: programmeResult.data,
		people,
		names: new Map(peopleResult.data.map((person) => [person.member_id, person.name])),
		address: addressResult.data?.address,
		convention,
	};
};

// One event as its page shows it, for a member the event and the sign-up and for the event team its tabs; null when
// there is no such event or the viewer may not see it. A con comes from conventionQuery, which "Meenemen", "Mijn
// blokken" and the scanner share, so every save about events loads both again.
export const eventDetailsQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'details'],
	queryFn: ({ client }) => loadEventDetails(eventId, ownMemberId, client),
});

const publishEvent = async (eventId: number): Promise<void> => {
	await getSupabase().from('events').update({ status: 'published' }).eq('id', eventId).throwOnError();
};

// Publishes a draft: "Publiceren" on its page. It then shows on the site and in the agenda.
export const usePublishEvent = () => useSave({
	save: publishEvent,
	success: 'Gepubliceerd. Het staat op de site en in de agenda.',
	failure: 'Publiceren lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The event to delete, and a word to everyone on its list.
type EventDeletion = {
	loaded: LoadedEvent;
	// What everyone on its list reads with the notification. Defaults to none.
	message?: string;
};

// The database tells the list and deletes the event in one step (delete_event), so nobody is told about an event that
// stays. The photo is removed from Storage after that.
const deleteEvent = async ({ loaded, message }: EventDeletion): Promise<void> => {
	const supabase = getSupabase();
	await supabase.rpc('delete_event', {
		target_event: loaded.event.id,
		message,
	}).throwOnError();

	if (loaded.event.photo_path) {
		// The photo goes with its widths. Its error is not checked: the event is gone, and a photo left in Storage is
		// shown nowhere, so saying the delete failed would be wrong.
		await supabase.storage.from('event-photos').remove(getImagePaths(loaded.event.photo_path));
	}
};

// Deletes an event through delete_event(), with a word to everyone on its list: "Verwijderen" from its ⋯ menu. Its
// costs are gone from Geld too, so 'money' loads again with 'events'.
export const useDeleteEvent = () => useSave({
	save: deleteEvent,
	success: ({ loaded }) => {
		const listCount = countEventList(loaded);
		const told = listCount === 1 ? 'De aanmelding kreeg een melding.' : `De ${listCount} aanmeldingen kregen een melding.`;

		return listCount > 0 ? `${loaded.event.name} is verwijderd. ${told}` : `${loaded.event.name} is verwijderd.`;
	},
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['events'], ['money']],
});
