// What: loads the access table: per module and per rank or internal role, one cell with "Bewerken", "Lezen" or no
// access, as a query.
// Why: "Beheer › Rollen" shows and changes the table, and "Beheer › Interne rollen" reads it to say what each role gives
// and what taking one away does. It is the one source for RLS, the menu and the buttons.
// Use: const accessCells = useQuery(accessCellsQuery()); or await loadAccessCells() inside another loader of "Beheer".

import { queryOptions } from '@tanstack/react-query';

import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import type { InternalRole } from '@/lib/internalRoles';
import { getSupabase } from '@/lib/supabase';

// One cell of the access table: a rank's or an internal role's access to one module.
export type AccessCell = {
	id: number;
	rank: Rank | null;
	internalRole: InternalRole | null;
	module: ModuleKey;
	access: Access;
};

export const loadAccessCells = async (): Promise<AccessCell[]> => {
	const { data, error } = await getSupabase()
		.from('module_access')
		.select('id, rank, internal_role, module, access');

	if (error) {
		throw error;
	}

	return data.map((row) => ({
		id: row.id,
		rank: row.rank,
		internalRole: row.internal_role,
		module: row.module,
		access: row.access,
	}));
};

// The table under ['manage', 'access'], so a save in "Beheer" loads it again.
export const accessCellsQuery = () => queryOptions({
	queryKey: ['manage', 'access'],
	queryFn: loadAccessCells,
});
