// What a thank-you post takes from its event: the figures, its photos and the staff's first names. They are copied
// into the post, because the site may not read scans or the media library; the staff come through con_staff(),
// because only "Leden" may read the members table.

import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { getFirstName } from '@/lib/getFirstName';
import type { ArticleFigure } from '@/modules/content/data/sitePosts';

// The most photos a post holds (posts_photo_paths_check): the newest when an event has more.
const MAX_PHOTOS = 20;

// Loads the first names and Discord photos of an event's staff, for the chips under "Met dank aan".
export const loadStaff = async (eventId: number): Promise<Person[]> => {
	const { data } = await getSupabase().rpc('con_staff', { target_event: eventId }, { get: true }).throwOnError();

	return data.map((person) => ({
		name: getFirstName(person.name),
		avatarUrl: person.avatar_url,
	}));
};

// Loads what choosing the event of a thank-you post copies into it: the cards scanned, the first visits and the size of
// the staff, every photo of the event in Media, newest first, and the staff's first names. Choosing the event loads it
// once, in that choice's handler; opening the post loads only the staff.
export const loadThanks = async (eventId: number) => {
	const supabase = getSupabase();
	const [scansResult, mediaResult, staff] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', eventId).throwOnError(),
		supabase.from('media').select('path').eq('event_id', eventId).order('created_at', { ascending: false }).limit(MAX_PHOTOS).throwOnError(),
		loadStaff(eventId),
	]);

	const staffNames = staff.map((person) => person.name);
	const scans = scansResult.data;
	const figures: ArticleFigure[] = [
		{
			value: String(scans.length),
			label: 'kaarten gescand',
		},
		{
			value: String(scans.filter((scan) => scan.is_first_visit).length),
			label: 'voor het eerst bij de stand',
		},
		{
			value: String(staffNames.length),
			label: 'van de staff',
		},
	];

	return {
		change: {
			event_id: eventId,
			figures,
			photo_paths: mediaResult.data.map((media) => media.path),
			thanks_names: staffNames,
		},
		staff,
	};
};
