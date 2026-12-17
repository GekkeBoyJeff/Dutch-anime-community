// The roles of "Beheer › Rollen": the seven ranks from Discord and the three internal roles, each with what it may do
// per module and who has it, for the list of roles and the page of one role. Everyone with access to "Beheer" reads
// them (RLS on module_access, members, member_internal_roles and audit_log); a role's access changes through the access
// table's own save (useSaveAccess in access.ts), which loads these again.

import { queryOptions } from '@tanstack/react-query';

import type { AccessCell } from '@/data/access/access';
import { loadLastAccessChange } from '@/data/access/auditLog';
import { loadInternalRoles } from '@/data/access/internalRoles';
import type { LoadedInternalRoles } from '@/data/access/internalRoles';
import { getSupabase } from '@/data/supabase';
import { buildRoleUrl } from '@/lib/access/buildAccessUrls';
import { getRoleLabel, INTERNAL_ROLES } from '@/lib/access/internalRoles';
import type { InternalRole, RoleKey } from '@/lib/access/internalRoles';
import { MODULES, RANK_LABELS } from '@/lib/dashboardModules';
import type { ModuleKey, Rank } from '@/lib/dashboardModules';
import { formatList } from '@/lib/formatList';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';
import type { AuditLogItem } from '@/materials/dashboard/access/AuditLogTable/AuditLogTable';
import type { RoleHolder } from '@/materials/dashboard/access/InternalRolesPage/InternalRolesPage';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';

// The ranks from "Lid" to "Oyabun", in the order of RANK_LABELS.
const RANKS = Object.keys(RANK_LABELS) as Rank[];

// How many people "Wie" on a role's page shows.
const PEOPLE_SHOWN = 4;

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

const isRank = (key: string): key is Rank => RANKS.some((rank) => rank === key);

const isInternalRole = (key: string): key is InternalRole => INTERNAL_ROLES.some((entry) => entry.key === key);

// "1 persoon", "24 mensen", "4.512 mensen", or "Nog niemand".
const formatPeopleCount = (count: number): string => {
	if (count === 0) {
		return 'Nog niemand';
	}

	return count === 1 ? '1 persoon' : `${COUNT_FORMAT.format(count)} mensen`;
};

// The cells of one role, one per module.
const filterRoleCells = (cells: AccessCell[], role: RoleKey): AccessCell[] => cells.filter((cell) => (cell.rank ?? cell.internal_role) === role);

// What a role may do, in one line: "Bewerkt Evenementen en Cons · leest Inhoud", or "Bewerkt alles". Start is left
// out, because everyone has it, and so is a module without cells (Berichten), whose access the database decides.
const describeRoleAccess = (roleCells: AccessCell[], isRankRole: boolean): string => {
	const modules = MODULES.filter((module) => module.key !== 'start' && roleCells.some((cell) => cell.module === module.key));
	const getAccess = (key: ModuleKey) => roleCells.find((cell) => cell.module === key)?.access ?? 'none';
	const edited = modules.filter((module) => getAccess(module.key) === 'edit').map((module) => module.label);
	const read = modules.filter((module) => getAccess(module.key) === 'read').map((module) => module.label);

	if (edited.length === modules.length) {
		return 'Bewerkt alles';
	}

	const parts: string[] = [];

	if (edited.length > 0) {
		parts.push(`Bewerkt ${formatList(edited)}`);
	}

	if (read.length > 0) {
		parts.push(`${parts.length > 0 ? 'leest' : 'Leest'} ${formatList(read)}`);
	}

	if (parts.length > 0) {
		return parts.join(' · ');
	}

	return isRankRole ? 'Alleen Start en Jij' : 'Geeft nog niets';
};

// How many members have one rank: the database counts them, without sending the rows. The database gives every member
// with a rank its access, whether they have signed in yet or not.
const countRank = async (rank: Rank): Promise<number> => {
	const { count } = await getSupabase()
		.from('members')
		.select('id', {
			count: 'exact',
			head: true,
		})
		.eq('rank', rank)
		.throwOnError();

	return count ?? 0;
};

