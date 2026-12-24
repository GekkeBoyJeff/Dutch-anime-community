// A con as the steps of "Nieuwe editie" make and change it: loading it, or the con a new one takes over, and saving it.
// The event team plans (RLS). public.save_con() saves everything of it in one go or nothing, because people may already
// stand in its roster, and gets only what differs from the con the steps started from, so what a colleague changed
// meanwhile stays.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { PickedImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { getDutchMoment, parseDutchDateTime } from '@/lib/formatDates';
import { getConventionLogoUrl } from '@/modules/cons/data/conventionLogos';
import { getEditionName } from '@/modules/cons/lib/describeConventionEditions';
import type { ProgrammePartValue } from '@/modules/events/components/ProgrammePartFields/ProgrammePartFields';
import { drawConventionPicture } from '@/modules/events/data/conventionPicture';
import { buildEventRow, getSavedText, getStoredAddress, insertEvent, loadEventDraftSource, saveWithPhoto, toEventDraft } from '@/modules/events/data/eventDraft';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import { buildProgrammeRow, toProgrammePartValue } from '@/modules/events/data/programme';
import type { PickedStaff } from '@/modules/events/data/staff';
import { getConDayHours } from '@/modules/events/lib/calculateConDay';
import { isSamePerson } from '@/modules/events/lib/isSamePerson';
import type { Enums, Tables } from '@/types/database.types';

// One day of a con while it is made or changed: its date, and its opening hours as the fields give them.
export type ConDayDraft = {
	// The date ("2026-11-21").
	day: string;
	// When the stand opens ("10:00").
	opensAt: string;
	// When the stand closes ("17:00").
	closesAt: string;
};

// One person on its staff: a member or just a name.
type StaffDraft = PickedStaff & {
	// Their staff row, once it is saved.
	id?: number;
};

// A con beside its event: which convention it is an edition of, its days, its staff, the roster settings and what
// staff needs to know on the day.
export type ConDraft = {
	// The convention it is an edition of; null for a one-off con ("Geen conventie").
	conventionId: number | null;
	// The days with their opening hours.
	days: ConDayDraft[];
	// Who helps at the stand.
	staff: StaffDraft[];
	// How long one block is, in minutes.
	blockMinutes: number;
	// How many people a block needs; fewer is a gap.
	minPerBlock: number | null;
	// How many people fit in a block; then it is full.
	maxPerBlock: number | null;
	// "2026-11-18T23:59", or empty for "until the con starts".
	signupClosesAt: string;
	// When setting up starts ("2026-11-21T08:30"), or empty.
	setupAt: string;
	// The staff entrance ("Hal 7"), or empty.
	staffEntrance: string;
	// The stand ("F12, Fan Village"), or empty.
	stand: string;
	// Whether visitors need their own con ticket.
	isConTicketNeeded: boolean;
	// Where the con tickets are sold, or empty.
	ticketUrl: string;
	// Whether the event team puts everyone in the roster, instead of the staff choosing its own blocks.
	isTeamFillingRoster: boolean;
};

// A new con: no convention ("Geen conventie"), blocks of 2 hours, 3 to 6 people per
// block, and nothing else filled in.
export const EMPTY_CON_DRAFT: ConDraft = {
	conventionId: null,
	days: [],
	staff: [],
	blockMinutes: 120,
	minPerBlock: 3,
	maxPerBlock: 6,
	signupClosesAt: '',
	setupAt: '',
	staffEntrance: '',
	stand: '',
	isConTicketNeeded: false,
	ticketUrl: '',
	isTeamFillingRoster: false,
};

// What a one-off con without a name is called while it is a draft: the database asks every event for a name. The steps
// read it back as no name, so they still ask for one.
const UNNAMED_EDITION = 'Nieuwe editie';

// A part of the programme as the steps hold it until the edition is saved.
export type ProgrammePartDraft = ProgrammePartValue & {
	// Tells the parts apart.
	key: string;
	// Its row, once it is saved.
	id?: number;
	// Which day of the con it is on, counted from 0, so it stays on that day when the dates move.
	dayIndex: number;
};

// A con as its steps hold it: the event, the con, and its programme.
export type EditionDraft = {
	draft: EventDraft;
	conDraft: ConDraft;
	programme: ProgrammePartDraft[];
};

// A con as it is saved.
export type SavedEdition = EditionDraft & {
	event: Tables<'events'>;
	// Its stored parts, by id, also one that is on every day, which the steps hold once for each.
	partIds: number[];
	// How many signed up for it, who hear of another date, time or place.
	signupCount: number;
};

