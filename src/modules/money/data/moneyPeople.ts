// The members the rows of Geld name (who claimed, who decided, who a Ko-fi name belongs to), as Geld shows them.
// Which members come back is decided by money_people() in the database.

import { loadPeople } from '@/data/loadPeople';
import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import type { MemberCardTier } from '@/modules/members/components/MemberCard/MemberCard';

// Who a row names, by member id: the name is all a row shows of them.
export type PeopleNames = Map<number, { name: string }>;

// A member as Geld shows them: who claimed, who decided, who a Ko-fi name belongs to.
export type MoneyPerson = Person & {
	handle: string;
	// Null for who is no supporter.
	tier?: MemberCardTier | null;
};

// The names, photos and supporter tiers of these members. Only Leden may read the members table, so this goes through
// money_people(), which gives Geld the people its rows point at, and a claimant who decided on their own claims.
export const loadMoneyPeople = (memberIds: (number | null)[]): Promise<Map<number, MoneyPerson>> => (
	loadPeople(memberIds, (ids) => getSupabase().rpc('money_people', { member_ids: ids }).throwOnError())
);
