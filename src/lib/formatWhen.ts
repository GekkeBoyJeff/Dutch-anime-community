// What: when something happened, as the dashboard writes it in its lists: "Vandaag 20:41", "Gisteren 18:02" or
// "17 nov" (with the year when it was not this year).
// Why: Leden (tickets, its log, a dossier), Beheer (its log, internal roles) and Inhoud (when a page, post or photo
// was last changed) use it, so they read the same.
// Use: formatWhen(ticket.created_at) → "Gisteren 18:02"; formatWhen(ticket.created_at, false) → "Gisteren".

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

const DAY_WITH_YEAR_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
});

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// How many calendar days ago a moment was: 0 today, 1 yesterday.
export const countDaysAgo = (moment: Date, now = new Date()): number => {
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const startOfThatDay = new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());

	return Math.round((startOfToday.getTime() - startOfThatDay.getTime()) / MILLISECONDS_PER_DAY);
};

// "Vandaag 20:41", "Gisteren 18:02", "17 nov" or "17 nov 2025". Without the time: "Vandaag", "Gisteren".
export const formatWhen = (value: string, hasTime = true): string => {
	const moment = new Date(value);
	const days = countDaysAgo(moment);
	const time = hasTime ? ` ${TIME_FORMAT.format(moment)}` : '';

	if (days === 0) {
		return `Vandaag${time}`;
	}

	if (days === 1) {
		return `Gisteren${time}`;
	}

	// Intl writes "17 nov." with a dot; the dashboard writes it without.
	if (moment.getFullYear() === new Date().getFullYear()) {
		return DAY_FORMAT.format(moment).replace('.', '');
	}

	return DAY_WITH_YEAR_FORMAT.format(moment).replace('.', '');
};