// Something last time's staff brought, with who brought it.
export type PackingToCopy = {
	name: string;
	person: PickedStaff;
};

// What "Nieuwe editie" starts from.
export type NewEditionStart = {
	// The con it goes on with: a draft, or a published one that is changed. Defaults to none: a new edition.
	saved?: SavedEdition;
	// The convention it is an edition of. Defaults to none: not chosen yet, or a one-off con.
	convention?: {
		id: number;
		name: string;
		place: string;
		shortName: string;
		colour: Enums<'convention_colour'>;
		logoUrl?: string;
		// The picture an edition gets without one of its own.
		picture: PickedImage;
	};
	// The convention's newest other edition that is published, or the con that is copied ("Dupliceren"), which the new one
	// takes over: its texts, its place, the hours of its days, its programme, its staff, its roster settings and what
	// they brought. Defaults to none: there is no edition yet.
	latest?: EditionDraft & {
		// Its name without the convention's: "Zomer 2027".
		name: string;
		packing: PackingToCopy[];
	};
};

// A moment as a datetime-local field writes it, in Dutch time ("2026-11-18T23:59").
const toMomentField = (value: string | null): string => {
	if (!value) {
		return '';
	}

	return getDutchMoment(value);
};

// Loads a con's settings, days and staff.
const loadConDraft = async (eventId: number): Promise<ConDraft> => {
	const supabase = getSupabase();
	const [settingsResult, daysResult, staffResult] = await Promise.all([
		supabase.from('con_editions').select('*').eq('event_id', eventId).single().throwOnError(),
		supabase.from('con_edition_days').select('*').eq('event_id', eventId).order('day').throwOnError(),
		supabase.rpc('con_staff', { target_event: eventId }).throwOnError(),
	]);

	const settings = settingsResult.data;

	return {
		conventionId: settings.convention_id,
		days: daysResult.data.map((day) => ({
			day: day.day,
			opensAt: day.opens_at.slice(0, 5),
			closesAt: day.closes_at.slice(0, 5),
		})),
		// Someone without an account has no member id and no photo (con_staff gives null for both).
		staff: staffResult.data.map((person) => ({
			id: person.staff_id,
			memberId: person.member_id ?? undefined,
			name: person.name,
			avatarUrl: person.avatar_url ?? undefined,
			rank: person.rank ?? undefined,
		})),
		blockMinutes: settings.block_minutes,
		minPerBlock: settings.min_per_block,
		maxPerBlock: settings.max_per_block,
		signupClosesAt: toMomentField(settings.signup_closes_at),
		setupAt: toMomentField(settings.setup_at),
		staffEntrance: settings.staff_entrance ?? '',
		stand: settings.stand ?? '',
		isConTicketNeeded: settings.needs_con_ticket,
		isTeamFillingRoster: settings.team_fills_roster,
		ticketUrl: settings.ticket_url ?? '',
	};
};

// The stored programme of a con as the steps hold it: each part on its day by that day's place among the con's days, so
// it stays there when the dates move. A part without a day, from before parts had one, is put on every day.
const toProgrammeParts = (items: Tables<'programme_items'>[], days: ConDayDraft[], hostNames: Map<number, string>): ProgrammePartDraft[] => items.flatMap((item) => {
	const itemDays = days.filter((day) => item.day === null || day.day === item.day);

	return itemDays.map((day) => ({
		...toProgrammePartValue(item, hostNames),
		key: `${item.id} ${day.day}`,
		// A part that was on every day becomes a part of its own on each.
		id: item.day === null ? undefined : item.id,
		dayIndex: days.indexOf(day),
	}));
});

// Loads a saved con as the steps hold it; undefined when it does not exist, is another kind of event, or the viewer may
// not see it.
const loadEdition = async (eventId: number): Promise<SavedEdition | undefined> => {
	const source = await loadEventDraftSource(eventId);

	if (source?.event.kind !== 'con') {
		return undefined;
	}

	const supabase = getSupabase();
	const [conDraft, people, signups] = await Promise.all([
		loadConDraft(eventId),
		supabase.rpc('event_people', { target_event: eventId }).throwOnError(),
		// head: true only counts, without reading the rows.
		supabase.from('signups').select('id', {
			count: 'exact',
			head: true,
		}).eq('event_id', eventId).throwOnError(),
	]);
	const draft = toEventDraft(source);

	return {
		event: source.event,
		draft: {
			...draft,
			name: draft.name === UNNAMED_EDITION ? '' : draft.name,
		},
		conDraft,
		programme: toProgrammeParts(source.programme, conDraft.days, new Map(people.data.map((person) => [person.member_id, person.name]))),
		partIds: source.programme.map((item) => item.id),
		signupCount: signups.count ?? 0,
	};
};

