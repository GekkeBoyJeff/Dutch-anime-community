// What: the events Inhoud lets an editor choose from, newest first: their id, name and days, as a query.
// Why: a photo in "Inhoud › Media" and a post can belong to an event. Both pages take this one list in their own
// loader and shape it for their choices. It sits under 'events', so a save in "Evenementen" marks it to load again;
// the page queries that took it in with fetchQuery follow once their own 30 seconds have passed.
// Use: const events = await client.fetchQuery(eventChoicesQuery());

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

// One event as a choice.
export type EventChoice = {
	id: number;
	name: string;
	starts_at: string;
	ends_at: string | null;
};

const loadEventChoices = async (): Promise<EventChoice[]> => {
	const { data, error } = await getSupabase()
		.from('events')
		.select('id, name, starts_at, ends_at')
		.order('starts_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data;
};

// The events under the key ['events', 'choices'].
export const eventChoicesQuery = () => queryOptions({
	queryKey: ['events', 'choices'],
	queryFn: loadEventChoices,
});
