// What: the internal roles (as the database names them, and their Dutch name, icon and what each one gives), a role of
// Beheer as a rank or an internal role, and the Dutch words for the access levels.
// Why: "Rollen", a role's page, "Interne rollen", "Logboek", the line under your name in the menu and Het team all write
// them, so they say the same thing everywhere. A rank's name comes from RANK_LABELS in src/lib/dashboardModules.ts.
// Use: const label = getRoleLabel(holder.role); getRoleName('head_yakuza') → "Hoofd yakuza"; or ACCESS_LABELS[access] →
// "Bewerken".

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, Rank } from '@/lib/dashboardModules';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Database } from '@/types/database.types';

// An internal role as the database names it ('treasurer' for "Penningmeester").
export type InternalRole = Database['public']['Enums']['internal_role'];

// A role of "Beheer › Rollen" as its page's ?id= names it: a rank from Discord ('yakuza') or an internal role
// ('editor'). The two never share a name.
export type RoleKey = Rank | InternalRole;

// One internal role as Beheer shows it.
type InternalRoleEntry = {
	key: InternalRole;
	// Its name, as a title ("Penningmeester").
	label: string;
	icon: IconName;
	// What it gives, in a sentence, under "Wat een interne rol geeft".
	description: string;
	// What it gives, in a word or two, on its choice in "Interne rol geven".
	short: string;
};

// The three internal roles, in the order Beheer lists them.
export const INTERNAL_ROLES: InternalRoleEntry[] = [
	{
		key: 'editor',
		label: 'Redacteur',
		icon: 'layers',
		description: 'Inhoud, Evenementen en Cons bewerken; pagina’s ter goedkeuring',
		short: 'Inhoud, Evenementen, Cons',
	},
	{
		key: 'treasurer',
		label: 'Penningmeester',
		icon: 'euro',
		description: 'Geld bewerken',
		short: 'Geld',
	},
	{
		key: 'web_developer',
		label: 'Web-developer',
		icon: 'file',
		description: 'Pagina’s toevoegen, verwijderen en goedkeuren · alleen de oyabun geeft deze',
		short: 'Pagina’s',
	},
];

// The name of one internal role ("Redacteur").
export const getRoleLabel = (role: InternalRole): string => INTERNAL_ROLES.find((entry) => entry.key === role)?.label ?? role;

// Whether a role is a rank rather than an internal role.
const isRank = (role: RoleKey): role is Rank => role in RANK_LABELS;

// The name of any role, a rank ("Hoofd yakuza") or an internal role ("Redacteur").
export const getRoleName = (role: RoleKey): string => (isRank(role) ? RANK_LABELS[role] : getRoleLabel(role));

// The access levels as Beheer writes them.
export const ACCESS_LABELS: Record<Access, string> = {
	edit: 'Bewerken',
	read: 'Lezen',
	none: 'Geen toegang',
};
