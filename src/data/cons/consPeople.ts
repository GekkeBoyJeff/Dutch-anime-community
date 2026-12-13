// The members of DAC whom the pages about a convention name (who keeps the contact with it, who wrote down what was
// agreed, who changed its Praktisch last), as Cons and an edition's "Praktisch" show them. Only Leden may read the
// members table and an event manager has Cons without Leden, so their names and photos come through cons_people(),
// which gives them to whoever has Cons. The staff of an edition and the event team without Cons get only who keeps the
// contact with a convention they may read and who changed a part of its Praktisch for the staff.

import { getSupabase } from '@/data/supabase';

// A member of DAC as the pages about a convention name them: who keeps the contact, who wrote down what was agreed.
export type ConsPerson = {
	name: string;
	avatarUrl?: string;
};

// The names and photos of these members, by member id. Unknown or empty ids are left out.
export const loadConsPeople = async (memberIds: (number | null)[]): Promise<Map<number, ConsPerson>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data } = await getSupabase().rpc('cons_people', { member_ids: ids }).throwOnError();

	return new Map(data.map((person) => [
		person.member_id,
		{
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
		},
	]));
};
