// Who goes to an event and how many places are left, by the event's slug, for the site: written into a page by the
// build, and brought up to date in the browser when the page opens, because it changes with every signup. Anyone may
// read it: who_goes() returns only first names and the photo a member chose (card_photo_url), and to a member who is
// signed in their own place on the list.

import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Enums } from '@/types/database.types';

// What the site shows about who goes to one event.
export type WhoGoes = {
	// How many signed up.
	going: number;
	// The places still free, or undefined for an event without a limit.
	placesLeft?: number;
	// How many wait on the waiting list.
	waiting: number;
	// Whether a full event takes a waiting list.
	hasWaitlist: boolean;
	// The signed-in member's own place on the list: signed up, waiting, or offered a freed place. Undefined for whoever is
	// not on it or not signed in.
	ownStatus?: Enums<'signup_status'>;
	// When it starts, for "over 7 dagen".
	startsAt: Date;
	// The first who go and chose to show it: their first name and the photo on their card (Amelia without one).
	faces: {
		name: string;
		src?: string;
	}[];
};

// Who goes to these events, by slug. who_goes() tells only what anyone may see: a name only when its member chose to
// show that they go ("Laat zien dat je gaat" under "Jij › Gegevens"). An empty list asks nothing and gives an empty
// map.
export const loadWhoGoes = async (supabase: SupabaseClient<Database>, slugs: string[]): Promise<Map<string, WhoGoes>> => {
	const bySlug = new Map<string, WhoGoes>();

	if (slugs.length === 0) {
		return bySlug;
	}

	// A POST, although it only reads: in a URL the client writes the slugs without quotes, and the database then reads
	// the slug `null` (an event named "Null") as no value.
	const { data } = await supabase.rpc('who_goes', { target_slugs: slugs }).throwOnError();

	for (const row of data) {
		bySlug.set(row.slug, {
			going: row.going,
			placesLeft: row.places_left ?? undefined,
			waiting: row.waiting,
			hasWaitlist: row.has_waitlist,
			ownStatus: row.own_status ?? undefined,
			startsAt: new Date(row.starts_at),
			faces: row.face_names.map((name, index) => ({
				name,
				src: row.face_photos[index] ?? undefined,
			})),
		});
	}

	return bySlug;
};
