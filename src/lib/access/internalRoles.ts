// What: the Dutch words for the internal roles (name, icon, what each one gives) and the access levels.
// Why: "Rollen", "Interne rollen", "Logboek" and the line under your name in the menu all write them, so they say the
// same thing everywhere. A rank's name comes from RANK_LABELS in src/lib/dashboardModules.ts.
// Use: const label = getRoleLabel(holder.role); or ACCESS_LABELS[access] → "Bewerken".

import type { Access } from '@/lib/dashboardModules';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Database } from '@/types/database.types';

// An internal role as the database names it ('treasurer' for "Penningmeester").
export type InternalRole = Database['public']['Enums']['internal_role'];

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
		description: 'Inhoud en Evenementen bewerken; pagina’s ter goedkeuring',
		short: 'Inhoud en Evenementen',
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

// The access levels as the access table on "Rollen" writes them.
export const ACCESS_LABELS: Record<Access, string> = {
	edit: 'Bewerken',
	read: 'Lezen',
	none: 'Geen toegang',
};
