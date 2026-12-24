// The access table: per module and per rank or internal role, one cell with "Bewerken", "Lezen" or no access.
// Everyone with access to "Beheer" reads it; save_module_access() lets only edit access to "Beheer" change it, refuses
// a cell that may not change (private.fixed_access()), whatever the screen shows, and writes each change in the log.
// Who keeps access through another rank or role when a cell is lowered is counted here in the browser, from the
// loaded cells and holders, the way private.member_access_level() counts a member's access in the database.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getModuleLabel } from '@/lib/dashboardModules';
import { ACCESS_ORDER } from '@/lib/ranksAndRoles';
import type { Access, InternalRole } from '@/lib/ranksAndRoles';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { LoadedInternalRoles, RoleHolder } from '@/modules/access/data/internalRoleHolders';
import { getHighestAccess } from '@/modules/access/lib/getHighestAccess';
import type { Tables } from '@/types/database.types';

// One cell of the access table: a rank's or an internal role's access to one module.
export type AccessCell = Tables<'module_access'>;

// A member who keeps what a change takes away, through another rank or role.
export type AccessKeeper = {
	// Their name ("Name Surname").
	name: string;
	// The ranks or roles that still give it ("Redacteur").
	via: string[];
	// The access they keep: all that is taken away, or only "Lezen".
	access: Access;
};

// Who one change affects: how many get the new access, or lose what is taken away, the first few of their faces, and
// who keeps what is taken away through another rank or role.
export type AffectedMembers = {
	count: number;
	people: AvatarProps[];
	kept: AccessKeeper[];
};

// One change waiting in the dialog: the cell, the role's name, the access it gets and who it affects.
export type AccessChange = {
	// The cell of the access table that changes, with the access it has now.
	cell: AccessCell;
	// The name of the rank or internal role the cell belongs to ("Yakuza").
	name: string;
	// The access the cell gets.
	to: Access;
	// Who the change affects: how many, the first few faces, and who keeps what is taken away.
	affected: AffectedMembers;
};

// How many faces the dialog before "Opslaan" shows per change.
const FACES = 5;

// Every cell of the table, for the pages of "Beheer › Rollen" and "Interne rollen", inside their own loaders.
export const loadAccessCells = async () => {
	const { data } = await getSupabase().from('module_access').select('*').throwOnError();

	return data;
};

// A member with an internal role, with all the roles they hold.
type HeldRoles = {
	holder: RoleHolder;
	roles: InternalRole[];
};

// The members with an internal role that a cell reaches, once each with every role they hold: those of its rank, or
// those who hold its role.
const findReachedHolders = (cell: AccessCell, holders: RoleHolder[]): HeldRoles[] => {
	const reached = new Map<number, HeldRoles>();

	for (const holder of holders) {
		const roles = holders.filter((held) => held.memberId === holder.memberId).map((held) => held.role);
		const isOfRole = cell.internal_role !== null && roles.includes(cell.internal_role);
		const isReached = cell.rank ? holder.rank === cell.rank : isOfRole;

		if (isReached && !reached.has(holder.memberId)) {
			reached.set(holder.memberId, {
				holder,
				roles,
			});
		}
	}

	return [...reached.values()];
};

// Who keeps more than a lowered cell will give, through their other rank or roles, for "… houdt het, via Redacteur":
// their access without this cell, as private.member_access_level() would count it after the change.
const findKeepers = (cell: AccessCell, to: Access, roles: LoadedInternalRoles): Map<number, AccessKeeper> => {
	const keepers = new Map<number, AccessKeeper>();

	for (const reached of findReachedHolders(cell, roles.holders)) {
		// A rank's cell leaves the member's internal roles; a role's cell leaves their rank and their other roles.
		const other = cell.rank
			? getHighestAccess(roles.cells, cell.module, { roles: reached.roles })
			: getHighestAccess(roles.cells, cell.module, {
				rank: reached.holder.rank,
				roles: reached.roles.filter((role) => role !== cell.internal_role),
			});

		if (ACCESS_ORDER.indexOf(other.access) > ACCESS_ORDER.indexOf(to)) {
			keepers.set(reached.holder.memberId, {
				name: reached.holder.name,
				via: other.via,
				access: other.access,
			});
		}
	}

	return keepers;
};

// Who a change of one cell to `to` affects, for the dialog before "Opslaan" on a role's page: a rank's cell everyone
// with that rank, an internal role's cell everyone with that role. When access is taken away, those who keep it through
// another rank or role are counted apart. `roles` is who holds which internal role and the access table, as the page
// loaded them. The page awaits it when you click.
export const loadAffectedMembers = async (cell: AccessCell, to: Access, roles: LoadedInternalRoles): Promise<AffectedMembers> => {
	const isLowered = ACCESS_ORDER.indexOf(to) < ACCESS_ORDER.indexOf(cell.access);
	const keepers = isLowered ? findKeepers(cell, to, roles) : new Map<number, AccessKeeper>();
	const kept = [...keepers.values()];

	if (cell.rank) {
		// A few more faces than shown, so the faces of those who keep it can be left out.
		const { data, count } = await getSupabase()
			.from('members')
			.select('id, discord_avatar_url', { count: 'exact' })
			.eq('rank', cell.rank)
			.limit(FACES + keepers.size)
			.throwOnError();
		const losing = data.filter((member) => !keepers.has(member.id));

		return {
			count: (count ?? 0) - keepers.size,
			people: losing.slice(0, FACES).map((member) => ({ src: member.discord_avatar_url ?? undefined })),
			kept,
		};
	}

	const reached = findReachedHolders(cell, roles.holders).filter((held) => !keepers.has(held.holder.memberId));

	return {
		count: reached.length,
		people: reached.slice(0, FACES).map((held) => ({ src: held.holder.avatarUrl })),
		kept,
	};
};

// What a role does with a module after one saved change, in the toast: "bewerkt nu Inhoud".
const describeSavedAccess = (change: AccessChange): string => {
	const moduleLabel = getModuleLabel(change.cell.module);

	if (change.to === 'edit') {
		return `${change.name} bewerkt nu ${moduleLabel}.`;
	}

	if (change.to === 'read') {
		return `${change.name} leest nu ${moduleLabel}.`;
	}

	return `${change.name} ziet ${moduleLabel} nu niet meer.`;
};

// Saves the changed cells together: "Opslaan" in the dialog on a role's page. The roles, what a role gives on
// "Interne rollen" and the log all change, so everything under 'access' loads again.
export const useSaveAccess = () => useSave({
	save: (changes: AccessChange[]) => getSupabase().rpc('save_module_access', {
		changes: changes.map((change) => ({
			id: change.cell.id,
			access: change.to,
		})),
	}).throwOnError(),
	success: (changes) => {
		const [change] = changes;

		return changes.length === 1 && change ? `Opgeslagen. ${describeSavedAccess(change)}` : 'Toegang opgeslagen. Het geldt meteen.';
	},
	failure: 'Niet opgeslagen. Probeer het opnieuw.',
	refresh: [['access']],
});
