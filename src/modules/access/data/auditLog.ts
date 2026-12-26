// The audit log: every step of every module as "Beheer › Logboek" lists it, the one loader both log pages read
// ("Leden › Logboek" asks loadLogSteps for its own module), and the newest change of a role's access for its page. The
// database writes the log itself (its triggers, and the send of "Melding versturen"), names each step's module, and
// nobody can change it; RLS shows the whole log to anyone with access to "Beheer", and the steps of its own module to
// "Leden".

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { Access, InternalRole, ModuleKey, Rank, RoleKey } from '@/data/viewer';
import { getModuleLabel } from '@/lib/dashboardModules';
import { formatEuros } from '@/lib/formatEuros';
import { formatPeople } from '@/lib/formatPeople';
import { ACCESS_LABELS, getRoleLabel, RANK_LABELS } from '@/lib/ranksAndRoles';
import { getDetailText } from '@/modules/access/lib/getDetailText';
import type { LinkKind } from '@/modules/members/data/dossier';
import { LINK_KIND_LABELS } from '@/modules/members/lib/linkKinds';
import type { Tables } from '@/types/database.types';

// One step of the audit log.
export type AuditLogItem = {
	// A key that stays the same for this step.
	id: number;
	// When it happened, as stored; the table writes it as "Vandaag 9:07" or "5 mrt, 14:20".
	createdAt: string;
	// Who did it: "Name Surname (@name_surname)", "Amelia" or "Database".
	who: string;
	// Their photo. Defaults to none: Amelia shows.
	whoAvatarUrl?: string;
	// What was done, as a short sentence: "Rode warn voor Name Surname".
	what: string;
	// The module it belongs to, on a tag in the column "Module": "Leden". Defaults to none; when no step has one, the
	// column is left out.
	module?: string;
	// The value of the filter it shows under besides "Alles", one of the table's filters. Defaults to none: it shows
	// only under "Alles".
	filter?: string;
};

// A step of the audit log, as far as it names members.
type LogStepMembers = {
	actor_member_id: number | null;
	subject_member_id: number | null;
	details: unknown;
};

// A member row, as far as the log names it.
type LogMember = {
	display_name: string | null;
	discord_name: string;
	discord_handle: string;
	discord_id: string;
	deleted_at: string | null;
};

// A member as the log shows them.
type LogPerson = {
	// "Name Surname (@name_surname)", "@name_surname" when the name is the username itself, or
	// "Verwijderd lid · 123456789012345678" for a deleted account.
	name: string;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
};

// A member the log cannot find: a step without one, or an id the loaded people do not hold.
const DELETED_MEMBER: LogPerson = { name: 'Verwijderd lid' };

// The name of a member in the log: the name the row has, with the username after it, or the Discord ID after it when
// the account was deleted. Deleting an account wipes the member's name and username but keeps their Discord ID, as the
// deletion promises ("Het staat dan alleen op je Discord-ID"), so that ID is what the log can still show of them.
const buildLogName = (member: LogMember): string => {
	const name = member.display_name ?? member.discord_name;

	// delete_my_account marks the row and keeps only the Discord ID of the person.
	if (member.deleted_at !== null) {
		return `${name} · ${member.discord_id}`;
	}

	if (name === member.discord_handle) {
		return `@${member.discord_handle}`;
	}

	return `${name} (@${member.discord_handle})`;
};

// The members that steps of the log mention (who did it, who it is about, the other member of a link), each with the
// name the log shows, so both log pages name people the same way.
const loadLogPeople = async (steps: LogStepMembers[]): Promise<Map<number, LogPerson>> => {
	const ids = new Set<number>();

	for (const step of steps) {
		for (const id of [step.actor_member_id, step.subject_member_id, Number(getDetailText(step.details, 'other_member_id'))]) {
			if (id) {
				ids.add(id);
			}
		}
	}

	const { data: members } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, discord_handle, discord_id, discord_avatar_url, deleted_at')
		.in('id', [...ids])
		.throwOnError();

	return new Map(members.map((member) => [member.id, {
		name: buildLogName(member),
		avatarUrl: member.discord_avatar_url ?? undefined,
	}]));
};

// The member of an id in a step, as the log shows them, or "Verwijderd lid" when there is none to find.
const getLogPerson = (people: Map<number, LogPerson>, id: number | null): LogPerson => {
	if (id === null) {
		return DELETED_MEMBER;
	}

	return people.get(id) ?? DELETED_MEMBER;
};

// A step as AuditLogTable shows it, with the action it records and the module the database names for it.
type LogStep = AuditLogItem & {
	action: string;
	moduleKey: ModuleKey;
};

// The newest steps a log loads; the search and filters work on these.
const LOG_LIMIT = 300;

// An unban comes from Amelia, after the unban server, so she is the one who did it. She has no photo here: without
// one, the avatar shows her.
const AMELIA: LogPerson = { name: 'Amelia' };

// A step without a member other than an unban was done in the database itself, such as a migration.
const DATABASE: LogPerson = { name: 'Database' };

// The module of a changed cell, from which access to which: "Geld van Bewerken naar Lezen".
const describeAccessChange = (details: unknown): string => {
	const moduleLabel = getModuleLabel(getDetailText(details, 'module') as ModuleKey);
	const from = ACCESS_LABELS[getDetailText(details, 'from') as Access];
	const to = ACCESS_LABELS[getDetailText(details, 'to') as Access];

	return `${moduleLabel} van ${from} naar ${to}`;
};

