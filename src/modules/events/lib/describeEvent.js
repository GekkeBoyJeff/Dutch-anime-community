// An event in words: what it costs, its day and hours, that it is full.

import { formatDate, formatDateTitle, formatTimeSpan } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';

// What it costs to come to an event, as people read it: the amount with how it is paid ("€ 3,00 · aan de deur"), the
// contribution's own words when it has no amount, or "Gratis" without a contribution. The event's page, its card and
// its row in the agenda on the site, the event's "Overzicht", the sign-up sheets and the calendar file all show the
// price. Written once, they all say the same, and the amount is the same as the price search engines read in the page's
// structured data.
export const formatContribution = (contribution, contributionCents) => {
	if (!contribution) {
		return 'Gratis';
	}

	if (contributionCents === null) {
		return contribution;
	}

	return `${formatEuros(contributionCents)} · ${contribution}`;
};

// The day and the hours of an event as a member reads them: "Zo 29 nov · 13:00 – 18:00", or "Za 21 nov · 20:00" when it
// has no end. An event's page and its card under "Op de planning" on Start write the same line, so it is written once.
export const formatEventDateLine = (startsAt, endsAt) => {
	const times = endsAt ? formatTimeSpan(startsAt, endsAt) : formatDate(startsAt, 'time');

	return `${formatDateTitle(startsAt, 'shortWeekdayShortDay')} · ${times}`;
};

// A full event in a few words: "Vol · 3 op de wachtlijst", or "Vol" when nobody waits. The event lists in the dashboard
// and the sign-up say it the same way.
export const formatFull = (waiting) => (waiting > 0 ? `Vol · ${waiting} op de wachtlijst` : 'Vol');
