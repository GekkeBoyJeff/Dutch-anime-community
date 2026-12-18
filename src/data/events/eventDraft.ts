// The form that plans an event or changes one ("Plannen"), and the steps of a new edition of a con ("Nieuwe editie"):
// loading them from an event, and saving them. The event team plans (RLS); a con also saves its convention, days,
// roster settings and staff.

import { queryOptions } from '@tanstack/react-query';

import { EVENT_PHOTO_BUCKET, getEventPhotoUrl } from '@/data/events/eventPhotos';
import { loadEvents } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { toStaffRow } from '@/data/events/staff';
import { getSupabase } from '@/data/supabase';
import { removeImage, storePickedImage } from '@/data/uploadImage';
import type { PickedImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { getEditionName } from '@/lib/cons/getEditionName';
import { getDutchDay, getDutchMoment, getDutchTime, parseDutchDateTime } from '@/lib/formatDates';
import { getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import type { ConDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { Enums, Tables, TablesInsert } from '@/types/database.types';

// What the form holds. Dates and times are as the browser's date and time fields give them ("2026-12-06", "14:30").
export type EventDraft = {
	kind: Enums<'event_kind'>;
	name: string;
	shortDescription: string;
	description: string;
	date: string;
	lastDate: string;
	startTime: string;
	endTime: string;
	place: string;
	hasPrivateAddress: boolean;
	address: string;
	isWeekly: boolean;
	hasLimit: boolean;
	limit: number | null;
	// "Als het vol is": a waiting list, or signing up closes.
	hasWaitlist: boolean;
	hasContribution: boolean;
	contribution: string;
	// The contribution as one amount in euros, the price visitors see; null when it is no fixed amount.
	contributionEuros: number | null;
	// "Meenemen": what visitors bring themselves.
	bringAlong: string;
	// "Leeftijd": the youngest age that may come, 16 for everyone; null while the field under "Ouder" is empty.
	minimumAge: number | null;
	// Whether the age is typed in under "Ouder" instead of picked from the ages in EVENT_AGES.
	isOtherAge: boolean;
	photo?: PickedImage;
};

// Everyone at DAC is 16 or older, so an event for everyone is for 16 and up, and the event's page names no age.
const EVERYONE_AGE = 16;

// The ages "Leeftijd" offers to pick, youngest first. Any other age is typed in under "Ouder".
export const EVENT_AGES = [EVERYONE_AGE, 18, 21, 24];

// The saved event the form starts from, for a copy ("Dupliceren") or a change ("Aanpassen").
export type EventDraftSource = {
	loaded: LoadedEvent;
	address?: string;
	programme: Tables<'programme_items'>[];
	// For a con: its days and roster settings.
	conDraft?: ConDraft;
};

// The form of a new event.
export const EMPTY_EVENT_DRAFT: EventDraft = {
	kind: 'meetup',
	name: '',
	shortDescription: '',
	description: '',
	date: '',
	lastDate: '',
	startTime: '',
	endTime: '',
	place: '',
	hasPrivateAddress: false,
	address: '',
	isWeekly: false,
	hasLimit: false,
	limit: null,
	hasWaitlist: true,
	hasContribution: false,
	contribution: '',
	contributionEuros: null,
	bringAlong: '',
	minimumAge: EVERYONE_AGE,
	isOtherAge: false,
};

// The con's part of the form of a new con: no convention ("Geen conventie"), blocks of 2 hours, 3 to 6 people per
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
};

// "Leeftijd" in the form, from the age as it is stored ("18+"). A text typed before the age was a choice ("Vanaf 18
// jaar") counts by its first number; without a number, or with 16 or younger, the event is for everyone.
const readStoredAge = (ageNote: string | null) => {
	const age = Number(ageNote?.match(/\d+/)?.[0] ?? EVERYONE_AGE);
	const minimumAge = age > EVERYONE_AGE ? age : EVERYONE_AGE;

	return {
		minimumAge,
		isOtherAge: !EVENT_AGES.includes(minimumAge),
	};
};

// The form filled in from an existing event. For a weekly event this is its first time, not its next.
const buildEventDraft = (source: EventDraftSource): EventDraft => {
	const { event } = source.loaded;
	const startsAt = new Date(event.starts_at);
	const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

	return {
		kind: event.kind,
		name: event.name,
		shortDescription: event.short_description ?? '',
		description: event.description ?? '',
		date: getDutchDay(startsAt),
		lastDate: endsAt ? getDutchDay(endsAt) : '',
		startTime: getDutchTime(startsAt),
		endTime: endsAt ? getDutchTime(endsAt) : '',
		place: event.place ?? '',
		hasPrivateAddress: source.address !== undefined,
		address: source.address ?? '',
		isWeekly: event.is_weekly,
		hasLimit: event.signup_limit !== null,
		limit: event.signup_limit,
		hasWaitlist: event.has_waitlist,
		hasContribution: event.contribution !== null,
		contribution: event.contribution ?? '',
		contributionEuros: event.contribution_cents === null ? null : event.contribution_cents / 100,
		bringAlong: event.bring_along ?? '',
		...readStoredAge(event.age_note),
		photo: event.photo_path
			? {
				path: event.photo_path,
				previewUrl: getEventPhotoUrl(event.photo_path),
			}
			: undefined,
	};
};

// A moment as a datetime-local field writes it, in Dutch time ("2026-11-18T23:59").
const toMomentField = (value: string | null): string => {
	if (!value) {
		return '';
	}

	return getDutchMoment(value);
};

// Loads a con's settings, days and staff into the form. The save compares the form with them, to know which days and
// staff were added or taken away.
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
			id: day.id,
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
		})),
		blockMinutes: settings.block_minutes,
		minPerBlock: settings.min_per_block,
		maxPerBlock: settings.max_per_block,
		signupClosesAt: toMomentField(settings.signup_closes_at),
		setupAt: toMomentField(settings.setup_at),
		staffEntrance: settings.staff_entrance ?? '',
		stand: settings.stand ?? '',
		isConTicketNeeded: settings.needs_con_ticket,
		ticketUrl: settings.ticket_url ?? '',
	};
};

