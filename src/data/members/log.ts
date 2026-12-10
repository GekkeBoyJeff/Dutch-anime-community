// The moderation steps of the audit log (warns, bans, notes, links), as "Leden › Logboek" lists them. The database
// writes the log itself and nobody can change it; RLS gives "Leden" only these steps ("Beheer › Logboek" has the rest).
// Every save in "Leden" writes a step, so it loads the log again.

import { queryOptions } from '@tanstack/react-query';

import { loadLogSteps } from '@/data/access/auditLog';

// The filters of the log; a note belongs to none of them but "Alles".
export type MemberLogFilter = 'all' | 'warns' | 'bans' | 'links';

// The eight steps "Leden" may read, the ones its RLS policy on audit_log names, each with the filter it shows under. A
// note shows only under "Alles".
const MODERATION_ACTIONS: Record<string, MemberLogFilter> = {
	warn_given: 'warns',
	warn_revoked: 'warns',
	ban_given: 'bans',
	ban_lifted: 'bans',
	note_added: 'all',
	note_removed: 'all',
	link_added: 'links',
	link_removed: 'links',
};

// The moderation steps, each with the filter it belongs to.
const loadLog = async () => {
	const steps = await loadLogSteps(Object.keys(MODERATION_ACTIONS));

	return steps.map((step) => ({
		...step,
		filter: MODERATION_ACTIONS[step.action] ?? 'all',
	}));
};

// The newest steps for "Leden › Logboek": who did it, a short Dutch sentence of what, and its filter; the page only
// searches and filters these.
export const logQuery = () => queryOptions({
	queryKey: ['members', 'log'],
	queryFn: loadLog,
});
