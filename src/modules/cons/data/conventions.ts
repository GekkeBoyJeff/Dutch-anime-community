// The conventions of "Cons": the list, one convention with what its tabs show, and making, changing and removing one,
// each with its logo. Whoever has Cons reads them, and with edit access changes them (RLS); the event team reads the
// conventions too, and the editions of a convention are the cons under Evenementen that this member may see. The
// members a page names come from consPeople.ts, the parts of its Informatie from practicalParts.ts, the documents of
// its editions from documents.ts and its mail from conventionMail.ts.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { hasErrorCode } from '@/data/hasErrorCode';
import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { removeImage, storePickedImage } from '@/data/uploadImage';
import type { PickedImage } from '@/data/uploadImage';
import { SAVE_FAILURE, useSave } from '@/data/useSave';
import { formatDate, formatDaysWithMonth } from '@/lib/formatDates';
import { loadConsPeople } from '@/modules/cons/data/consPeople';
import { CONVENTION_LOGO_BUCKET, getConventionLogoUrl } from '@/modules/cons/data/conventionLogos';
import { loadConventionMail, loadConventionMailAddresses } from '@/modules/cons/data/conventionMail';
import { loadConventionDocuments } from '@/modules/cons/data/documents';
import type { ConventionDocument } from '@/modules/cons/data/documents';
import { loadEditionNumbers } from '@/modules/cons/data/editions';
import type { EditionNumbers } from '@/modules/cons/data/editions';
import { findLastChanged, loadPracticalParts, toPracticalChange } from '@/modules/cons/data/practicalParts';
import type { LoadedPracticalPart, PracticalChange } from '@/modules/cons/data/practicalParts';
import { getConventionActivities } from '@/modules/cons/lib/conventionActivities';
import { getEditionName } from '@/modules/cons/lib/describeConventionEditions';
import type { Enums, Tables } from '@/types/database.types';
import type { KeyedListItem } from '@/types/shapeNames';

// Someone who may be chosen to keep the contact: a member who may change Cons.
export type ConsEditor = {
	memberId: number;
	name: string;
};

// A convention as ConventionDialog ("Nieuwe conventie", "Conventie aanpassen") hands it back: what was typed and
// chosen. useCreateConvention and useChangeConvention save it.
export type ConventionDraft = {
	name: string;
	// The short name on a member's badge ("DCC"), at most 12 characters.
	shortName: string;
	// The colour of the square with its short name and of its members' badges.
	colour: Enums<'convention_colour'>;
	// Its logo, stored or just picked. Defaults to none: the square shows the short name.
	logo?: PickedImage;
	// What DAC does there: a stand, events or both. At least one is needed.
	activities: ConventionActivity[];
	place: string;
	// How often it comes back: 1 to 4 times a year.
	editionsPerYear: number;
	// Its site as typed; empty for none.
	website: string;
	// Who at DAC keeps the contact; null for nobody. A new convention leaves it to the database: whoever makes it.
	contactMemberId: number | null;
};

// What DAC does at a convention: a stand, events, or both. The database keeps it as two columns, has_stand and
// has_events; getConventionActivities reads them, and CONVENTION_ACTIVITY_KEYS lists the two in order.
export type ConventionActivity = 'stand' | 'events';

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
	// The address of its logo. Defaults to none: its mark shows its short name.
	logoUrl?: string;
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
	contact?: Person;
};

