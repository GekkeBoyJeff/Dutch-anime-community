// The new editions of a con saved as a draft before their days were chosen. They have no date, so they stand in no list
// of events, which are all in the order of their dates: "Evenementen › Concepten" lists them on their own, and each opens
// in the steps of "Nieuwe editie". Only the event team gets them (RLS on events).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { Tables } from '@/types/database.types';

// A draft without a date, with what its row in the list shows.
export type UndatedDraft = Pick<Tables<'events'>, 'id' | 'name' | 'place' | 'photo_path'>;

const loadUndatedDrafts = async (): Promise<UndatedDraft[]> => {
	const { data } = await getSupabase()
		.from('events')
		.select('id, name, place, photo_path')
		.is('starts_at', null)
		.order('created_at', { ascending: false })
		.throwOnError();

	return data;
};

// The drafts without a date, newest first. Its key starts with 'events', so every save about events loads it again.
export const undatedDraftsQuery = () => queryOptions({
	queryKey: ['events', 'undated'],
	queryFn: loadUndatedDrafts,
});
