// The members of DAC whom the pages about a convention name (who keeps the contact with it, who wrote down what was
// agreed, who changed its Informatie last), as Cons and an edition's "Informatie" show them. Only Leden may read the
// members table and an event manager has Cons without Leden, so their names and photos come through cons_people(),
// which gives them to whoever has Cons. The staff of an edition and the event team without Cons get only who keeps the
// contact with a convention they may read and who changed a part of its Informatie.

import { loadPeople } from '@/data/loadPeople';
import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';

// The names and photos of these members, by member id. Unknown or empty ids are left out.
export const loadConsPeople = (memberIds: (number | null)[]): Promise<Map<number, Person>> => (
	loadPeople(memberIds, (ids) => getSupabase().rpc('cons_people', { member_ids: ids }, { get: true }).throwOnError())
);
