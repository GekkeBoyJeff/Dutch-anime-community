// What: what a thank-you post takes from its event: the figures (cards scanned, first visits, staff), three photos from
// Media and the staff's first names, as a change to the post (loadThanks); and the staff with their photos (loadStaff),
// for the chips under "Met dank aan".
// Why: they are copied into the post, because the site may not read scans or the media library. Choosing the event of
// a thank-you post loads them once, in that choice's handler; opening the post loads only the staff.
// Use: const thanks = await loadThanks(eventId); handleChangePost(thanks.change);

import { getSupabase } from '@/lib/supabase';

import type { PostChange } from '../_parts/PostSettings';

// One figure of a thank-you post: "412" and "kaarten gescand".
export type ThanksFigure = {
	value: string;
	label: string;
};

// Someone of an event's staff, as a chip under "Met dank aan": the first name and their Discord photo.
export type StaffMember = {
	name: string;
	avatarUrl: string;
};

// What choosing an event changes: the post's figures, photos and names, and the staff whose chips show.
type EventThanks = {
	change: PostChange;
	staff: StaffMember[];
};

// Loads the first names and photos of an event's staff, through the RPC con_staff, because only "Leden" may read the
// members table.
export const loadStaff = async (eventId: number): Promise<StaffMember[]> => {
	const { data, error } = await getSupabase().rpc('con_staff', { target_event: eventId });

	if (error) {
		throw error;
	}

	return data.map((person) => ({
		name: person.name.split(' ')[0] ?? person.name,
		avatarUrl: person.avatar_url,
	}));
};

export const loadThanks = async (eventId: number): Promise<EventThanks> => {
	const supabase = getSupabase();
	const [scansResult, mediaResult, staff] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', eventId),
		supabase.from('media').select('path').eq('event_id', eventId).order('created_at', { ascending: false }).limit(3),
		loadStaff(eventId),
	]);

	if (scansResult.error) {
		throw scansResult.error;
	}

	if (mediaResult.error) {
		throw mediaResult.error;
	}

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
