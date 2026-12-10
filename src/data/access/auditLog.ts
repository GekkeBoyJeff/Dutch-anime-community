// The audit log: every step of every module as "Beheer › Logboek" lists it, and the one loader both log pages read
// ("Leden › Logboek" asks loadLogSteps for its own module). The database writes the log itself (triggers), names each
// step's module, and nobody can change it; RLS shows the whole log to anyone with access to "Beheer", and the steps of
// its own module to "Leden".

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
// other member of a link.
const describeLogStep = (step: Tables<'audit_log'>, people: Map<number, LogPerson>): string => {
	const { action, details } = step;
	const subject = getLogPerson(people, step.subject_member_id).name;
	const other = getLogPerson(people, Number(getDetailText(details, 'other_member_id'))).name;
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const role = getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const kind = LINK_KIND_LABELS[getDetailText(details, 'kind') as LinkKind] ?? '';

	switch (action) {
		case 'module_access_changed':
			return describeCellChange(details);
		case 'internal_role_granted':
			return `Gaf ${subject} de interne rol ${role}`;
		case 'internal_role_revoked':
			return `Haalde de interne rol ${role} af bij ${subject}`;
		case 'warn_given':
			return [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · ');
		case 'warn_revoked':
			return `${colour} warn van ${subject} ingetrokken`;
		case 'ban_given':
			return [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · ');
		case 'ban_lifted':
			return `Ban van ${subject} opgeheven`;
		case 'note_added':
			return `Notitie bij ${subject}`;
		case 'note_removed':
			return `Notitie bij ${subject} verwijderd`;
		case 'link_added':
			return [`Koppeling ${subject} en ${other}`, kind.toLowerCase()].filter(Boolean).join(' · ');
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
			moduleKey: step.module ?? undefined,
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
