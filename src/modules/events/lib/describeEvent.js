// An event in words: what it costs, its day and hours, that it is full, and who goes.

import { formatDate, formatDateTitle, formatTimeSpan } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { formatList } from '@/lib/formatList';
import { formatPeople } from '@/lib/formatPeople';
import type { WhoGoes } from '@/modules/events/data/whoGoes';

// What it costs to come to an event, as people read it: the amount with how it is paid ("€ 3,00 · aan de deur"), the
// contribution's own words when it has no amount, or "Gratis" without a contribution. The event's page, its card and
// its row in the agenda on the site, the event's "Overzicht", the sign-up sheets and the calendar file all show the
// price. Written once, they all say the same, and the amount is the same as the price search engines read in the page's
// structured data.
export const formatContribution = (contribution: string | null, contributionCents: number | null): string => {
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
export const formatEventDateLine = (startsAt: Date, endsAt?: Date): string => {
	const times = endsAt ? formatTimeSpan(startsAt, endsAt) : formatDate(startsAt, 'time');

	return `${formatDateTitle(startsAt, 'shortWeekdayShortDay')} · ${times}`;
};

// A full event in a few words: "Vol · 3 op de wachtlijst", or "Vol" when nobody waits. The event lists in the dashboard
// and the sign-up say it the same way.
export const formatFull = (waiting: number): string => (waiting > 0 ? `Vol · ${waiting} op de wachtlijst` : 'Vol');

// The verb after one person and after more: 'gaat' and 'gaan', or 'was er' and 'waren er'.
export type GoingVerbs = {
	one: string;
	many: string;
};

// Who goes, or went, to an event in one sentence: the first two who show their name, then the rest counted ("Noor, Daan
// en 22 anderen gaan"). Without a name to show, only the number ("16 mensen waren er"). The sign-up of a coming event
// and the page of one that took place say it the same way, each in its own tense.
export const formatGoingSentence = (whoGoes: WhoGoes, verbs: GoingVerbs): string => {
	const names = whoGoes.faces.slice(0, 2).map((face) => face.name);
	const others = whoGoes.going - names.length;

	if (names.length === 0) {
		return `${formatPeople(whoGoes.going)} ${whoGoes.going === 1 ? verbs.one : verbs.many}`;
	}

	if (others === 0) {
		return `${formatList(names)} ${names.length === 1 ? verbs.one : verbs.many}`;
	}

	return `${formatList([...names, `${others} ${others === 1 ? 'ander' : 'anderen'}`])} ${verbs.many}`;
};
