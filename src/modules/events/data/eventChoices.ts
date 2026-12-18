// Every event in a few columns, for the screens that choose one or show it beside something else: a photo in "Inhoud ›
// Media" and a post can belong to an event, the block "Evenement in detail" shows a published one, Geld books money on
// events (moneyEvents.ts) and Anime Pictionary stamps a round with a con (pictionaryEvents.ts). Which events come back
// is decided by RLS on events: the published ones for every signed-in member, drafts too for the event team.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';

const loadEventChoices = async () => {
	const { data } = await getSupabase()
		.from('events')
		.select('id, slug, name, kind, status, starts_at, ends_at, photo_path')
		// A draft without a date is nothing to choose yet.
		.not('starts_at', 'is', null)
		.order('starts_at', { ascending: false })
		.throwOnError();

	return data;
};

// Every event, newest first. Each screen narrows it with `select`, so they share one load. Its key starts with
// 'events', so every save about events marks it to load again.
export const eventChoicesQuery = () => queryOptions({
	queryKey: ['events', 'choices'],
	queryFn: loadEventChoices,
});
