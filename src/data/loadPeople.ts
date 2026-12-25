// What: loads members by their ids as the pages of a module name them: their name and photo, and what else the module's
// own database function gives.
// Why: only "Leden" may read the members table, so "Cons", "Geld" and "Inhoud" each have a function in the database that
// gives the people their rows point at. What to ask and how to keep the answer is the same for all three.
// Use: const people = await loadPeople(ids, (memberIds) => getSupabase().rpc('cons_people', { member_ids: memberIds },
// { get: true }).throwOnError()); people.get(memberId)

// A member as a page names them.
export type Person = {
	name: string;
	avatarUrl?: string;
};

// A row as each of those functions gives it.
type PersonRow = {
	member_id: number;
	name: string;
	avatar_url: string | null;
};

// By member id. Unknown or empty ids are left out, and without any there is nothing to ask.
export const loadPeople = async <Row extends PersonRow>(
	memberIds: (number | null)[],
	load: (memberIds: number[]) => PromiseLike<{ data: Row[] }>,
): Promise<Map<number, Row & Person>> => {
	const ids = [...new Set(memberIds.filter((id) => id !== null))];

	if (ids.length === 0) {
		return new Map();
	}

	const { data } = await load(ids);

	return new Map(data.map((row) => [
		row.member_id,
		{
			...row,
			avatarUrl: row.avatar_url ?? undefined,
		},
	]));
};