// Someone at the con, as "Contacten", the "Overzicht" and their own sheet show them.
export type ConventionContact = {
	id: number;
	name: string;
	// Their role at the con: "Standhouders".
	role: string;
	// Who they work for: "Jaarbeurs". Defaults to none.
	organisation?: string;
	email?: string;
	// As it was typed: "030 123 45 67". Defaults to none.
	phone?: string;
	// "Belt liever dan dat ze mailt". Defaults to none.
	note?: string;
	createdAt: string;
	// Who at DAC added them. Defaults to none: a member who is gone.
	addedBy?: Person;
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

// One line of what was agreed with the con, with who wrote it down.
export type ConventionAgreement = {
	id: number;
	text: string;
	createdAt: string;
	// Who wrote it down. Defaults to none: a member who is gone.
	writer?: Person;
};

// One convention with what its page shows.
export type LoadedConvention = {
	convention: Tables<'conventions'>;
	// The address of its logo. Defaults to none: its mark shows its short name.
	logoUrl?: string;
	// Who at DAC keeps the contact. Defaults to none: nobody, or a member who is gone.
	contact?: Person;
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
	// The parts of its Informatie, in their order.
	practicalParts: LoadedPracticalPart[];
	// When and by whom those parts were changed last. Defaults to none: no parts.
	practicalLastChange?: PracticalChange;
	// The documents of its editions, newest first.
	documents: ConventionDocument[];
	// The mail from its addresses and its contacts in DAC's mailboxes, newest first, at most 50; empty for who may not
	// change Cons.
	mail: KeyedListItem[];
	// The addresses and whole domains whose mail belongs to it, in alphabetical order; empty for who may not change Cons.
	mailAddresses: string[];
};

// A convention with its editions, each with its event; RLS leaves out the editions whose event this member may not see
// (a draft, without edit access to Evenementen). The list of Cons, a convention's page and the dashboard search all
// start from it.
export const selectConventions = () => getSupabase().from('conventions').select('*, con_editions (stand, events (id, name, starts_at, ends_at))');

type ConventionRow = QueryData<ReturnType<typeof selectConventions>>[number];

// The editions of a convention, oldest first. A draft whose days are not chosen yet is no edition to show: it is under
// "Concepten".
const toConventionEditions = (row: ConventionRow): ConventionEdition[] => {
	const now = Date.now();
	const editions = row.con_editions.flatMap((edition): ConventionEdition[] => {
		const startsAt = edition.events.starts_at;

		if (startsAt === null) {
			return [];
		}

		const endsAt = edition.events.ends_at ?? startsAt;

		return [{
			eventId: edition.events.id,
			name: getEditionName(edition.events.name, row.name, startsAt),
			days: formatDaysWithMonth(startsAt, endsAt),
			startsAt,
			endsAt,
			isPast: new Date(endsAt).getTime() < now,
			stand: edition.stand ?? undefined,
		}];
	});

	return editions.toSorted((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime());
};

// The first of these editions that has not ended yet.
const findNextEdition = (editions: ConventionEdition[]): ConventionEdition | undefined => editions.find((edition) => !edition.isPast);

// A row of the convention's contacts as someone at the con, or nothing when it is a member of DAC (it has no name of its
// own). Returned as a list, so a flatMap keeps only the people at the con.
const toConventionContact = (row: Tables<'convention_contacts'>, people: Map<number, Person>): ConventionContact[] => {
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
const toConventionMember = (row: Tables<'convention_contacts'>, people: Map<number, Person>): ConventionMember[] => {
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
export const toListedConvention = (row: ConventionRow, people: Map<number, Person>): ListedConvention => {
	const editions = toConventionEditions(row);
	const firstEdition = editions[0];

	return {
		id: row.id,
		name: row.name,
		shortName: row.short_name,
		colour: row.colour,
		logoUrl: getConventionLogoUrl(row.logo_path),
		activities: getConventionActivities(row) as ConventionActivity[],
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
	const lastChanged = findLastChanged(practicalParts);
	const [people, documents] = await Promise.all([
		loadConsPeople([
			row.contact_member_id,
			lastChanged?.updatedById ?? null,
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
		logoUrl: getConventionLogoUrl(row.logo_path),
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
		practicalLastChange: toPracticalChange(lastChanged, people),
		documents,
		mail,
		mailAddresses,
	};
};

// One convention with its editions and what the system counts of each, the people at the con and the members of DAC
// around it, what was agreed, its Informatie, the documents of its editions and its mail, for its page and each of its
// tabs; null when it does not exist or this member may not see it. Its mail and its addresses are contact data, which
// the database gives only to whoever may change Cons: anyone else gets them empty.
export const conventionQuery = (conventionId: number) => queryOptions({
	queryKey: ['cons', conventionId],
	queryFn: () => loadConvention(conventionId),
});

// The members who may change Cons, through list_cons_editors(), for "Bij DAC" in "Aanpassen" and for "Iemand van DAC"
// under "Contacten". Loaded when the button is pressed, so the dialog does not change while it is open.
export const loadConsEditors = async (): Promise<ConsEditor[]> => {
	const { data } = await getSupabase().rpc('list_cons_editors', undefined, { get: true }).throwOnError();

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
	if (hasErrorCode(error, '23505')) {
		return `Er is al een conventie die ${name.trim()} heet.`;
	}

	return SAVE_FAILURE;
};

// Saves a convention together with its logo: a logo just picked goes up first, `save` writes the row with the column
// that points at it, and then the logo it replaced goes. When the row is not saved, nothing points at the new file, so
// that one goes. A logo that did not change is not written, so a save never undoes one someone else changed meanwhile.
const saveWithLogo = async <T>(draft: ConventionDraft, savedLogoPath: string | null, save: (logoColumn: { logo_path?: string | null }) => Promise<T>): Promise<T> => {
	const logoPath = await storePickedImage(CONVENTION_LOGO_BUCKET, draft.logo);
	const isNewLogo = logoPath !== savedLogoPath;
	let saved: T;

	try {
		saved = await save(isNewLogo ? { logo_path: logoPath } : {});
	} catch (error) {
		if (logoPath && isNewLogo) {
			await removeImage(CONVENTION_LOGO_BUCKET, logoPath);
		}

		throw error;
	}

	if (savedLogoPath && isNewLogo) {
		await removeImage(CONVENTION_LOGO_BUCKET, savedLogoPath);
	}

	return saved;
};

// "Nieuwe conventie" on Cons. Whoever makes it keeps the contact, through the column's default; returns its id, to open
// its page.
export const useCreateConvention = () => useSave({
	save: (draft: ConventionDraft): Promise<number> => saveWithLogo(draft, null, async (logoColumn) => {
		const { data } = await getSupabase()
			.from('conventions')
			.insert({
				...toConventionColumns(draft),
				...logoColumn,
			})
			.select('id')
			.single()
			.throwOnError();

		return data.id;
	}),
	success: (draft) => `${draft.name.trim()} staat bij Cons.`,
	failure: (error, draft) => describeSaveFailure(error, draft.name),
	refresh: [['cons']],
});

// "Aanpassen" on a convention: everything the dialog holds, and who at DAC keeps the contact.
export const useChangeConvention = () => useSave({
	save: ({ convention, draft }: { convention: Tables<'conventions'>; draft: ConventionDraft }) => saveWithLogo(draft, convention.logo_path, async (logoColumn) => {
		await getSupabase()
			.from('conventions')
			.update({
				...toConventionColumns(draft),
				contact_member_id: draft.contactMemberId,
				...logoColumn,
			})
			.eq('id', convention.id)
			.throwOnError();
	}),
	success: 'Opgeslagen.',
	failure: (error, { draft }) => describeSaveFailure(error, draft.name),
	refresh: [['cons']],
});

// Removes a convention, and then its logo, which nothing points at any more.
const removeConvention = async (convention: Tables<'conventions'>): Promise<void> => {
	await getSupabase().from('conventions').delete().eq('id', convention.id).throwOnError();

	if (convention.logo_path) {
		await removeImage(CONVENTION_LOGO_BUCKET, convention.logo_path);
	}
};

// "Verwijderen" on a convention. Its contacts, what was agreed, Informatie and the documents of its editions go with it
// (the database removes their files the next night); its editions stay under Evenementen without a convention. Only the
// list loads again: the page of the convention, which the screen then leaves, would load as "does not exist" first.
export const useRemoveConvention = () => useSave({
	save: removeConvention,
	success: (convention) => `${convention.name} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [conventionsQuery().queryKey],
});