// Loads the event the form starts from, with its address and programme, and fills the form in from it.
// `ownMemberId` is the viewer's member id. Without an event to start from, the form starts empty.
const loadEventDraft = async (eventId: number | undefined, ownMemberId: number) => {
	if (!eventId) {
		return { draft: EMPTY_EVENT_DRAFT };
	}

	const supabase = getSupabase();
	const [events, addressResult, programmeResult] = await Promise.all([
		loadEvents(ownMemberId, eventId),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle().throwOnError(),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at').throwOnError(),
	]);

	const loaded = events[0];

	if (!loaded) {
		return null;
	}

	const source = {
		loaded,
		address: addressResult.data?.address,
		programme: programmeResult.data,
		conDraft: loaded.event.kind === 'con' ? await loadConDraft(eventId) : undefined,
	};

	return {
		draft: buildEventDraft(source),
		source,
	};
};

// What the plan form starts from: empty for "Nieuw evenement", or the saved event with its address, programme and, for a
// con, its roster settings, days and staff for "Aanpassen" (?id=) and "Dupliceren" (?kopie=); null when that event does
// not exist. The save compares the form with it. Every save about events loads it again.
export const eventDraftQuery = (eventId: number | undefined, ownMemberId: number) => queryOptions({
	queryKey: ['events', 'draft', eventId ?? 'new'],
	queryFn: () => loadEventDraft(eventId, ownMemberId),
});

// What "Nieuwe editie" starts from for a convention: its name and place, and its newest edition as the plan form loads
// it (the event with its photo and texts, its days with their hours, its staff and its roster settings), which the new
// edition takes over.
export type NewEditionStart = {
	conventionName: string;
	conventionPlace: string;
	// The newest edition. Defaults to none: the convention has no edition yet.
	latest?: {
		// Its name without the convention's: "Zomer 2027".
		name: string;
		draft: EventDraft;
		source: EventDraftSource;
	};
};

const loadNewEditionStart = async (conventionId: number, ownMemberId: number): Promise<NewEditionStart | null> => {
	const { data: convention } = await getSupabase()
		.from('conventions')
		.select('name, place, con_editions (events (id, name, starts_at))')
		.eq('id', conventionId)
		.maybeSingle()
		.throwOnError();

	if (!convention) {
		return null;
	}

	const newestFirst = convention.con_editions.toSorted((first, second) => second.events.starts_at.localeCompare(first.events.starts_at));
	const newest = newestFirst[0];
	const start: NewEditionStart = {
		conventionName: convention.name,
		conventionPlace: convention.place,
	};
	const loaded = newest ? await loadEventDraft(newest.events.id, ownMemberId) : null;

	if (!newest || !loaded?.source) {
		return start;
	}

	return {
		...start,
		latest: {
			name: getEditionName(newest.events.name, convention.name, newest.events.starts_at),
			draft: loaded.draft,
			source: loaded.source,
		},
	};
};

