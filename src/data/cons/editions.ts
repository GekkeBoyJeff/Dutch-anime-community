// The editions of a convention: what the system counts of each (its staff, the members scanned there and its costs), for
// the tab "Edities" and the card "Vorige keer", linking cons that are already under Evenementen to a convention, and
// making its next edition ("Nieuwe editie"). The staff, the scans and the costs are not Cons' to read, so whoever has
// Cons gets the numbers through convention_edition_numbers(); linking and making an edition are the event team's (RLS
// on events and con_editions).

import type { ConventionEdition } from '@/data/cons/conventions';
import { insertUnderFreeSlug } from '@/data/events/eventDraft';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatDaysWithMonth } from '@/lib/formatDates';
import type { UnlinkedConEdition } from '@/materials/dashboard/cons/LinkConEditionsDialog/LinkConEditionsDialog';
import type {
	LatestConventionEdition,
	NewConventionEditionDraft,
} from '@/materials/dashboard/cons/NewConventionEditionDialog/NewConventionEditionDialog';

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

// The cons under Evenementen that are no edition of a convention yet, newest first, for "Bestaande con koppelen".
// Loaded when the button is pressed, so the dialog does not change while it is open.
export const loadUnlinkedConEditions = async (): Promise<UnlinkedConEdition[]> => {
	const { data } = await getSupabase()
		.from('con_editions')
		.select('event_id, events (name, starts_at, ends_at, place)')
		.is('convention_id', null)
		.throwOnError();
	const newestFirst = data.toSorted((first, second) => (
		new Date(second.events.starts_at).getTime() - new Date(first.events.starts_at).getTime()
	));

	return newestFirst.map(({ event_id: eventId, events: event }) => ({
		eventId,
		name: event.name,
		days: formatDaysWithMonth(event.starts_at, event.ends_at ?? event.starts_at, 'shortWithYear'),
		place: event.place ?? undefined,
	}));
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

// What "Nieuwe editie" takes over from the latest edition, with its name, for the dialog. Loaded when the button is
// pressed, so the dialog does not change while it is open; create_convention_edition() takes over the same edition.
export const loadLatestConventionEdition = async (edition: ConventionEdition): Promise<LatestConventionEdition> => {
	const { data } = await getSupabase()
		.from('con_editions')
		.select('stand, staff_entrance, ticket_url, block_minutes, min_per_block, max_per_block')
		.eq('event_id', edition.eventId)
		.single()
		.throwOnError();

	return {
		eventId: edition.eventId,
		name: edition.name,
		stand: data.stand ?? undefined,
		staffEntrance: data.staff_entrance ?? undefined,
		ticketUrl: data.ticket_url ?? undefined,
		blockMinutes: data.block_minutes,
		minPerBlock: data.min_per_block,
		maxPerBlock: data.max_per_block,
	};
};

// The edition "Nieuwe editie" takes over from, and what was typed for the new one.
type ConventionEditionCreation = {
	source: LatestConventionEdition;
	draft: NewConventionEditionDraft;
};

// "Nieuwe editie" on a convention: create_convention_edition() makes the edition as a draft of the source's convention
// under Evenementen, with its days, their blocks and what it takes over from the source, under the first free address
// on the site. A source without days has no opening hours to take over, which the toast says. Returns the edition's
// event id, to open its plan form.
export const useCreateConventionEdition = () => useSave({
	save: ({ source, draft }: ConventionEditionCreation) => insertUnderFreeSlug(draft.name, async (slug) => {
		const { data } = await getSupabase()
			.rpc('create_convention_edition', {
				source_edition: source.eventId,
				edition_name: draft.name.trim(),
				edition_slug: slug,
				first_day: draft.firstDay,
				last_day: draft.lastDay,
			})
			.throwOnError();

		return data;
	}),
	success: ({ draft }) => `${draft.name.trim()} staat als concept onder Evenementen.`,
	failure: (error, { source }) => (error.message.startsWith('create_convention_edition: the source edition has no days')
		? `${source.name} heeft geen dagen, dus geen openingstijden om over te nemen. Geef die editie eerst dagen onder Evenementen.`
		: 'Maken lukte niet. Probeer het opnieuw.'),
	refresh: [['cons'], ['events']],
});
