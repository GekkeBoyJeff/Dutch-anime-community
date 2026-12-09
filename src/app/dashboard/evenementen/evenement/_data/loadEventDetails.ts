// What: loads one event as its page shows it, as a query: the event with its numbers, its programme, the people on its
// list (through event_people, because a member may not read the members table), the exact address and, for a con, the
// con with its days, staff, roster and packing list; null when there is no such event, or the viewer may not see it.
// Why: an event's page shows a member the event and the sign-up, and the event team its tabs; both need all of it
// before the page can say which tabs and buttons there are. A con comes from the query Meenemen, Mijn blokken and the
// scanner read (conventionQuery), so they share it, and the event with its numbers comes from that con. The address
// comes back only for those with a spot and the event team (RLS); for anyone else the answer is empty.
// Use: const details = useQuery(eventDetailsQuery(eventId, own.id));

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/lib/loadConvention';
import type { LoadedConvention } from '@/lib/loadConvention';
import { loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { SignupPerson } from '../_parts/SignupList';

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// Everything the page shows about one event.
export type EventDetails = {
	loaded: LoadedEvent;
	programme: ProgrammeItem[];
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
		supabase.from('events').select('kind').eq('id', eventId).maybeSingle(),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at').order('id'),
		supabase.rpc('event_people', { target_event: eventId }),
		supabase.from('signups').select('member_id, status, created_at').eq('event_id', eventId).order('created_at').order('id'),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle(),
	]);

	for (const result of [kindResult, programmeResult, peopleResult, signupsResult, addressResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	if (!kindResult.data) {
		return null;
	}

	const convention = kindResult.data.kind === 'con' ? await client.fetchQuery(conventionQuery(eventId, ownMemberId)) : null;
	const loaded = convention ? convention.loaded : (await loadEvents(ownMemberId, eventId))[0];

	if (!loaded) {
		return null;
	}

	const peopleById = new Map((peopleResult.data ?? []).map((person) => [person.member_id, person]));
	const people: SignupPerson[] = (signupsResult.data ?? []).map((signup) => {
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
		programme: programmeResult.data ?? [],
		people,
		names: new Map((peopleResult.data ?? []).map((person) => [person.member_id, person.name])),
		address: addressResult.data?.address,
		convention,
	};
};

// One event under ['events', eventId, 'details'], beside its con under ['events', eventId, 'convention'], so every save
// about events loads both again.
export const eventDetailsQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'details'],
	queryFn: ({ client }) => loadEventDetails(eventId, ownMemberId, client),
});