// What "Nieuwe editie" of a convention starts from; null when the convention does not exist or the viewer may not see
// it. RLS leaves out the editions this member may not see.
export const newEditionQuery = (conventionId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', 'new-edition', conventionId],
	queryFn: () => loadNewEditionStart(conventionId, ownMemberId),
});

// The last part of the event's address on the site, from its name: "Samen naar de bios" → "samen-naar-de-bios".
// Accents go ("café" → "cafe"), everything else that is not a letter or digit becomes a dash.
const makeSlug = (name: string): string => name
	.toLowerCase()
	.normalize('NFKD')
	.replace(/[̀-ͯ]/g, '')
	.replace(/[^a-z0-9]+/g, '-')
	.replace(/^-+|-+$/g, '')
	.slice(0, 60) || 'evenement';

// Puts the photo in Storage and returns its path. A photo taken over from the event that is copied ("Dupliceren") is
// copied with its widths under a new name, so each event owns its own files and deleting one never removes the other's
// photo. Anything else goes through storePickedImage: a file just picked is uploaded, a stored photo keeps its path.
const storePhoto = async (photo: PickedImage | undefined, isCopy: boolean): Promise<string | null> => {
	if (isCopy && photo?.path && !photo.file) {
		const bucket = getSupabase().storage.from(EVENT_PHOTO_BUCKET).throwOnError();
		const sourcePath = photo.path;
		const path = `${crypto.randomUUID()}.${sourcePath.split('.').pop()}`;
		// The photo itself, then each width to the same width under the new name.
		const copies = [
			{
				from: sourcePath,
				to: path,
			},
			...IMAGE_WIDTHS.map((width) => ({
				from: getImageWidthPath(sourcePath, width),
				to: getImageWidthPath(path, width),
			})),
		];

		for (const copy of copies) {
			await bucket.copy(copy.from, copy.to);
		}

		return path;
	}

	return storePickedImage(EVENT_PHOTO_BUCKET, photo);
};

// Makes a new event under the first free address from its name: `insert` is tried with "samen-naar-de-bios", else
// "-2", "-3" … A taken address is refused by the unique slug (error 23505), and the next one is tried. Returns the new
// event's id, which `insert` returns. The plan form adds an event through it, and so does "Nieuwe editie" on a
// convention.
const insertUnderFreeSlug = async (name: string, insert: (slug: string) => Promise<number>): Promise<number> => {
	const base = makeSlug(name);

	for (let attempt = 1; attempt <= 20; attempt += 1) {
		const slug = attempt === 1 ? base : `${base}-${attempt}`;

		try {
			return await insert(slug);
		} catch (error) {
			const isSlugTaken = error instanceof Error && 'code' in error && error.code === '23505';

			if (!isSlugTaken) {
				throw error;
			}
		}
	}

	throw new Error('No free address for this event.');
};

// Adds a new event under the first free address.
const insertEvent = (values: TablesInsert<'events'>): Promise<number> => insertUnderFreeSlug(values.name, async (slug) => {
	const { data } = await getSupabase()
		.from('events')
		.insert({
			...values,
			slug,
		})
		.select('id')
		.single()
		.throwOnError();

	return data.id;
});

// Makes the address match the form: added, changed or taken away. The address has its own table, so RLS can show it
// only to those with a spot.
const saveAddress = async (eventId: number, draft: EventDraft, hasSavedAddress: boolean) => {
	const addresses = getSupabase().from('event_addresses');
	const address = draft.address.trim();

	if (draft.hasPrivateAddress && address && hasSavedAddress) {
		await addresses.update({ address }).eq('event_id', eventId).throwOnError();
	} else if (draft.hasPrivateAddress && address) {
		await addresses.insert({
			event_id: eventId,
			address,
		}).throwOnError();
	} else if (hasSavedAddress) {
		await addresses.delete().eq('event_id', eventId).throwOnError();
	}
};

// A copy ("Dupliceren") takes over the programme of the event it was copied from.
const copyProgramme = async (eventId: number, programme: Tables<'programme_items'>[]) => {
	await getSupabase().from('programme_items').insert(programme.map((item) => ({
		event_id: eventId,
		starts_at: item.starts_at,
		duration_minutes: item.duration_minutes,
		title: item.title,
		note: item.note,
		host_member_id: item.host_member_id,
	}))).throwOnError();
};

