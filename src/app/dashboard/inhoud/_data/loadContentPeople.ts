// What: the people Inhoud names: who edited a page or wrote a post (loadContentPeople), the web developer's first name
// (loadWebDeveloperName), and who looks at the page editor (loadContentViewer).
// Why: Inhoud may not read the members table (only Leden may), so names come through the RPCs content_people and
// web_developer_name. Only the web developer adds, removes and approves pages, so the texts that say who checks a
// change name them.
// Use: const people = await loadContentPeople([authorId]); people.get(authorId)?.name;
// const webDeveloperName = await loadWebDeveloperName();

import { getSupabase } from '@/lib/supabase';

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

	const { data, error } = await getSupabase().rpc('content_people', { member_ids: ids });

	if (error) {
		throw error;
	}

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
	const { data, error } = await getSupabase().rpc('web_developer_name');

	if (error) {
		throw error;
	}

	// Without a web developer the texts still read: "de web-developer krijgt een melding".
	return data ?? 'de web-developer';
};

// Who looks at the page editor: their own member id, whether they are the web developer, and the web developer's first
// name for the texts that say who checks a change.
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

	const [rolesResult, webDeveloperName] = await Promise.all([
		supabase.from('member_internal_roles').select('internal_role').eq('member_id', member.id),
		loadWebDeveloperName(),
	]);

	if (rolesResult.error) {
		throw rolesResult.error;
	}

	return {
		memberId: member.id,
		isWebDeveloper: rolesResult.data.some((role) => role.internal_role === 'web_developer'),
		webDeveloperName,
	};
};