// What the staff of a con brought, with who brought it.
const loadPackingToCopy = async (eventId: number): Promise<PackingToCopy[]> => {
	const { data } = await getSupabase()
		.from('packing_list')
		.select('name, staff (member_id, name)')
		.eq('event_id', eventId)
		.order('id')
		.throwOnError();

	return data.map((item) => ({
		name: item.name,
		person: {
			memberId: item.staff.member_id ?? undefined,
			name: item.staff.name ?? '',
		},
	}));
};

// A con as a new edition takes it over, named without the convention's name. Its parts are copied, so they leave their
// ids.
const toLatestEdition = async ({ event, draft, conDraft, programme }: SavedEdition, conventionName?: string): Promise<NewEditionStart['latest']> => ({
	draft,
	conDraft,
	programme: programme.map((part) => ({
		...part,
		id: undefined,
	})),
	name: conventionName === undefined ? event.name : getEditionName(event.name, conventionName, event.starts_at),
	packing: await loadPackingToCopy(event.id),
});

// The convention with its picture, and what a new edition of it takes over: the con that is copied, else its newest
// published edition besides the con in the steps itself. Undefined when the convention does not exist or the viewer may
// not see it. RLS leaves out the editions this member may not see.
const loadConventionStart = async (conventionId: number, ownEventId: number | undefined, copied: SavedEdition | undefined): Promise<NewEditionStart | undefined> => {
	const { data: convention } = await getSupabase()
		.from('conventions')
		.select('name, place, short_name, colour, logo_path, con_editions (events (id, status, starts_at))')
		.eq('id', conventionId)
		.maybeSingle()
		.throwOnError();

	if (!convention) {
		return undefined;
	}

	const mark = {
		shortName: convention.short_name,
		colour: convention.colour,
		logoUrl: getConventionLogoUrl(convention.logo_path),
	};

	const editions = convention.con_editions.map((edition) => edition.events);
	const others = editions.filter((event) => event.status === 'published' && event.id !== ownEventId);
	const newest = others.toSorted((first, second) => (second.starts_at ?? '').localeCompare(first.starts_at ?? ''))[0];
	const [picture, latest] = await Promise.all([
		drawConventionPicture(mark),
		copied ?? (newest && loadEdition(newest.id)),
	]);

	return {
		convention: {
			id: conventionId,
			name: convention.name,
			place: convention.place,
			...mark,
			picture,
		},
		latest: latest && await toLatestEdition(latest, convention.name),
	};
};

// What the steps open with: a con to go on with, or one to copy ("Dupliceren"), and the convention chosen in the steps
// or in the address; null for a one-off con, undefined while nothing is chosen, so a con keeps its own.
export type NewEditionChoice = {
	eventId?: number;
	copyId?: number;
	conventionId?: number | null;
};

const loadNewEditionStart = async ({ eventId, copyId, conventionId }: NewEditionChoice): Promise<NewEditionStart | null> => {
	const sourceId = eventId ?? copyId;
	const source = sourceId === undefined ? undefined : await loadEdition(sourceId);

	if (sourceId !== undefined && !source) {
		return null;
	}

	const chosenId = conventionId === undefined ? source?.conDraft.conventionId ?? null : conventionId;
	// A copy takes over the con it was made from, until another convention is chosen for it.
	const copied = eventId === undefined && source?.conDraft.conventionId === chosenId ? source : undefined;
	const saved = eventId === undefined ? undefined : source;

	if (chosenId === null) {
		return {
			saved,
			latest: copied && await toLatestEdition(copied),
		};
	}

	const start = await loadConventionStart(chosenId, eventId, copied);

	return start
		? {
			...start,
			saved,
		}
		: null;
};

// What the steps of a con start from; null when the con or the convention does not exist or the viewer may not see it.
// Every save about events loads it again.
export const newEditionQuery = ({ eventId, copyId, conventionId }: NewEditionChoice) => queryOptions({
	queryKey: ['events', 'new-edition', eventId ?? 'new', copyId ?? 'no-copy', conventionId ?? (conventionId === null ? 'none' : 'own')],
	queryFn: () => loadNewEditionStart({
		eventId,
		copyId,
		conventionId,
	}),
});

