// What: what the pages of Inhoud share: the names of the people on them (who edited, who wrote), where a photo of the
// media library lives, uploading a photo, and how a "last changed" moment is written.
// Why: the pages of Inhoud show these the same way, the site's address before a page's path too.
// Inhoud may not read the members table (only Leden may), so names come through the RPC content_people.
// Use: const people = await loadContentPeople([authorId]); people.get(authorId)?.name;

import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';
import type { Database } from '@/types/database.types';

export type MediaRow = Database['public']['Tables']['media']['Row'];

// A person as Inhoud shows them.
export type ContentPerson = {
	name: string;
	avatarUrl?: string;
	// Whether they are a redacteur (editor), for the line under "Geschreven door".
	isEditor: boolean;
};

// The public site's address without http:// or https://, written before a page's path
// ("dutchanimecommunity.nl/over-dac"): the site of this build (see buildSiteUrl).
export const getSiteHost = (): string => new URL(buildSiteUrl('/')).host;

// The public bucket that holds the photos of the media library.
const MEDIA_BUCKET = 'media' as const;

// The biggest photo that may be uploaded: 10 MB, the limit of the bucket.
export const MAX_MEDIA_SIZE = 10 * 1024 * 1024;

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
	timeZone: 'Europe/Amsterdam',
});
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// Loads the names and photos of these members. Unknown or empty ids are left out.
export const loadContentPeople = async (memberIds: (number | null)[]): Promise<Map<number, ContentPerson>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data, error } = await getSupabase().rpc('content_people', { member_ids: ids });

	if (error) {
		throw error;
	}

	return new Map(data.map((person) => [
		person.member_id,
		{
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
			isEditor: person.is_editor,
		},
	]));
};

// The address of a photo. A path that starts with "/" is a file of the site itself (public/media/); any other path is
// a file in the media bucket, which is public, so its address works without signing in.
export const getMediaUrl = (path: string): string => {
	if (path.startsWith('/') || path.startsWith('http')) {
		return path;
	}

	return getSupabase().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
};

// Uploads a photo to the media library in its widths (uploadImage) and adds its row, with the name it had on the
// uploader's computer.
export const uploadMedia = async (file: File, eventId?: number): Promise<MediaRow> => {
	const path = await uploadImage(MEDIA_BUCKET, file);
	const { data, error } = await getSupabase()
		.from('media')
		.insert({
			path,
			file_name: file.name.slice(0, 200),
			event_id: eventId ?? null,
		})
		.select()
		.single();

	if (error) {
		throw error;
	}

	return data;
};

// Who looks at Inhoud: their own member id, whether they are the web developer (only they add, remove and approve
// pages), and the web developer's first name for the texts that say who checks a change.
export type ContentViewer = {
	memberId: number;
	isWebDeveloper: boolean;
	webDeveloperName: string;
};

export const loadContentViewer = async (): Promise<ContentViewer> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();
	const { data: member, error } = await supabase
		.from('members')
		.select('id')
		.eq('auth_user_id', session?.user.id ?? '')
		.single();

	if (error) {
		throw error;
	}

	const [rolesResult, nameResult] = await Promise.all([
		supabase.from('member_internal_roles').select('internal_role').eq('member_id', member.id),
		supabase.rpc('web_developer_name'),
	]);

	if (rolesResult.error) {
		throw rolesResult.error;
	}

	if (nameResult.error) {
		throw nameResult.error;
	}

	return {
		memberId: member.id,
		isWebDeveloper: rolesResult.data.some((role) => role.internal_role === 'web_developer'),
		// Without a web developer the texts still read: "de web-developer krijgt een melding".
		webDeveloperName: nameResult.data ?? 'de web-developer',
	};
};

// The address part for a title, as "Volgt de titel" suggests it: lower case, no accents, words joined by hyphens
// ("Cosplay op de stand" → "cosplay-op-de-stand").
export const makeAddressPart = (title: string): string => title
	.normalize('NFD')
	.replace(/[̀-ͯ]/g, '')
	.toLowerCase()
	.replace(/[^a-z0-9]+/g, '-')
	.replace(/^-+|-+$/g, '')
	.slice(0, 80);

// When something was last changed, as the lists write it: "Vandaag 14:02", "Gisteren", or "12 nov".
export const formatEdited = (moment: string): string => {
	const date = new Date(moment);
	const today = DAY_FORMAT.format(new Date());
	const yesterday = DAY_FORMAT.format(new Date(Date.now() - 24 * 60 * 60 * 1000));
	const day = DAY_FORMAT.format(date);

	if (day === today) {
		return `Vandaag ${TIME_FORMAT.format(date)}`;
	}

	if (day === yesterday) {
		return 'Gisteren';
	}

	return day.replace('.', '');
};

// The time of day of a moment ("14:02"), for "Opgeslagen 14:02".
export const formatTime = (moment: string): string => TIME_FORMAT.format(new Date(moment));
