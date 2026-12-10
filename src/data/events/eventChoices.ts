// The events an editor can choose from in "Inhoud": a photo in "Inhoud › Media" and a post can belong to an event, and
// the block "Evenement in detail" shows a published one. Everyone with access to "Inhoud" reads the events.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';

const loadEventChoices = async () => {
	const { data } = await getSupabase()
		.from('events')
		.select('id, slug, name, status, starts_at, ends_at')
		.order('starts_at', { ascending: false })
		.throwOnError();

	return data;
};

// Every event, newest first, for the event choices in "Inhoud › Media", in a post's settings and in the page editor.
// Its key starts with 'events', so every save about events marks it to load again.
export const eventChoicesQuery = () => queryOptions({
	queryKey: ['events', 'choices'],
	queryFn: loadEventChoices,
});
