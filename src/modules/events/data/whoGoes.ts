// Who goes to an event and how many places are left, by the event's slug, for the site and "Wie komt" in the dashboard:
// on the site written into a page by the build, and brought up to date in the browser when the page opens, because it
// changes with every signup. Anyone may read the counts. who_goes() returns no names, a member's own place on the list
// only to that member when signed in, and the card photos of the first five who go (card_photo_url) only to a signed-in
// member who is in the Discord server: the build is signed out, so no page is built with a face, and a visitor or an
// account outside the server gets none.

import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Enums } from '@/types/database.types';
import type { AvatarProps } from '@/types/shapes';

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
	// The first who go, in the order they signed up: the photo on their card (Amelia without one). Empty for whoever is
	// not a signed-in member in the Discord server.
	faces: AvatarProps[];
};

// Who goes to these events, by slug. An empty list asks nothing and gives an empty map.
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
			faces: row.face_photos.map((photo) => ({ src: photo ?? undefined })),
		});
	}

	return bySlug;
};