// The rows of the list, as ListItem shows them: the ranks, then the internal roles.
const loadRoles = async () => {
	const [{ holders, cells }, rankCounts] = await Promise.all([
		loadInternalRoles(),
		Promise.all(RANKS.map(countRank)),
	]);
	const toItem = (role: RoleKey, name: string, count: number): ListItemProps => ({
		title: name,
		sub: describeRoleAccess(filterRoleCells(cells, role), isRank(role)),
		value: formatPeopleCount(count),
		url: buildRoleUrl(role),
	});

	return {
		ranks: RANKS.map((rank, index) => toItem(rank, RANK_LABELS[rank], rankCounts[index] ?? 0)),
		internalRoles: INTERNAL_ROLES.map((entry) => toItem(entry.key, entry.label, holders.filter((held) => held.role === entry.key).length)),
	};
};

// Every role for "Beheer › Rollen": the ranks, then the internal roles, each with what it may do and how many have it.
export const rolesQuery = () => queryOptions({
	queryKey: ['access', 'roles'],
	queryFn: loadRoles,
});

// Everything a role's page shows: its name, where it comes from, its cell per module, how many have it and the first
// few of them, its newest change in the log; and who holds which internal role and the whole access table, to say what
// a change does and which of the viewer's own cells give them Beheer.
export type LoadedRole = LoadedInternalRoles & {
	key: RoleKey;
	name: string;
	// A rank from Discord, or an internal role given in Beheer.
	isRank: boolean;
	// The role's own cells, one per module.
	roleCells: AccessCell[];
	// "3 mensen".
	countText: string;
	people: PeopleListItem[];
	lastChange?: AuditLogItem;
};

// Who has a rank, for "Wie": how many, and the first few by name with their face.
const loadRankPeople = async (rank: Rank) => {
	const { data, count } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, discord_avatar_url', { count: 'exact' })
		.eq('rank', rank)
		.order('discord_name')
		.order('id')
		.limit(PEOPLE_SHOWN)
		.throwOnError();

	return {
		countText: formatPeopleCount(count ?? 0),
		members: data.map((member) => ({
			id: member.id,
			name: member.display_name ?? member.discord_name,
			avatarUrl: member.discord_avatar_url ?? undefined,
		})),
	};
};

// The internal roles a member of a rank also has, under their name in "Wie": "Ook Penningmeester".
const describeOtherRoles = (memberId: number, holders: RoleHolder[]): string | undefined => {
	const roles = holders.filter((held) => held.memberId === memberId).map((held) => getRoleLabel(held.role));

	return roles.length > 0 ? `Ook ${formatList(roles)}` : undefined;
};

// Who has an internal role, for "Wie": how many, and the first few, oldest first, each with their rank.
const findRolePeople = (role: InternalRole, holders: RoleHolder[]) => {
	const roleHolders = holders.filter((held) => held.role === role);

	return {
		countText: formatPeopleCount(roleHolders.length),
		people: roleHolders.slice(0, PEOPLE_SHOWN).map((held): PeopleListItem => ({
			key: String(held.memberId),
			name: held.name,
			avatar: { src: held.avatarUrl },
			sub: `${RANK_LABELS[held.rank]} in Discord`,
		})),
	};
};

// One role, by the key in its page's ?id=; null for a key that is no rank and no internal role.
const loadRole = async (key: string): Promise<LoadedRole | null> => {
	if (isRank(key)) {
		const [roles, lastChange, rankPeople] = await Promise.all([
			loadInternalRoles(),
			loadLastAccessChange('rank', key),
			loadRankPeople(key),
		]);

		return {
			...roles,
			roleCells: filterRoleCells(roles.cells, key),
			countText: rankPeople.countText,
			people: rankPeople.members.map((member): PeopleListItem => ({
				key: String(member.id),
				name: member.name,
				avatar: { src: member.avatarUrl },
				sub: describeOtherRoles(member.id, roles.holders),
			})),
			key,
			name: RANK_LABELS[key],
			isRank: true,
			lastChange,
		};
	}

	if (!isInternalRole(key)) {
		return null;
	}

	const [roles, lastChange] = await Promise.all([
		loadInternalRoles(),
		loadLastAccessChange('internal_role', key),
	]);

	return {
		...roles,
		...findRolePeople(key, roles.holders),
		roleCells: filterRoleCells(roles.cells, key),
		key,
		name: getRoleLabel(key),
		isRank: false,
		lastChange,
	};
};

// One role for its page, at /dashboard/beheer/rol/?id=yakuza.
export const roleQuery = (key: string) => queryOptions({
	queryKey: ['access', 'roles', key],
	queryFn: () => loadRole(key),
});