// The rank or role and the module of a changed cell: "Yakuza: Geld van Bewerken naar Lezen".
const describeCellChange = (details: unknown): string => {
	const rank = getDetailText(details, 'rank');
	const holder = rank ? RANK_LABELS[rank as Rank] : getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);

	return `${holder}: ${describeAccessChange(details)}`;
};

// One step as a short Dutch sentence ("Gaf Kiwi de interne rol Redacteur"), naming the member it is about and the
// other member of a link.
const describeLogStep = (step: Tables<'audit_log'>, people: Map<number, LogPerson>): string => {
	const { action, details } = step;
	const subject = getLogPerson(people, step.subject_member_id).name;
	const other = getLogPerson(people, Number(getDetailText(details, 'other_member_id'))).name;
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const role = getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const kind = LINK_KIND_LABELS[getDetailText(details, 'kind') as LinkKind];

	switch (action) {
		case 'module_access_changed':
			return describeCellChange(details);
		case 'internal_role_granted':
			return `Gaf ${subject} de interne rol ${role}`;
		case 'internal_role_revoked':
			return `Haalde de interne rol ${role} af bij ${subject}`;
		case 'warn_given':
			return `${colour} warn voor ${subject}`;
		case 'warn_revoked':
			return `${colour} warn van ${subject} ingetrokken`;
		case 'ban_given':
			return `Ban voor ${subject}`;
		case 'ban_lifted':
			return `Ban van ${subject} opgeheven`;
		case 'note_added':
			return `Notitie bij ${subject}`;
		case 'note_removed':
			return `Notitie bij ${subject} verwijderd`;
		case 'link_added':
			return `Koppeling ${subject} en ${other} · ${kind.toLowerCase()}`;
		case 'link_removed':
			return `Koppeling ${subject} en ${other} weggehaald`;
		case 'expense_claim_paid':
			return `Declaratie van ${subject} uitbetaald · ${formatEuros(Number(getDetailText(details, 'amount_cents')))}`;
		case 'event_published':
			return `Publiceerde ${getDetailText(details, 'name')}`;
		case 'post_published':
			return `Publiceerde ${getDetailText(details, 'title')}`;
		case 'page_version_approved':
			return `Keurde ${getDetailText(details, 'title')} goed`;
		case 'survey_sent':
			return `Verstuurde de enquête ${getDetailText(details, 'title')}`;
		case 'announcement_sent':
			return `Verstuurde de melding ${getDetailText(details, 'title')} naar ${formatPeople(Number(getDetailText(details, 'reached')))}`;
		default:
			return action;
	}
};

// The newest steps of the log, or only those of one module, each with who did it, a short Dutch sentence of what and
// the module the database names for it. "Beheer › Logboek" reads every step; "Leden › Logboek" asks for its own
// module, the steps its RLS policy gives it.
export const loadLogSteps = async (module?: ModuleKey): Promise<LogStep[]> => {
	let query = getSupabase()
		.from('audit_log')
		.select('id, created_at, action, module, actor_member_id, subject_member_id, details');

	if (module) {
		query = query.eq('module', module);
	}

	const { data: steps } = await query
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.limit(LOG_LIMIT)
		.throwOnError();

	const people = await loadLogPeople(steps);

	return steps.map((step) => {
		const nobody = step.action === 'ban_lifted' ? AMELIA : DATABASE;
		const actor = step.actor_member_id ? getLogPerson(people, step.actor_member_id) : nobody;

		return {
			id: step.id,
			createdAt: step.created_at,
			who: actor.name,
			whoAvatarUrl: actor.avatarUrl,
			action: step.action,
			what: describeLogStep(step, people),
			moduleKey: step.module,
		};
	});
};

// The newest change of one rank's or internal role's access, for "Laatst aangepast" on its page in "Beheer › Rollen":
// who made it, which module it changed from which access to which, and when; undefined when it never changed. The
// database writes the rank or the role of each changed cell in the step's details (log_module_access_change).
export const loadLastAccessChange = async (column: 'rank' | 'internal_role', role: RoleKey): Promise<AuditLogItem | undefined> => {
	const { data: steps } = await getSupabase()
		.from('audit_log')
		.select('id, created_at, actor_member_id, subject_member_id, details')
		.eq('action', 'module_access_changed')
		.eq(`details->>${column}`, role)
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.limit(1)
		.throwOnError();
	const [step] = steps;

	if (!step) {
		return undefined;
	}

	const people = await loadLogPeople(steps);
	const actor = step.actor_member_id ? getLogPerson(people, step.actor_member_id) : DATABASE;

	return {
		id: step.id,
		createdAt: step.created_at,
		who: actor.name,
		whoAvatarUrl: actor.avatarUrl,
		what: describeAccessChange(step.details),
	};
};

// Every step, with its module's name for the column "Module", and its module as the filter it shows under.
const loadAuditLog = async () => {
	const steps = await loadLogSteps();

	return steps.map((step) => ({
		...step,
		module: getModuleLabel(step.moduleKey),
		filter: step.moduleKey,
	}));
};

// The newest steps for "Beheer › Logboek": who did it, a short Dutch sentence of what, and its module; AuditLogTable
// searches and filters these.
export const auditLogQuery = () => queryOptions({
	queryKey: ['access', 'log'],
	queryFn: loadAuditLog,
});