// The columns of the event of a con, as public.save_con() takes them. It takes its date and times from its days: from the
// first opening to the last closing.
const buildConEventRow = ({ draft, conDraft }: EditionDraft, status: Enums<'event_status'>, photoPath: string | null) => {
	const first = conDraft.days[0];
	const last = conDraft.days.at(-1);
	const { name, short_description, description, place, bring_along, age_note } = buildEventRow(draft);

	return {
		status,
		photo_path: photoPath,
		name: name || UNNAMED_EDITION,
		short_description,
		description,
		starts_at: first ? getConDayHours(first).opensAt.toISOString() : null,
		ends_at: last ? getConDayHours(last).closesAt.toISOString() : null,
		place,
		bring_along,
		age_note,
	};
};

// The columns of its settings.
const buildSettingsRow = (conDraft: ConDraft) => ({
	convention_id: conDraft.conventionId,
	block_minutes: conDraft.blockMinutes,
	min_per_block: conDraft.minPerBlock ?? 1,
	// A draft is saved while the numbers are still being typed; the most per block is never less than the least.
	max_per_block: Math.max(conDraft.maxPerBlock ?? 1, conDraft.minPerBlock ?? 1),
	signup_closes_at: conDraft.signupClosesAt ? parseDutchDateTime(conDraft.signupClosesAt).toISOString() : null,
	setup_at: conDraft.setupAt ? parseDutchDateTime(conDraft.setupAt).toISOString() : null,
	staff_entrance: conDraft.staffEntrance.trim() || null,
	stand: conDraft.stand.trim() || null,
	needs_con_ticket: conDraft.isConTicketNeeded,
	ticket_url: conDraft.isConTicketNeeded ? conDraft.ticketUrl.trim() || null : null,
	team_fills_roster: conDraft.isTeamFillingRoster,
});

// The columns of a row that differ from the saved row; all of them without one.
const getChangedColumns = <Row extends object>(row: Row, saved: Row | undefined): Partial<Row> => {
	const changed: Partial<Row> = {};

	for (const key of Object.keys(row) as (keyof Row)[]) {
		if (row[key] !== saved?.[key]) {
			changed[key] = row[key];
		}
	}

	return changed;
};

// The days that are new or have other hours, and the dates that go.
const findDayChanges = (days: ConDayDraft[], saved: ConDayDraft[]) => {
	const changed = days.filter((day) => !saved.some((item) => item.day === day.day && item.opensAt === day.opensAt && item.closesAt === day.closesAt));
	const removed = saved.filter((day) => !days.some((item) => item.day === day.day));

	return {
		days: changed.map((day) => ({
			day: day.day,
			opens_at: day.opensAt,
			closes_at: day.closesAt,
		})),
		removed_days: removed.map((day) => day.day),
	};
};

// Who is added to the staff and who leaves it, compared by who they are: someone taken out and put back in the steps
// keeps their row, and with it their blocks.
const findStaffChanges = (staff: StaffDraft[], saved: StaffDraft[]) => {
	const added = staff.filter((person) => !saved.some((item) => isSamePerson(item, person)));
	const removed = saved.filter((person) => !staff.some((item) => isSamePerson(item, person)));

	return {
		added_staff: added.map((person) => ({
			member_id: person.memberId ?? null,
			name: person.memberId === undefined ? person.name : null,
		})),
		removed_staff: removed.flatMap((person) => (person.id === undefined ? [] : [person.id])),
	};
};

// A part of the programme as it is stored, on its day.
const buildPartRow = (part: ProgrammePartDraft, days: ConDayDraft[]) => ({
	...buildProgrammeRow(part),
	day: days[part.dayIndex]?.day ?? null,
});

// The parts that are new, that changed and that go. A programme nobody touched, on the same days, stays as it is stored,
// also a part that is on every day; one that was changed, or moved along with the con, gets a part of its own for each of
// those days.
const findProgrammeChanges = ({ programme, conDraft }: EditionDraft, saved: SavedEdition | undefined) => {
	const hasSameDays = conDraft.days.length === saved?.conDraft.days.length && conDraft.days.every((day, index) => day.day === saved.conDraft.days[index]?.day);

	if (hasSameDays && programme === saved.programme) {
		return {};
	}

	const savedIds = saved?.partIds ?? [];
	const kept = programme.filter((part) => part.id !== undefined && savedIds.includes(part.id));
	const added = programme.filter((part) => !kept.includes(part));
	const changed = kept.filter((part) => {
		const before = saved?.programme.find((item) => item.id === part.id);
		const columns = before && getChangedColumns(buildPartRow(part, conDraft.days), buildPartRow(before, saved?.conDraft.days ?? []));

		return columns && Object.keys(columns).length > 0;
	});

	return {
		added_parts: added.map((part) => buildPartRow(part, conDraft.days)),
		changed_parts: changed.map((part) => ({
			id: part.id,
			...buildPartRow(part, conDraft.days),
		})),
		removed_parts: savedIds.filter((id) => !kept.some((part) => part.id === id)),
	};
};

