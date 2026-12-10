// The people "Inhoud" names: who edited a page or wrote a post, and the web developer.
// "Inhoud" may not read the members table (only "Leden" may), so names come through content_people() and
// web_developer_name(). Only the web developer adds, removes and approves pages, so the texts that say who checks a
// change name them.

import { getSupabase } from '@/data/supabase';

// A person as Inhoud shows them.
export type ContentPerson = {
	name: string;
	avatarUrl?: string;
};

// Loads the names and photos of these members. Unknown or empty ids are left out.
export const loadContentPeople = async (memberIds: (number | null)[]): Promise<Map<number, ContentPerson>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data } = await getSupabase().rpc('content_people', { member_ids: ids }).throwOnError();

	return new Map(data.map((person) => [
		person.member_id,
		{
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
		},
	]));
};

// Loads the web developer's first name, for "Wacht op …" and the line that says who approves a change.
export const loadWebDeveloperName = async (): Promise<string> => {
	const { data } = await getSupabase().rpc('web_developer_name').throwOnError();

	// Without a web developer the texts still read: "de web-developer krijgt een melding".
	return data ?? 'de web-developer';
};
