// What: an edition's name without its convention's in front: "Zomer 2027" for the edition "Dutch Comic Con Zomer 2027"
// of Dutch Comic Con. An edition named only after its year gets the month and year it starts instead, once it has a
// date: "Mei 2027" for "AnimeCon 2027". An edition named otherwise keeps its whole name.
// Why: a convention's page, the list of Cons and the dashboard search name an edition beside its convention, whose name
// already stands there, and should name it the same way; "2027" alone would not say when in the year it is.
// Use: getEditionName(event.name, convention.name, event.starts_at)

import { formatDate } from '@/lib/formatDates';

export const getEditionName = (eventName: string, conventionName: string, startsAt: string | null): string => {
	const rest = eventName.slice(conventionName.length).trim();
	const isNamedAfterConvention = eventName.toLowerCase().startsWith(conventionName.toLowerCase());

	if (!isNamedAfterConvention || !rest) {
		return eventName;
	}

	if (startsAt !== null && /^\d{4}$/.test(rest)) {
		const monthWithYear = formatDate(startsAt, 'monthWithYear');

		return `${monthWithYear.charAt(0).toUpperCase()}${monthWithYear.slice(1)}`;
	}

	return rest;
};
