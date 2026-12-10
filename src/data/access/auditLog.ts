// The audit log: every step of every module as "Beheer › Logboek" lists it, and the one loader both log pages read
// ("Leden › Logboek" passes its moderation steps to loadLogSteps). The database writes the log itself (triggers) and
// nobody can change it; RLS shows the whole log to anyone with access to "Beheer", and only the moderation steps to
// "Leden".

import { queryOptions } from '@tanstack/react-query';

import { LINK_KIND_LABELS } from '@/data/members/links';
import type { LinkKind } from '@/data/members/links';
import { getLogPerson, loadLogPeople } from '@/data/members/logPeople';
import type { LogPerson } from '@/data/members/logPeople';
import { getSupabase } from '@/data/supabase';
import { getDetailText } from '@/lib/access/getDetailText';
import type { InternalRole } from '@/lib/access/internalRoles';
import { ACCESS_LABELS, getRoleLabel } from '@/lib/access/internalRoles';
import { getModuleLabel, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, ModuleKey, Rank } from '@/lib/dashboardModules';
import { formatEuros } from '@/lib/formatEuros';
import type { AuditLogItem } from '@/materials/dashboard/access/AuditLogTable/AuditLogTable';
import type { Tables } from '@/types/database.types';

// A step as AuditLogTable shows it, with the action it records and the module it belongs to (none for an action the
// log does not describe yet), which the filters of the log pages read.
type LogStep = AuditLogItem & {
	action: string;
	moduleKey?: ModuleKey;
};

// The newest steps a log loads; the search and filters work on these.
const LOG_LIMIT = 300;

// An unban comes from Amelia, after the unban server, so she is the one who did it. She has no photo here: without
// one, the avatar shows her.
const AMELIA: LogPerson = { name: 'Amelia' };

// A step without a member other than an unban was done in the database itself, such as a migration.
const DATABASE: LogPerson = { name: 'Database' };

// The rank or role and the module of a changed cell: "Yakuza: Geld van Bewerken naar Lezen".
const describeCellChange = (details: unknown): string => {
	const rank = getDetailText(details, 'rank');
	const holder = rank ? RANK_LABELS[rank as Rank] : getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const moduleLabel = getModuleLabel(getDetailText(details, 'module') as ModuleKey);
	const from = ACCESS_LABELS[getDetailText(details, 'from') as Access];
	const to = ACCESS_LABELS[getDetailText(details, 'to') as Access];

	return `${holder}: ${moduleLabel} van ${from} naar ${to}`;
};

// One step as a short Dutch sentence ("Gaf Kiwi de interne rol Redacteur"), naming the member it is about and the
// other member of a link, and the module it belongs to.
const describeLogStep = (step: Tables<'audit_log'>, people: Map<number, LogPerson>): { what: string; moduleKey?: ModuleKey } => {
	const { action, details } = step;
	const subject = getLogPerson(people, step.subject_member_id).name;
	const other = getLogPerson(people, Number(getDetailText(details, 'other_member_id'))).name;
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const role = getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const kind = LINK_KIND_LABELS[getDetailText(details, 'kind') as LinkKind] ?? '';

	switch (action) {
		case 'module_access_changed':
			return {
				what: describeCellChange(details),
				moduleKey: 'manage',
			};
		case 'internal_role_granted':
			return {
				what: `Gaf ${subject} de interne rol ${role}`,
				moduleKey: 'manage',
			};
		case 'internal_role_revoked':
			return {
				what: `Haalde de interne rol ${role} af bij ${subject}`,
				moduleKey: 'manage',
			};
		case 'warn_given':
			return {
				what: [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · '),
				moduleKey: 'members',
			};
		case 'warn_revoked':
			return {
				what: `${colour} warn van ${subject} ingetrokken`,
				moduleKey: 'members',
			};
		case 'ban_given':
			return {
				what: [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · '),
				moduleKey: 'members',
			};
		case 'ban_lifted':
			return {
				what: `Ban van ${subject} opgeheven`,
				moduleKey: 'members',
			};
		case 'note_added':
			return {
				what: `Notitie bij ${subject}`,
				moduleKey: 'members',
			};
		case 'note_removed':
			return {
				what: `Notitie bij ${subject} verwijderd`,
				moduleKey: 'members',
			};
		case 'link_added':
			return {
				what: `Koppeling ${subject} en ${other} · ${kind.toLowerCase()}`,
				moduleKey: 'members',
			};
		case 'link_removed':
			return {
				what: `Koppeling ${subject} en ${other} weggehaald`,
				moduleKey: 'members',
			};
		case 'expense_claim_paid':
			return {
				what: `Declaratie van ${subject} uitbetaald · ${formatEuros(Number(getDetailText(details, 'amount_cents')))}`,
				moduleKey: 'money',
			};
		case 'event_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'name')}`,
				moduleKey: 'events',
			};
		case 'post_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'title')}`,
				moduleKey: 'content',
			};
		case 'page_version_approved':
			return {
				what: `Keurde ${getDetailText(details, 'title')} goed`,
				moduleKey: 'content',
			};
		case 'survey_sent':
			return {
				what: `Verstuurde de enquête ${getDetailText(details, 'title')}`,
				moduleKey: 'content',
			};
		default:
			return { what: action };
	}
};

// The newest steps of the log, or only those of these actions, each with who did it, a short Dutch sentence of what and
// its module. "Beheer › Logboek" reads every step; "Leden › Logboek" passes its moderation steps, the ones its RLS
// policy gives it.
export const loadLogSteps = async (actions?: string[]): Promise<LogStep[]> => {
	let query = getSupabase()
		.from('audit_log')
		.select('id, created_at, action, actor_member_id, subject_member_id, details');

	if (actions) {
		query = query.in('action', actions);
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
			...describeLogStep(step, people),
		};
	});
};

// Every step, with its module's name for the column "Module": "Overig" for an action the log does not describe yet.
const loadAuditLog = async () => {
	const steps = await loadLogSteps();

	return steps.map((step) => ({
		...step,
		module: step.moduleKey ? getModuleLabel(step.moduleKey) : 'Overig',
	}));
};

// The newest steps for "Beheer › Logboek": who did it, a short Dutch sentence of what, and its module; the page only
// searches and filters these.
export const auditLogQuery = () => queryOptions({
	queryKey: ['access', 'log'],
	queryFn: loadAuditLog,
});
