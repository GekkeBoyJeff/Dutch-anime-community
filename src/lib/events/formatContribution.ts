// What: what it costs to come to an event, as people read it: the amount with how it is paid ("€ 3,00 · aan de
// deur"), the contribution's own words when it has no amount, or "Gratis" without a contribution.
// Why: the event's page, its card and its row in the agenda on the site, the event's "Overzicht", the sign-up sheets
// and the calendar file all show the price. Written once, they all say the same, and the amount is the same as the
// price search engines read in the page's structured data.
// Use: formatContribution(event.contribution, event.contribution_cents) → "€ 3,00 · aan de deur"

import { formatEuros } from '@/lib/formatEuros';

export const formatContribution = (contribution: string | null, contributionCents: number | null): string => {
	if (!contribution) {
		return 'Gratis';
	}

	if (contributionCents === null) {
		return contribution;
	}

	return `${formatEuros(contributionCents)} · ${contribution}`;
};
