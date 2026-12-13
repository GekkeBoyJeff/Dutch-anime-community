// The conventions of "Cons": the list, one convention with what its tabs show, and making, changing and removing one. Whoever has Cons reads them, and with edit access changes them (RLS); the event team reads the
// conventions too, and the editions of a convention are the cons under Evenementen that this member may see. The
// members a page names come from consPeople.ts, the parts of its Praktisch from practicalParts.ts, the documents of
// its editions from documents.ts and its mail from conventionMail.ts.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { loadConsPeople } from '@/data/cons/consPeople';
import type { ConsPerson } from '@/data/cons/consPeople';
import { loadConventionMail, loadConventionMailAddresses } from '@/data/cons/conventionMail';
import { loadConventionDocuments } from '@/data/cons/documents';
import type { ConventionDocument } from '@/data/cons/documents';
import { loadEditionNumbers } from '@/data/cons/editions';
import type { EditionNumbers } from '@/data/cons/editions';
import { loadPracticalParts } from '@/data/cons/practicalParts';
import type { LoadedPracticalPart } from '@/data/cons/practicalParts';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { getConventionActivities } from '@/lib/cons/conventionActivities';
import type { ConventionActivity } from '@/lib/cons/conventionActivities';
import { getEditionName } from '@/lib/cons/getEditionName';
import { formatDate, formatDaysWithMonth } from '@/lib/formatDates';
import type { ConventionAgreement } from '@/materials/dashboard/cons/ConventionAgreements/ConventionAgreements';
import type { ConsEditor, ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { PeopleListItem } from '@/materials/dashboard/PeopleList/PeopleList';
import type { Enums, Tables } from '@/types/database.types';

// One edition of a convention: a con under Evenementen.
export type ConventionEdition = {
	// The event of the edition, to open it under Evenementen.
	eventId: number;
	// Its name without the convention's in front: "Zomer 2027" for "Dutch Comic Con Zomer 2027", and "Mei 2027" for
	// "AnimeCon 2027" (getEditionName).
	name: string;
	// Its days: "12 – 13 juni".
	days: string;
	startsAt: string;
	endsAt: string;
	// Whether it is over, so what the system counts of it is final.
	isPast: boolean;
	// Where DAC stands: "F12". Defaults to none.
	stand?: string;
	// What the system counts of it. Defaults to none: not counted (the list of Cons), or no Cons to see them.
	numbers?: EditionNumbers;
};

// A convention as the list of Cons shows it.
export type ListedConvention = {
	id: number;
	name: string;
	// Its short name, in its mark: "DCC".
	shortName: string;
	// The colour of its mark.
	colour: Enums<'convention_colour'>;
	// What DAC does there: a stand, events or both.
	activities: ConventionActivity[];
	place: string;
	// How many editions it had and has, of those this member may see.
	editionCount: number;
	// The year of its first edition. Defaults to none: no edition yet.
	firstYear?: string;
	// The first edition that has not ended. Defaults to none: nothing planned.
	nextEdition?: ConventionEdition;
	// Who at DAC keeps the contact. Defaults to none: nobody, or a member who is gone.
	contact?: ConsPerson;
};

// Someone at the con, as "Contacten", the "Overzicht" and their own sheet show them.
export type ConventionContact = {
	id: number;
	name: string;
	// Their role at the con: "Standhouders".
	role: string;
	// Who they work for: "Jaarbeurs". Defaults to none.
	organisation?: string;
	// Defaults to none.
	email?: string;
	// As it was typed: "030 123 45 67". Defaults to none.
	phone?: string;
	// "Belt liever dan dat ze mailt". Defaults to none.
	note?: string;
	createdAt: string;
	// Who at DAC added them. Defaults to none: a member who is gone.
	addedBy?: ConsPerson;
};

// A member of DAC with what they do for this con, under "Bij DAC".
export type ConventionMember = {
	// Their row among the convention's contacts.
	id: number;
	memberId: number;
	name: string;
	// Defaults to none: Amelia shows.
	avatarUrl?: string;
	// What they do for DAC at this con: "Panels en facturen".
	role: string;
};

// One convention with what its page shows.
export type LoadedConvention = {
	convention: Tables<'conventions'>;
	// Who at DAC keeps the contact. Defaults to none: nobody, or a member who is gone.
	contact?: ConsPerson;
	// Its editions, oldest first.
	editions: ConventionEdition[];
	// The first edition that has not ended. Defaults to none: nothing planned.
	nextEdition?: ConventionEdition;
	// The people at the con, in the order they were added; none without edit access to Cons, which RLS leaves out.
	people: ConventionContact[];
	// The members of DAC with what they do for this con, in the order they were added.
	members: ConventionMember[];
	// What was agreed, newest first.
	agreements: ConventionAgreement[];
	// The parts of its Praktisch, in their order.
	practicalParts: LoadedPracticalPart[];
	// The documents of its editions, newest first.
	documents: ConventionDocument[];
	// The mail from its addresses and its contacts in DAC's mailboxes, newest first, at most 50; empty for who may not
	// change Cons.
	mail: PeopleListItem[];
	// The addresses and whole domains whose mail belongs to it, in alphabetical order; empty for who may not change Cons.
	mailAddresses: string[];
};

// A convention with its editions, each with its event; RLS leaves out the editions whose event this member may not see
// (a draft, without edit access to Evenementen). The list of Cons, a convention's page and the dashboard search all
// start from it.
export const selectConventions = () => getSupabase().from('conventions').select('*, con_editions (stand, events (id, name, starts_at, ends_at))');

type ConventionRow = QueryData<ReturnType<typeof selectConventions>>[number];

// The editions of a convention, oldest first.
const toConventionEditions = (row: ConventionRow): ConventionEdition[] => {
	const now = Date.now();
	const editions = row.con_editions.map((edition): ConventionEdition => {
		const endsAt = edition.events.ends_at ?? edition.events.starts_at;

		return {
			eventId: edition.events.id,
			name: getEditionName(edition.events.name, row.name, edition.events.starts_at),
			days: formatDaysWithMonth(edition.events.starts_at, endsAt),
			startsAt: edition.events.starts_at,
			endsAt,
			isPast: new Date(endsAt).getTime() < now,
			stand: edition.stand ?? undefined,
		};
	});

	return editions.toSorted((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime());
};

// The first of these editions that has not ended yet.
const findNextEdition = (editions: ConventionEdition[]): ConventionEdition | undefined => editions.find((edition) => !edition.isPast);

// A row of the convention's contacts as someone at the con, or nothing when it is a member of DAC (it has no name of its
// own). Returned as a list, so a flatMap keeps only the people at the con.
const toConventionContact = (row: Tables<'convention_contacts'>, people: Map<number, ConsPerson>): ConventionContact[] => {
	if (row.name === null) {
		return [];
	}

	return [{
		id: row.id,
		name: row.name,
		role: row.role,
		organisation: row.organisation ?? undefined,
		email: row.email ?? undefined,
		phone: row.phone ?? undefined,
		note: row.note ?? undefined,
		createdAt: row.created_at,
		addedBy: row.added_by === null ? undefined : people.get(row.added_by),
	}];
};

// A row of the convention's contacts as a member of DAC with their name and face, or nothing when it is someone at the
// con. cons_people() leaves out an id it does not know, and so does this.
const toConventionMember = (row: Tables<'convention_contacts'>, people: Map<number, ConsPerson>): ConventionMember[] => {
	if (row.member_id === null) {
		return [];
	}

	const person = people.get(row.member_id);

	if (!person) {
		return [];
	}

	return [{
		id: row.id,
		memberId: row.member_id,
		name: person.name,
		avatarUrl: person.avatarUrl,
		role: row.role,
	}];
};

// A convention from selectConventions() as the list of Cons and the dashboard search show it, with who keeps the
// contact from the names cons_people() gave.
export const toListedConvention = (row: ConventionRow, people: Map<number, ConsPerson>): ListedConvention => {
	const editions = toConventionEditions(row);
	const firstEdition = editions[0];

	return {
		id: row.id,
		name: row.name,
		shortName: row.short_name,
		colour: row.colour,
		activities: getConventionActivities(row),
		place: row.place,
		editionCount: editions.length,
		firstYear: firstEdition && formatDate(firstEdition.startsAt, 'year'),
		nextEdition: findNextEdition(editions),
		contact: row.contact_member_id === null ? undefined : people.get(row.contact_member_id),
	};
};

const loadConventions = async (): Promise<ListedConvention[]> => {
	const { data } = await selectConventions().order('name').throwOnError();
	const people = await loadConsPeople(data.map((row) => row.contact_member_id));

	return data.map((row) => toListedConvention(row, people));
};

// Every convention, by name, for "Cons" and for the "Conventie" section of the event form, which the event team reads
// without Cons too.
export const conventionsQuery = () => queryOptions({
	queryKey: ['cons', 'list'],
	queryFn: loadConventions,
});

const loadConvention = async (conventionId: number): Promise<LoadedConvention | null> => {
	const supabase = getSupabase();
	const [{ data: row }, { data: contacts }, { data: agreements }, practicalParts, numbers, mail, mailAddresses] = await Promise.all([
		selectConventions().eq('id', conventionId).maybeSingle().throwOnError(),
		supabase.from('convention_contacts').select('*').eq('convention_id', conventionId).order('created_at').throwOnError(),
		supabase
			.from('convention_agreements')
			.select('*')
			.eq('convention_id', conventionId)
			.order('created_at', { ascending: false })
			.throwOnError(),
		loadPracticalParts(conventionId),
		loadEditionNumbers(conventionId),
		loadConventionMail(conventionId),
		loadConventionMailAddresses(conventionId),
	]);

	if (!row) {
		return null;
	}

	const editions = toConventionEditions(row).map((edition) => ({
		...edition,
		numbers: numbers.get(edition.eventId),
	}));
	const [people, documents] = await Promise.all([
		loadConsPeople([
			row.contact_member_id,
			...contacts.map((contact) => contact.member_id),
			...contacts.map((contact) => contact.added_by),
			...agreements.map((agreement) => agreement.written_by),
		]),
		loadConventionDocuments(editions.map((edition) => edition.eventId)),
	]);
	// The editions come back shaped beside it, so the convention is its row without them.
	const { con_editions: _editions, ...convention } = row;

	return {
		convention,
		contact: row.contact_member_id === null ? undefined : people.get(row.contact_member_id),
		editions,
		nextEdition: findNextEdition(editions),
		people: contacts.flatMap((contact) => toConventionContact(contact, people)),
		members: contacts.flatMap((contact) => toConventionMember(contact, people)),
		agreements: agreements.map((agreement) => ({
			id: agreement.id,
			text: agreement.text,
			createdAt: agreement.created_at,
			writer: agreement.written_by === null ? undefined : people.get(agreement.written_by),
		})),
		practicalParts,
		documents,
		mail,
		mailAddresses,
	};
};

// One convention with its editions and what the system counts of each, the people at the con and the members of DAC
// around it, what was agreed, its Praktisch, the documents of its editions and its mail, for its page and each of its
// tabs; null when it does not exist or this member may not see it. Its mail and its addresses are contact data, which
// the database gives only to whoever may change Cons: anyone else gets them empty.
export const conventionQuery = (conventionId: number) => queryOptions({
	queryKey: ['cons', conventionId],
	queryFn: () => loadConvention(conventionId),
});

// The members who may change Cons, through list_cons_editors(), for "Bij DAC" in "Aanpassen" and for "Iemand van DAC"
// under "Contacten". Loaded when the button is pressed, so the dialog does not change while it is open.
export const loadConsEditors = async (): Promise<ConsEditor[]> => {
	const { data } = await getSupabase().rpc('list_cons_editors').throwOnError();

	return data.map((editor) => ({
		memberId: editor.member_id,
		name: editor.name,
	}));
};

// The columns "Nieuwe conventie" and "Aanpassen" both save, as the database keeps them: an empty site is none.
const toConventionColumns = (draft: ConventionDraft) => ({
	name: draft.name.trim(),
	short_name: draft.shortName.trim(),
	colour: draft.colour,
	has_stand: draft.activities.includes('stand'),
	has_events: draft.activities.includes('events'),
	place: draft.place.trim(),
	editions_per_year: draft.editionsPerYear,
	website: draft.website.trim() || null,
});

// The toast when a convention was not saved: a name is taken whatever its capitals (23505), or something else failed.
const describeSaveFailure = (error: Error, name: string): string => {
	if ('code' in error && error.code === '23505') {
		return `Er is al een conventie die ${name.trim()} heet.`;
	}

	return 'Opslaan lukte niet. Probeer het opnieuw.';
};

// "Nieuwe conventie" on Cons. Whoever makes it keeps the contact, through the column's default; returns its id, to open
// its page.
export const useCreateConvention = () => useSave({
	save: async (draft: ConventionDraft): Promise<number> => {
		const { data } = await getSupabase().from('conventions').insert(toConventionColumns(draft)).select('id').single().throwOnError();

		return data.id;
	},
	success: (draft) => `${draft.name.trim()} staat bij Cons.`,
	failure: (error, draft) => describeSaveFailure(error, draft.name),
	refresh: [['cons']],
});

// The convention and what was typed for it in "Aanpassen".
type ConventionChange = {
	conventionId: number;
	draft: ConventionDraft;
};

// "Aanpassen" on a convention: everything the dialog holds, and who at DAC keeps the contact.
export const useChangeConvention = () => useSave({
	save: ({ conventionId, draft }: ConventionChange) => getSupabase()
		.from('conventions')
		.update({
			...toConventionColumns(draft),
			contact_member_id: draft.contactMemberId,
		})
		.eq('id', conventionId)
		.throwOnError(),
	success: 'Opgeslagen.',
	failure: (error, { draft }) => describeSaveFailure(error, draft.name),
	refresh: [['cons']],
});

// "Verwijderen" on a convention. Its contacts, what was agreed, Praktisch and the documents of its editions go with it
// (the database removes their files the next night); its editions stay under Evenementen without a convention. Only the
// list loads again: the page of the convention, which the screen then leaves, would load as "does not exist" first.
export const useRemoveConvention = () => useSave({
	save: (convention: Tables<'conventions'>) => getSupabase().from('conventions').delete().eq('id', convention.id).throwOnError(),
	success: (convention) => `${convention.name} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [conventionsQuery().queryKey],
});
