// What: who goes to a few events and how many places are left, by the event's slug, through who_goes().
// Why: an event's page shows who goes and the places left, the agenda the places left. The build writes the agenda's
// into the page (loadEventTimeline), so the page is drawn with them from the start, and the browser brings them up to
// date when a page opens (useWhoGoes), because they change with every signup. Both read them here, in the same shape.
// Use: const bySlug = await loadWhoGoes(supabase, ['spelletjesmiddag']); bySlug.get('spelletjesmiddag')?.going

import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

// What the site shows about who goes to one event.
export type WhoGoes = {
	// How many signed up.
	going: number;
	// The places still free, or undefined for an event without a limit.
	placesLeft?: number;
	// When it starts, for "over 7 dagen".
	startsAt: Date;
	// The first who go and turned their name on: their first name and the photo on their card (Amelia without one).
	faces: {
		name: string;
		src?: string;
	}[];
};

// Who goes to these events, by slug. who_goes() tells only what anyone may see: a name only when its member turned it
// on. An empty list asks nothing and gives an empty map.
export const loadWhoGoes = async (supabase: SupabaseClient<Database>, slugs: string[]): Promise<Map<string, WhoGoes>> => {
	const bySlug = new Map<string, WhoGoes>();

	if (slugs.length === 0) {
		return bySlug;
	}

	const { data, error } = await supabase.rpc('who_goes', { target_slugs: slugs });

	if (error) {
		throw error;
	}

	for (const row of data) {
		bySlug.set(row.slug, {
			going: row.going,
			placesLeft: row.places_left ?? undefined,
			startsAt: new Date(row.starts_at),
			faces: row.face_names.map((name, index) => ({
				name,
				src: row.face_photos[index] ?? undefined,
			})),
		});
	}

	return bySlug;
};
