// The editions of a convention in words: how many it has, how often it comes back, and an edition's name beside its
// convention's name.

import { formatDateTitle } from '@/lib/formatDates';

// How many editions a convention has, in words: "1 editie", "9 edities". "Cons", a convention's page, the search and
// "Nieuwe editie" all say it.
export const formatEditionCount = (count: number): string => (count === 1 ? '1 editie' : `${count} edities`);

// How often a convention comes back, in words: "Elk jaar" for once a year, "2 keer per jaar" for more. A convention's
// header and the choice "Hoe vaak" in its dialog write it the same way.
export const formatEditionsPerYear = (count: number): string => (count === 1 ? 'Elk jaar' : `${count} keer per jaar`);

// An edition's name without its convention's in front: "Zomer 2027" for the edition "Dutch Comic Con Zomer 2027" of
// Dutch Comic Con. An edition named only after its year gets the month and year it starts instead, once it has a date:
// "Mei 2027" for "AnimeCon 2027". An edition named otherwise keeps its whole name. A convention's page, the list of
// Cons and the dashboard search name an edition beside its convention, whose name already stands there, and should name
// it the same way; "2027" alone would not say when in the year it is.
export const getEditionName = (eventName: string, conventionName: string, startsAt: string | null): string => {
	const rest = eventName.slice(conventionName.length).trim();
	const isNamedAfterConvention = eventName.toLowerCase().startsWith(conventionName.toLowerCase());

	if (!isNamedAfterConvention || !rest) {
		return eventName;
	}

	if (startsAt !== null && /^\d{4}$/.test(rest)) {
		return formatDateTitle(startsAt, 'monthWithYear');
	}

	return rest;
};
