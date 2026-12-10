// The members the rows of Geld name (who claimed, who decided, who a Ko-fi name belongs to), as Geld shows them.
// Which members come back is decided by money_people() in the database.

import { getSupabase } from '@/data/supabase';
import type { MemberCardTier } from '@/materials/components/MemberCard/MemberCard';


// Who a row names, by member id: the name is all a row shows of them.
export type PeopleNames = Map<number, { name: string }>;

// A member as Geld shows them: who claimed, who decided, who a Ko-fi name belongs to.
export type MoneyPerson = {
	name: string;
	avatarUrl?: string;
	handle: string;
	tier?: MemberCardTier;
};

// The names, photos and supporter tiers of these members. Only Leden may read the members table, so this goes through
// money_people(), which gives Geld the people its rows point at, and a claimant who decided on their own claims.
export const loadMoneyPeople = async (memberIds: (number | null)[]): Promise<Map<number, MoneyPerson>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data, error } = await getSupabase().rpc('money_people', { member_ids: ids });

	if (error) {
		throw error;
	}

	return new Map(data.map((person) => [
		person.member_id,
		{
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
			handle: person.handle,
			tier: person.tier ?? undefined,
		},
	]));
};