// Adds and removes staff as the form says. A member who is added gets a notification (trigger notify_new_staff);
// someone who is removed also leaves the roster (their entries go with the staff row).
const saveStaff = async (eventId: number, draft: ConDraft, saved: ConDraft | undefined, isCopy: boolean) => {
	const supabase = getSupabase();
	const savedStaff = isCopy ? [] : saved?.staff ?? [];
	const keptIds = new Set(draft.staff.map((person) => person.id));
	const removedIds = savedStaff.flatMap((person) => (person.id !== undefined && !keptIds.has(person.id) ? [person.id] : []));
	const added = draft.staff.filter((person) => isCopy || person.id === undefined);

	if (removedIds.length > 0) {
		await supabase.from('staff').delete().in('id', removedIds).throwOnError();
	}

	if (added.length === 0) {
		return;
	}

	await supabase.from('staff').insert(added.map((person) => toStaffRow(eventId, person))).throwOnError();
};

// Saves the con's convention, settings, days and staff, and makes the blocks of every day whose hours or block length
// changed. The database refuses new blocks for a day where people already stand (generate_blocks); that error comes
// back. `isCopy` is true for a copy ("Dupliceren"): its days and staff are new rows, not the original's. A copy keeps
// the original's convention, because its form starts from the original's con draft.
const saveConDraft = async (eventId: number, draft: ConDraft, saved: ConDraft | undefined, isCopy: boolean) => {
	const supabase = getSupabase();
	await supabase
		.from('con_editions')
		.update({
			convention_id: draft.conventionId,
			block_minutes: draft.blockMinutes,
			min_per_block: draft.minPerBlock ?? 1,
			max_per_block: draft.maxPerBlock ?? draft.minPerBlock ?? 1,
			signup_closes_at: draft.signupClosesAt ? parseDutchDateTime(draft.signupClosesAt).toISOString() : null,
			setup_at: draft.setupAt ? parseDutchDateTime(draft.setupAt).toISOString() : null,
			staff_entrance: draft.staffEntrance.trim() || null,
			stand: draft.stand.trim() || null,
			needs_con_ticket: draft.isConTicketNeeded,
			ticket_url: draft.isConTicketNeeded ? draft.ticketUrl.trim() || null : null,
		})
		.eq('event_id', eventId)
		.throwOnError();

	const savedDays = isCopy ? [] : saved?.days ?? [];
	const keptIds = new Set(draft.days.map((day) => day.id));
	const removedIds = savedDays.flatMap((day) => (day.id !== undefined && !keptIds.has(day.id) ? [day.id] : []));
	const isNewLength = saved !== undefined && saved.blockMinutes !== draft.blockMinutes;

	if (removedIds.length > 0) {
		await supabase.from('con_edition_days').delete().in('id', removedIds).throwOnError();
	}

	for (const day of draft.days) {
		if (!day.day || !day.opensAt || !day.closesAt) {
			continue;
		}

		const before = savedDays.find((item) => item.id === day.id);
		let dayId = isCopy ? undefined : day.id;

		if (dayId === undefined) {
			const { data } = await supabase
				.from('con_edition_days')
				.insert({
					event_id: eventId,
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.select('id')
				.single()
				.throwOnError();

			dayId = data.id;
		} else if (before && (before.day !== day.day || before.opensAt !== day.opensAt || before.closesAt !== day.closesAt)) {
			await supabase
				.from('con_edition_days')
				.update({
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.eq('id', dayId)
				.throwOnError();
		} else if (!isNewLength) {
			continue;
		}

		await supabase.rpc('generate_blocks', { target_day: dayId }).throwOnError();
	}

	await saveStaff(eventId, draft, saved, isCopy);
};

// What the page saves: the form, and the event it started from.
type EventDraftSave = {
	// Saved as a draft, or published.
	status: Enums<'event_status'>;
	// The form as it is filled in.
	draft: EventDraft;
	// When the event starts and ends, from the form (for a con, from its days).
	startsAt: Date;
	endsAt?: Date;
	// For a con: its days and roster settings.
	conDraft: ConDraft;
	// The event the form started from, when it changes one ("Aanpassen") or copies one ("Dupliceren"). Defaults to
	// none: a new event.
	source?: EventDraftSource;
	// Whether the form copies the source into a new event ("Dupliceren") instead of changing it.
	isCopy: boolean;
};

// The contribution as it is stored, and as the form's preview shows it: no text means free, and an amount only counts
// together with a text.
export const getStoredContribution = (draft: EventDraft) => {
	const contribution = draft.hasContribution ? draft.contribution.trim() || null : null;

	return {
		contribution,
		contribution_cents: contribution && draft.contributionEuros !== null ? Math.round(draft.contributionEuros * 100) : null,
	};
};

// The age as it is stored, and as the event's page and the form's preview show it under "Goed om te weten": "18+", or
// null for an event for everyone, which names no age.
export const getStoredAgeNote = (draft: EventDraft): string | null => {
	if (draft.minimumAge === null || draft.minimumAge <= EVERYONE_AGE) {
		return null;
	}

	return `${draft.minimumAge}+`;
};

// The event that changes: the source, unless the form copies it.
const findEditedEvent = (source: EventDraftSource | undefined, isCopy: boolean) => (isCopy ? undefined : source?.loaded);

const saveEventDraft = async ({
	status,
	draft,
	conDraft,
	startsAt,
	endsAt,
	source,
	isCopy,
}: EventDraftSave): Promise<number> => {
	const existing = findEditedEvent(source, isCopy);
	const editId = existing?.event.id;
	const photoPath = await storePhoto(draft.photo, isCopy);
	const values = {
		status,
		photo_path: photoPath,
		name: draft.name.trim(),
		short_description: draft.shortDescription.trim() || null,
		description: draft.description.trim() || null,
		starts_at: startsAt.toISOString(),
		ends_at: endsAt?.toISOString() ?? null,
		place: draft.place.trim() || null,
		is_weekly: draft.kind !== 'con' && draft.isWeekly,
		signup_limit: draft.hasLimit ? draft.limit : null,
		has_waitlist: draft.hasWaitlist,
		...getStoredContribution(draft),
		bring_along: draft.bringAlong.trim() || null,
		age_note: getStoredAgeNote(draft),
	};
	let eventId = editId;

	try {
		if (eventId) {
			await getSupabase().from('events').update(values).eq('id', eventId).throwOnError();
		} else {
			eventId = await insertEvent({
				...values,
				kind: draft.kind,
				slug: '',
			});
		}
	} catch (error) {
		// No event points at a photo this save uploaded or copied, so nothing would ever show or remove it. A later step
		// that fails leaves it: the event points at it by then.
		if (photoPath && photoPath !== draft.photo?.path) {
			await removeImage(EVENT_PHOTO_BUCKET, photoPath);
		}

		throw error;
	}

	await saveAddress(eventId, draft, editId !== undefined && source?.address !== undefined);

	if (draft.kind === 'con') {
		await saveConDraft(eventId, conDraft, source?.conDraft, isCopy);
	}

	if (isCopy && source && source.programme.length > 0) {
		await copyProgramme(eventId, source.programme);
	}

	// The old photo goes, with its widths, once the event no longer points at it.
	const oldPath = existing?.event.photo_path;

	if (oldPath && oldPath !== photoPath) {
		await removeImage(EVENT_PHOTO_BUCKET, oldPath);
	}

	return eventId;
};

// Saves the plan form, for a new event, a change and a copy, as a draft or published, and returns the event's id. Geld
// shows the names of the events, so 'money' loads again with 'events'.
export const useSaveEventDraft = () => useSave({
	save: saveEventDraft,
	success: ({ status, source, isCopy }) => {
		if (status === 'concept') {
			return 'Opgeslagen als concept. Alleen het event-team ziet het.';
		}

		const isPublished = findEditedEvent(source, isCopy)?.event.status === 'published';

		return isPublished ? 'Opgeslagen.' : 'Gepubliceerd. Het staat op de site en in de agenda.';
	},
	// generate_blocks refuses (check_violation, 23514) to redraw the blocks of a day where people already stand, so a
	// con day's hours or block length cannot change under them. Say that, instead of "try again".
	failure: (error) => (error.message.startsWith('generate_blocks: people stand')
		? 'Op die dag staan al mensen in het rooster. Haal ze eerst uit hun blokken, dan kun je de tijden of de bloklengte veranderen.'
		: 'Opslaan lukte niet. Probeer het opnieuw.'),
	// A con's convention is saved with it, and Cons lists each convention's editions, so 'cons' loads again too.
	refresh: [['events'], ['money'], ['cons']],
});
