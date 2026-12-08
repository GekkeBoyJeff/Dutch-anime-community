// What: loads the newest moderation steps of the audit log (warns, bans, notes, links), each as who did it and a short
// Dutch sentence of what they did, with the filter it belongs to, as a query.
// Why: "Leden › Logboek" lists them; the page only searches and filters what this loads.
// Use: const log = useQuery(logQuery());

import { queryOptions } from '@tanstack/react-query';

import { getDetailText } from '@/lib/getDetailText';
import { AMELIA, getLogPerson, loadLogPeople } from '@/lib/loadLogPeople';
import type { LogPerson } from '@/lib/loadLogPeople';
import { getSupabase } from '@/lib/supabase';

import type { LinkKind } from '../../_parts/linkKinds';
import { LINK_KIND_LABELS } from '../../_parts/linkKinds';

// The filters of the log; a note belongs to none of them but "Alles".
export type MemberLogFilter = 'all' | 'warns' | 'bans' | 'links';

// One step as the log shows it.
type MemberLogRow = {
	id: number;
	createdAt: string;
	who: string;
	whoAvatarUrl?: string;
	what: string;
	group: MemberLogFilter;
};

// The newest steps the page loads; the search and filters work on these.
const LOG_LIMIT = 300;

// One step as a short Dutch sentence ("Rode warn voor Name Surname · ticket-0418"), and the filter it belongs to.
const buildLogSentence = (action: string, subject: string, details: unknown, people: Map<number, LogPerson>): { what: string; group: MemberLogFilter } => {
	const colour = getDetailText(details, 'colour') === 'red' ? 'Rode' : 'Gele';
	const ticket = getDetailText(details, 'ticket');
	const other = getLogPerson(people, Number(getDetailText(details, 'other_member_id'))).name;
	const kind = LINK_KIND_LABELS[getDetailText(details, 'kind') as LinkKind] ?? '';

	switch (action) {
		case 'warn_given':
			return {
				what: [`${colour} warn voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'warns',
			};
		case 'warn_revoked':
			return {
				what: `${colour} warn van ${subject} ingetrokken`,
				group: 'warns',
			};
		case 'ban_given':
			return {
				what: [`Ban voor ${subject}`, ticket].filter(Boolean).join(' · '),
				group: 'bans',
			};
		case 'ban_lifted':
			return {
				what: `Ban van ${subject} opgeheven`,
				group: 'bans',
			};
		case 'link_added':
			return {
				what: `Koppeling ${subject} en ${other} · ${kind.toLowerCase()}`,
				group: 'links',
			};
		case 'link_removed':
			return {
				what: `Koppeling ${subject} en ${other} weggehaald`,
				group: 'links',
			};
		case 'note_removed':
			return {
				what: `Notitie bij ${subject} verwijderd`,
				group: 'all',
			};
		default:
			return {
				what: `Notitie bij ${subject}`,
				group: 'all',
			};
	}
};

// Loads the steps and the names and photos of everyone they mention.
const loadLog = async (): Promise<MemberLogRow[]> => {
	const supabase = getSupabase();
	const { data: steps, error } = await supabase
		.from('audit_log')
		.select('id, created_at, action, actor_member_id, subject_member_id, details')
		.in('action', ['warn_given', 'warn_revoked', 'ban_given', 'ban_lifted', 'note_added', 'note_removed', 'link_added', 'link_removed'])
		.order('created_at', { ascending: false })
		.order('id', { ascending: false })
		.limit(LOG_LIMIT);

	if (error) {
		throw error;
	}

	const people = await loadLogPeople(steps);

	return steps.map((step) => {
		const actor = step.actor_member_id ? getLogPerson(people, step.actor_member_id) : AMELIA;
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

// The log under the key ['members', 'log'], so every save in "Leden" (a warn, a ban, a note, a link) loads it again
// too.
export const logQuery = () => queryOptions({
	queryKey: ['members', 'log'],
	queryFn: loadLog,
});
