// The people "Inhoud" names: who edited a page or wrote a post, and the web developer.
// "Inhoud" may not read the members table (only "Leden" may), so names come through content_people() and
// web_developer_name(). Only the web developer adds, removes and approves pages, so the texts that say who checks a
// change name them.

import { loadPeople } from '@/data/loadPeople';
import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';

// Loads the names and photos of these members. Unknown or empty ids are left out.
export const loadContentPeople = (memberIds: (number | null)[]): Promise<Map<number, Person>> => (
	loadPeople(memberIds, (ids) => getSupabase().rpc('content_people', { member_ids: ids }, { get: true }).throwOnError())
);

// Loads the web developer's first name, for "Wacht op …" and the line that says who approves a change.
export const loadWebDeveloperName = async (): Promise<string> => {
	const { data } = await getSupabase().rpc('web_developer_name', undefined, { get: true }).throwOnError();

	// Without a web developer the texts still read: "de web-developer krijgt een melding".
	return data ?? 'de web-developer';
};
