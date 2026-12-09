// What: loads the newest steps of the audit log, from every module, each as who did it, a short Dutch sentence of what
// they did, and the module it belongs to, as a query.
// Why: "Beheer › Logboek" lists them; the page only searches and filters what this loads. The database writes the log
// itself (triggers) and nobody can change it; RLS shows the whole log to anyone with access to Beheer.
// Use: const log = useQuery(auditLogQuery());

import { queryOptions } from '@tanstack/react-query';

import { MODULES, RANK_LABELS } from '@/lib/dashboardModules';
import type { Access, Rank } from '@/lib/dashboardModules';
import { formatEuros } from '@/lib/formatEuros';
import { getDetailText } from '@/lib/getDetailText';
import type { InternalRole } from '@/lib/internalRoles';
import { ACCESS_LABELS, getRoleLabel } from '@/lib/internalRoles';
import { AMELIA, getLogPerson, loadLogPeople } from '@/lib/loadLogPeople';
import type { LogPerson } from '@/lib/loadLogPeople';
import { getSupabase } from '@/lib/supabase';

// The module a step belongs to, which is also its filter.
export type AuditLogGroup = 'manage' | 'members' | 'money' | 'events' | 'content' | 'other';

// One step as the log shows it.
type AuditLogRow = {
	id: number;
	createdAt: string;
	who: string;
	whoAvatarUrl?: string;
	what: string;
	group: AuditLogGroup;
};

// The newest steps the page loads; the search and filters work on these.
const LOG_LIMIT = 300;

// A step without a member other than an unban was done in the database itself, such as a migration.
const DATABASE: LogPerson = { name: 'Database' };

// The rank or role and the module of a changed cell: "Yakuza: Geld van Bewerken naar Lezen".
const describeCellChange = (details: unknown): string => {
	const rank = getDetailText(details, 'rank');
	const holder = rank ? RANK_LABELS[rank as Rank] : getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const moduleKey = getDetailText(details, 'module');
	const moduleLabel = MODULES.find((entry) => entry.key === moduleKey)?.label ?? moduleKey;
	const from = ACCESS_LABELS[getDetailText(details, 'from') as Access];
	const to = ACCESS_LABELS[getDetailText(details, 'to') as Access];

	return `${holder}: ${moduleLabel} van ${from} naar ${to}`;
};

// One step as a short Dutch sentence ("Gaf Kiwi de interne rol Redacteur"), and the module it belongs to.
const buildLogSentence = (action: string, subject: string, details: unknown, people: Map<number, LogPerson>): { what: string; group: AuditLogGroup } => {
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const role = getRoleLabel(getDetailText(details, 'internal_role') as InternalRole);
	const other = getLogPerson(people, Number(getDetailText(details, 'other_member_id'))).name;

	switch (action) {
		case 'module_access_changed':
			return {
				what: describeCellChange(details),
				group: 'manage',
			};
		case 'internal_role_granted':
			return {
				what: `Gaf ${subject} de interne rol ${role}`,
				group: 'manage',
			};
		case 'internal_role_revoked':
			return {
				what: `Haalde de interne rol ${role} af bij ${subject}`,
				group: 'manage',
			};
		case 'warn_given':
			return {
				what: [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'members',
			};
		case 'warn_revoked':
			return {
				what: `${colour} warn van ${subject} ingetrokken`,
				group: 'members',
			};
		case 'ban_given':
			return {
				what: [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'members',
			};
		case 'ban_lifted':
			return {
				what: `Ban van ${subject} opgeheven`,
				group: 'members',
			};
		case 'note_added':
			return {
				what: `Notitie bij ${subject}`,
				group: 'members',
			};
		case 'note_removed':
			return {
				what: `Notitie bij ${subject} verwijderd`,
				group: 'members',
			};
		case 'link_added':
			return {
				what: `Koppeling ${subject} en ${other}`,
				group: 'members',
			};
		case 'link_removed':
			return {
				what: `Koppeling ${subject} en ${other} weggehaald`,
				group: 'members',
			};
		case 'expense_claim_paid':
			return {
				what: `Declaratie van ${subject} uitbetaald · ${formatEuros(Number(getDetailText(details, 'amount_cents')))}`,
				group: 'money',
			};
		case 'event_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'name')}`,
				group: 'events',
			};
		case 'post_published':
			return {
				what: `Publiceerde ${getDetailText(details, 'title')}`,
				group: 'content',
			};
		case 'page_version_approved':
			return {
				what: `Keurde ${getDetailText(details, 'title')} goed`,
				group: 'content',
			};
		default:
			return {
				what: action,
				group: 'other',
			};
	}
};

// Loads the steps and the names and photos of everyone they mention.
const loadAuditLog = async (): Promise<AuditLogRow[]> => {
	const supabase = getSupabase();
	const { data: steps, error } = await supabase
		.from('audit_log')
		.select('id, created_at, action, actor_member_id, subject_member_id, details')
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.limit(LOG_LIMIT);

	if (error) {
		throw error;
	}

	const people = await loadLogPeople(steps);

	return steps.map((step) => {
		const nobody = step.action === 'ban_lifted' ? AMELIA : DATABASE;
		const actor = step.actor_member_id ? getLogPerson(people, step.actor_member_id) : nobody;
		const subject = getLogPerson(people, step.subject_member_id).name;

		return {
			id: step.id,
			createdAt: step.created_at,
			who: actor.name,
			whoAvatarUrl: actor.avatarUrl,
			...buildLogSentence(step.action, subject, step.details, people),
		};
	});
};

// The log under the key ['manage', 'log'], so every save in "Beheer" (a role, the access table) loads it again too.
export const auditLogQuery = () => queryOptions({
	queryKey: ['manage', 'log'],
	queryFn: loadAuditLog,
});
