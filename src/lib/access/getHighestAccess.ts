// What: the highest access to one module that a rank and a few internal roles give together, and the names of those
// of them that give it ("Redacteur"), counted the way private.member_access_level() counts it in the database: the
// highest of the cells of the member's rank and of each of their internal roles.
// Why: before access is taken away, Beheer says who keeps it through another role: "Afhalen" on "Interne rollen" and a
// lowered module on a role's page ask the same, and must agree with what the database will give them afterwards.
// Use: const kept = getHighestAccess(cells, 'events', { rank: 'yakuza', roles: ['editor'] }); kept.access, kept.via

import type { AccessCell } from '@/data/access/access';
import { getRoleLabel } from '@/lib/access/internalRoles';
import type { InternalRole } from '@/lib/access/internalRoles';
import { ACCESS_ORDER, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';

// The rank and the internal roles to count. Leave the rank out to count only the roles.
type AccessHolder = {
	rank?: Rank;
	roles: InternalRole[];
};

// The access they give, and the names of the rank or roles that give it, in the order of the cells; no names for none.
type HighestAccess = {
	access: Access;
	via: string[];
};

// The name of the cell's rank or internal role when the holder has it ("Yakuza", "Redacteur"); undefined otherwise.
const findHeldName = (cell: AccessCell, holder: AccessHolder): string | undefined => {
	if (cell.rank && cell.rank === holder.rank) {
		return RANK_LABELS[cell.rank];
	}

	if (cell.internal_role && holder.roles.includes(cell.internal_role)) {
		return getRoleLabel(cell.internal_role);
	}

	return undefined;
};

export const getHighestAccess = (cells: AccessCell[], module: ModuleKey, holder: AccessHolder): HighestAccess => {
	let highest: HighestAccess = {
		access: 'none',
		via: [],
	};

	for (const cell of cells) {
		const name = findHeldName(cell, holder);

		if (cell.module !== module || cell.access === 'none' || !name) {
			continue;
		}

		const order = ACCESS_ORDER.indexOf(cell.access);
		const highestOrder = ACCESS_ORDER.indexOf(highest.access);

		if (order > highestOrder) {
			highest = {
				access: cell.access,
				via: [name],
			};
		} else if (order === highestOrder) {
			highest.via.push(name);
		}
	}

	return highest;
};
