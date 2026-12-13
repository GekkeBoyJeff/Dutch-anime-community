// The signed-in member's badges, for the card "Badges" on "Jij" and the page "Jij › Badges": one for every con where
// their card was scanned at the DAC stand, and the next con where they can get one. A member may not read conventions,
// so both come from functions that give only what a badge shows: my_badges() and my_next_con(). A scan is made at the
// stand on another device, and nothing here saves.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { formatDate, formatDaysWithMonth, formatShortDay } from '@/lib/formatDates';
import type { StampTone } from '@/materials/components/Stamp/Stamp';

// One badge, in the words its stamps show.
export type OwnBadge = {
	// The con, which tells the badges apart.
	eventId: number;
	// The short name of its convention: "DCC".
	shortName: string;
	// The con's year in short, under the short name on a small stamp: "’25".
	shortYear: string;
	// The colour of its stamp, the same on every screen.
	tone: StampTone;
	// Which edition, with its year: "Winter ’25"; only the year when the con's name says no more than its
	// convention's: "2026".
	edition: string;
	// The short name with the edition: "DCC winter", or "HMIA".
	name: string;
	// The day the card was first scanned there: "21 mrt" this year, "14 dec 2025" in another.
	scannedOn: string;
	// That day as the database writes a date, for the page to write it in its own shapes: "2025-12-14".
	scannedOnDate: string;
	// The year of that day, which the page puts the badge under: "2025".
	year: string;
};

// The next con where the member can get a badge.
export type OwnNextCon = {
	// The con, for "Naar het event".
	eventId: number;
	// The con's own name: "Dutch Comic Con winter".
	eventName: string;
	// The short name of its convention: "DCC".
	shortName: string;
	// The short name with the edition: "DCC winter".
	name: string;
	// Its first day: "21 nov".
	firstDay: string;
	// All its days: "21 – 22 november".
	days: string;
	// Its convention's name, or its own without one: "Dutch Comic Con".
	conventionName: string;
	// Where it is: "Jaarbeurs Utrecht".
	place: string;
	// The year of its first day, which the page puts its stamp under: "2026".
	year: string;
};

// What the card "Badges" and the page "Jij › Badges" show.
export type OwnBadges = {
	// Every badge, the oldest first, as the stamps stand in a row.
	items: OwnBadge[];
	// The next con, when one is planned.
	next?: OwnNextCon;
};

// What a con's name says after its convention's name, as a word of its own: "winter" of "Dutch Comic Con winter";
// nothing of "Heroes Made in Asia", of "Dutch Comic Contest", or of a con whose name does not start with its
// convention's. A year at the end is left out ("Winter" of "Dutch Comic Con Winter 2026"): the stamp writes the year
// from the day of the scan.
const getEdition = (eventName: string, conventionName: string): string => {
	const name = eventName.toLowerCase();
	const convention = conventionName.toLowerCase();

	if (name !== convention && !name.startsWith(`${convention} `)) {
		return '';
	}

	return eventName.slice(conventionName.length).replace(/\s*\d{4}$/, '').trim();
};

// The colour of a badge's stamp: purple, yellow and green in turn from the oldest badge on, so a badge keeps its colour
// when a newer one comes.
const getStampTone = (index: number): StampTone => {
	const place = index % 3;

	if (place === 0) {
		return 'purple';
	}

	if (place === 1) {
		return 'yellow';
	}

	return 'green';
};

// "DCC winter", or the short name alone when the con has no edition of its own.
const getBadgeName = (shortName: string, edition: string): string => (edition ? `${shortName} ${edition.toLowerCase()}` : shortName);

const loadOwnBadges = async (): Promise<OwnBadges> => {
	const supabase = getSupabase();
	const [badgesResult, nextResult] = await Promise.all([
		supabase.rpc('my_badges').throwOnError(),
		// None or one con.
		supabase.rpc('my_next_con').maybeSingle().throwOnError(),
	]);
	// my_badges() gives the newest first; the stamps stand the oldest first.
	const oldestFirst = badgesResult.data.toReversed();
	const items = oldestFirst.map((row, index) => {
		const edition = getEdition(row.event_name, row.convention_name);
		// scanned_on is the day in the Netherlands, as the database writes a date: "2025-12-14".
		const year = row.scanned_on.slice(0, 4);
		const shortYear = `’${year.slice(2)}`;

		return {
			eventId: row.event_id,
			shortName: row.short_name,
			shortYear,
			tone: getStampTone(index),
			edition: edition ? `${edition.charAt(0).toUpperCase()}${edition.slice(1)} ${shortYear}` : year,
			name: getBadgeName(row.short_name, edition),
			scannedOn: formatShortDay(row.scanned_on),
			scannedOnDate: row.scanned_on,
			year,
		};
	});
	const nextRow = nextResult.data;

	if (!nextRow) {
		return { items };
	}

	return {
		items,
		next: {
			eventId: nextRow.event_id,
			eventName: nextRow.event_name,
			shortName: nextRow.short_name,
			name: getBadgeName(nextRow.short_name, getEdition(nextRow.event_name, nextRow.convention_name)),
			firstDay: formatDate(nextRow.starts_at, 'shortDay'),
			days: formatDaysWithMonth(nextRow.starts_at, nextRow.ends_at),
			conventionName: nextRow.convention_name,
			place: nextRow.place,
			year: formatDate(nextRow.starts_at, 'year'),
		},
	};
};

// The badges and the next con for the card "Badges" (BadgeStamps) and the page "Jij › Badges" (OwnBadgesPage), under
// ['me', 'badges'], so a refresh of everything about the member loads them again too.
export const ownBadgesQuery = () => queryOptions({
	queryKey: ['me', 'badges'],
	queryFn: loadOwnBadges,
});
