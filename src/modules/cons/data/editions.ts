// The editions of a convention: what the system counts of each (its staff, the members scanned there and its costs), for
// the tab "Edities" and the card "Vorige keer", and linking cons that are already under Evenementen to a convention. The
// staff, the scans and the costs are not Cons' to read, so whoever has Cons gets the numbers through
// convention_edition_numbers(); linking is the event team's (RLS on con_editions).

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDaysWithMonth } from '@/lib/formatDates';

// What the system counts of one edition.
export type EditionNumbers = {
	// Everyone on its staff, members and names.
	staffCount: number;
	// The members whose card was scanned there, once per member per day.
	scannedMembers: number;
	// What it cost, in cents. Defaults to none: no cost is booked for it.
	costsCents?: number;
};

// The numbers of each edition of a convention, by the edition's event id; loaded with the convention's page
// (conventions.ts). Without Cons the database gives none.
export const loadEditionNumbers = async (conventionId: number): Promise<Map<number, EditionNumbers>> => {
	const { data } = await getSupabase().rpc('convention_edition_numbers', { target_convention: conventionId }).throwOnError();

	return new Map(data.map((row) => [
		row.event_id,
		{
			staffCount: row.staff_count,
			scannedMembers: row.scanned_members,
			costsCents: row.costs_cents ?? undefined,
		},
	]));
};

// A con under Evenementen that is no edition of a convention yet.
export type UnlinkedConEdition = {
	// The event of the con.
	eventId: number;
	// Its whole name: "Dutch Comic Con Winter 2022".
	name: string;
	// Its days with the year: "10 – 11 dec 2022".
	days: string;
	// Where it is: "Jaarbeurs Utrecht".
	place?: string;
};

// The cons under Evenementen that are no edition of a convention yet, newest first, for "Bestaande con koppelen".
// Loaded when the button is pressed, so the dialog does not change while it is open.
export const loadUnlinkedConEditions = async (): Promise<UnlinkedConEdition[]> => {
	const { data } = await getSupabase()
		.from('con_editions')
		.select('event_id, events (name, starts_at, ends_at, place)')
		.is('convention_id', null)
		.throwOnError();
	const newestFirst = data.toSorted((first, second) => (second.events.starts_at ?? '').localeCompare(first.events.starts_at ?? ''));

	// A draft without a date has no days to tell it by; its convention is chosen in its own steps.
	return newestFirst.flatMap(({ event_id: eventId, events: event }) => (event.starts_at === null
		? []
		: [{
			eventId,
			name: event.name,
			days: formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at, 'shortWithYear'),
			place: event.place ?? undefined,
		}]));
};

// The cons to link, and the convention they become editions of.
type ConEditionsLink = {
	conventionId: number;
	eventIds: number[];
};

// "Bestaande con koppelen" under "Edities": the chosen cons become editions of the convention, with their staff, roster
// and sign-ups as they are. The database leaves a con it may not change untouched without an error, so the rows it
// changed come back and count.
export const useLinkConEditions = () => useSave({
	save: async ({ conventionId, eventIds }: ConEditionsLink) => {
		const { data } = await getSupabase()
			.from('con_editions')
			.update({ convention_id: conventionId })
			.in('event_id', eventIds)
			.select('event_id')
			.throwOnError();

		if (data.length < eventIds.length) {
			throw new Error('Not every con was linked.');
		}
	},
	success: ({ eventIds }) => (eventIds.length === 1 ? '1 editie gekoppeld.' : `${eventIds.length} edities gekoppeld.`),
	failure: 'Koppelen lukte niet.',
	refresh: [['cons'], ['events']],
});