// What differs between the con as it is filled in and as it was saved, as public.save_con() takes it; everything without a
// saved one.
export const findEditionChanges = (edition: EditionDraft, saved: SavedEdition | undefined) => {
	const address = getStoredAddress(edition.draft);
	const isSameAddress = address === (saved ? getStoredAddress(saved.draft) : null);

	return {
		settings: getChangedColumns(buildSettingsRow(edition.conDraft), saved && buildSettingsRow(saved.conDraft)),
		...(isSameAddress ? {} : { address }),
		...findDayChanges(edition.conDraft.days, saved?.conDraft.days ?? []),
		...findStaffChanges(edition.conDraft.staff, saved?.conDraft.staff ?? []),
		...findProgrammeChanges(edition, saved),
	};
};

// What the steps save: the con, and the con they started from.
type EditionSave = {
	// Saved as a draft, or published.
	status: Enums<'event_status'>;
	// The con as it is filled in.
	edition: EditionDraft;
	// The con as it was when the steps opened. Defaults to none: a new edition.
	saved?: SavedEdition;
	// What last time's staff brought, for a packing list that is still empty. Defaults to none.
	packing?: PackingToCopy[];
};

const saveEdition = ({ status, edition, saved, packing = [] }: EditionSave): Promise<number> => saveWithPhoto(edition.draft.photo, saved?.event, async (photoPath) => {
	const changes = {
		event: getChangedColumns(buildConEventRow(edition, status, photoPath), saved && buildConEventRow(saved, saved.event.status, saved.event.photo_path)),
		...findEditionChanges(edition, saved),
		packing: packing.map(({ name, person }) => ({
			name,
			member_id: person.memberId ?? null,
			person: person.name,
		})),
	};
	// A new con starts as an empty draft, which goes again when the rest is refused, so trying once more leaves no second.
	const eventId = saved?.event.id ?? await insertEvent({
		name: edition.draft.name.trim() || UNNAMED_EDITION,
		kind: 'con',
		status: 'concept',
		slug: '',
	});

	try {
		await getSupabase().rpc('save_con', {
			target_event: eventId,
			from_status: saved?.event.status ?? 'concept',
			changes,
		}).throwOnError();
	} catch (error) {
		if (!saved) {
			await getSupabase().rpc('delete_event', { target_event: eventId }).throwOnError();
		}

		throw error;
	}

	return eventId;
});

// What the database refuses (check_violation, 23514) on a con people are in already, and what to do about it, instead of
// "try again".
const REFUSALS = [
	{
		error: 'save_con: someone published',
		text: 'Een collega heeft deze con intussen gepubliceerd. Laad de pagina opnieuw en pas hem dan aan.',
	},
	{
		error: 'generate_blocks: people stand',
		text: 'Op die dag staan al mensen in het rooster. Haal ze eerst uit hun blokken, dan kun je de tijden of de bloklengte veranderen.',
	},
	{
		error: 'con_edition_days: people stand',
		text: 'Op een dag die je weghaalt, staan al mensen in het rooster. Haal ze eerst uit hun blokken.',
	},
	{
		error: 'con_edition_days: cards were scanned',
		text: 'Op een dag die je weghaalt, zijn al kaarten gescand. Die dag blijft staan.',
	},
	{
		error: 'con_editions: people stand in the roster',
		text: 'Er staan al mensen in het rooster, dus wie het indeelt ligt vast. Haal ze eerst uit hun blokken.',
	},
];

// Saves a con from its steps, a new one, a draft or a published one, and returns the event's id. Cons lists each
// convention's editions and Geld shows the names of the events, so 'cons' and 'money' load again with 'events'.
export const useSaveEdition = () => useSave({
	save: saveEdition,
	success: ({ status, saved }) => getSavedText(status, saved?.event.status),
	failure: (error) => REFUSALS.find((refusal) => error.message.startsWith(refusal.error))?.text ?? 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['events'], ['money'], ['cons']],
});
