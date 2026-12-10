// What a thank-you post takes from its event: the figures, three photos and the staff's first names. They are copied
// into the post, because the site may not read scans or the media library; the staff come through con_staff(),
// because only "Leden" may read the members table.

import type { ContentPerson } from '@/data/content/contentPeople';
import { getSupabase } from '@/data/supabase';

// One figure of a thank-you post: "412" and "kaarten gescand".
export type ThanksFigure = {
	value: string;
	label: string;
};

// Loads the first names and Discord photos of an event's staff, for the chips under "Met dank aan".
export const loadStaff = async (eventId: number): Promise<ContentPerson[]> => {
	const { data } = await getSupabase().rpc('con_staff', { target_event: eventId }).throwOnError();

	return data.map((person) => ({
		name: person.name.split(' ')[0] ?? person.name,
		avatarUrl: person.avatar_url,
	}));
};

// Loads what choosing the event of a thank-you post copies into it: the cards scanned, the first visits and the size of
// the staff, the three newest photos of the event in Media, and the staff's first names. Choosing the event loads it
// once, in that choice's handler; opening the post loads only the staff.
export const loadThanks = async (eventId: number) => {
	const supabase = getSupabase();
	const [scansResult, mediaResult, staff] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', eventId).throwOnError(),
		supabase.from('media').select('path').eq('event_id', eventId).order('created_at', { ascending: false }).limit(3).throwOnError(),
		loadStaff(eventId),
	]);

	const staffNames = staff.map((person) => person.name);
	const scans = scansResult.data;
	const figures: ThanksFigure[] = [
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
