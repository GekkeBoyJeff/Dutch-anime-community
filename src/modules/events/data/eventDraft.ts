// The form that plans a meetup or an online event or changes one ("Plannen"): loading it from an event, and saving it.
// The event team plans (RLS). The steps that make a con (editionDraft.ts) hold its event in the same form, so what both
// use is exported.

import { queryOptions } from '@tanstack/react-query';

import { hasErrorCode } from '@/data/hasErrorCode';
import { getSupabase } from '@/data/supabase';
import { removeImage, storePickedImage } from '@/data/uploadImage';
import type { PickedImage } from '@/data/uploadImage';
import { SAVE_FAILURE, useSave } from '@/data/useSave';
import { getDutchDay, getDutchTime } from '@/lib/formatDates';
import { getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import { EVENT_PHOTO_BUCKET, getEventPhotoUrl } from '@/modules/events/data/eventPhotos';
import type { LoadedEvent } from '@/modules/events/data/events';
import { loadEventsFromRows, loadSignUps } from '@/modules/events/data/events';
import { loadProgramme } from '@/modules/events/data/programme';
import { EVERYONE_AGE, getStoredAgeNote } from '@/modules/events/lib/describeEventForm';
import type { Enums, Tables, TablesInsert, TablesUpdate } from '@/types/database.types';

// What the form holds. Dates and times are as the browser's date and time fields give them ("2026-12-06", "14:30").
export type EventDraft = {
	kind: Enums<'event_kind'>;
	name: string;
	shortDescription: string;
	description: string;
	date: string;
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

// The ages "Leeftijd" offers to pick, youngest first. Any other age is typed in under "Ouder".
export const EVENT_AGES = [EVERYONE_AGE, 18, 21, 24];

// The saved event the form starts from, for a copy ("Dupliceren") or a change ("Aanpassen").
export type EventDraftSource = {
	// Its row. Only a draft can be without a date.
	event: Tables<'events'>;
	address?: string;
	programme: Tables<'programme_items'>[];
};

// The form of a new event.
export const EMPTY_EVENT_DRAFT: EventDraft = {
	kind: 'meetup',
	name: '',
	shortDescription: '',
	description: '',
	date: '',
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
export const toEventDraft = ({ event, address }: { event: Tables<'events'>; address?: string }): EventDraft => {
	const startsAt = event.starts_at ? new Date(event.starts_at) : undefined;
	const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

	return {
		kind: event.kind,
		name: event.name,
		shortDescription: event.short_description ?? '',
		description: event.description ?? '',
		date: startsAt ? getDutchDay(startsAt) : '',
		startTime: startsAt ? getDutchTime(startsAt) : '',
		endTime: endsAt ? getDutchTime(endsAt) : '',
		place: event.place ?? '',
		hasPrivateAddress: address !== undefined,
		address: address ?? '',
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

// Loads a saved event with its address and programme; undefined when it does not exist or the viewer may not see it.
export const loadEventDraftSource = async (eventId: number): Promise<EventDraftSource | undefined> => {
	const supabase = getSupabase();
	const [eventResult, addressResult, programme] = await Promise.all([
		supabase.from('events').select('*').eq('id', eventId).maybeSingle().throwOnError(),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle().throwOnError(),
		loadProgramme(eventId),
	]);

	return eventResult.data
		? {
			event: eventResult.data,
			address: addressResult.data?.address,
			programme,
		}
		: undefined;
};

// What the plan form starts from: the form, and for an event that exists the event as it is saved, and as a page shows
// it (who is on its list).
type LoadedEventDraft = {
	draft: EventDraft;
	source?: EventDraftSource;
	loaded?: LoadedEvent;
};

// Loads the event the form starts from and fills the form in from it. `ownMemberId` is the viewer's member id. Without
// an event to start from, the form starts empty.
const loadEventDraft = async (eventId: number | undefined, ownMemberId: number): Promise<LoadedEventDraft | null> => {
	if (!eventId) {
		return { draft: EMPTY_EVENT_DRAFT };
	}

	const [source, signUps] = await Promise.all([loadEventDraftSource(eventId), loadSignUps(eventId)]);
	const event = source?.event;

	// A con is changed in the steps it is made in ("Nieuwe editie"), and only a draft of one is without a date.
	if (!source || !event?.starts_at || event.kind === 'con') {
		return null;
	}

	// starts_at is written out again so the type knows what the check above found: the event has a date.
	const [loaded] = await loadEventsFromRows([{ ...event, starts_at: event.starts_at }], signUps, ownMemberId);

	return {
		draft: toEventDraft(source),
		source,
		loaded,
	};
};

// What the plan form starts from: empty for "Nieuw evenement", or the saved event with its address and programme for
// "Aanpassen" (?id=) and "Dupliceren" (?kopie=); null when that event does not exist or is a con. The save compares the
// form with it. Every save about events loads it again.
export const eventDraftQuery = (eventId: number | undefined, ownMemberId: number) => queryOptions({
	queryKey: ['events', 'draft', eventId ?? 'new'],
	queryFn: () => loadEventDraft(eventId, ownMemberId),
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

// Puts the photo in Storage and returns its path. A stored photo on a new event comes from the event that was copied
// ("Dupliceren"), and is copied with its widths under a new name, so each event owns its own files and deleting one never
// removes the other's photo. Anything else goes through storePickedImage: a file just picked is uploaded, a stored photo
// keeps its path.
const storePhoto = async (photo: PickedImage | undefined, isNewEvent: boolean): Promise<string | null> => {
	if (isNewEvent && photo?.path && !photo.file) {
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

		try {
			for (const copy of copies) {
				await bucket.copy(copy.from, copy.to);
			}
		} catch (error) {
			// No event ever points at a copy that is only partly there.
			await removeImage(EVENT_PHOTO_BUCKET, path);
			throw error;
		}

		return path;
	}

	return storePickedImage(EVENT_PHOTO_BUCKET, photo);
};

// Saves an event with its photo: the photo is stored first, and `save` gets its path and returns the event's id. When
// that fails, the photo this save stored goes again, so no file is left that nothing would ever show or remove; when it
// worked, the photo it replaced goes. `existing` is the event that changes, or undefined for a new one.
export const saveWithPhoto = async (
	photo: PickedImage | undefined,
	existing: Pick<Tables<'events'>, 'photo_path'> | undefined,
	save: (photoPath: string | null) => Promise<number>,
): Promise<number> => {
	const photoPath = await storePhoto(photo, existing === undefined);
	let eventId: number;

	try {
		eventId = await save(photoPath);
	} catch (error) {
		if (photoPath !== null && photoPath !== photo?.path) {
			await removeImage(EVENT_PHOTO_BUCKET, photoPath);
		}

		throw error;
	}

	const oldPath = existing?.photo_path;

	if (oldPath && oldPath !== photoPath) {
		await removeImage(EVENT_PHOTO_BUCKET, oldPath);
	}

	return eventId;
};

// Makes a new event under the first free address from its name: `insert` is tried with "samen-naar-de-bios", else
// "-2", "-3" … A taken address is refused by the unique slug (error 23505), and the next one is tried. Returns the new
// event's id, which `insert` returns.
const insertUnderFreeSlug = async (name: string, insert: (slug: string) => Promise<number>): Promise<number> => {
	const base = makeSlug(name);

	for (let attempt = 1; attempt <= 20; attempt += 1) {
		const slug = attempt === 1 ? base : `${base}-${attempt}`;

		try {
			return await insert(slug);
		} catch (error) {
			const isSlugTaken = hasErrorCode(error, '23505');

			if (!isSlugTaken) {
				throw error;
			}
		}
	}

	throw new Error('No free address for this event.');
};

// Adds a new event under the first free address.
export const insertEvent = (values: TablesInsert<'events'>): Promise<number> => insertUnderFreeSlug(values.name, async (slug) => {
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

// The exact address as it is stored, only for those with a spot; null without one.
export const getStoredAddress = (draft: EventDraft): string | null => (draft.hasPrivateAddress && draft.address.trim()) || null;

// Makes the address match the form: added, changed or taken away. The address has its own table, so RLS can show it
// only to those with a spot. The column grants let the event team change the address, never event_id, which an upsert
// that writes over a row sets too: so the upsert only adds a missing row and the update sets the address. When two of
// the team save at once the last address stays; when one takes it away between the other's two requests, the update
// finds no row and that save fails.
const saveAddress = async (eventId: number, draft: EventDraft) => {
	const addresses = getSupabase().from('event_addresses');
	const address = getStoredAddress(draft);

	if (address === null) {
		await addresses.delete().eq('event_id', eventId).throwOnError();
		return;
	}

	await addresses.upsert({
		event_id: eventId,
		address,
	}, { ignoreDuplicates: true }).throwOnError();
	await addresses.update({ address }).eq('event_id', eventId).select('event_id').single().throwOnError();
};

// A copy ("Dupliceren") takes over the programme of the event it was copied from.
const copyProgramme = async (eventId: number, programme: Tables<'programme_items'>[]) => {
	await getSupabase().from('programme_items').insert(programme.map((item) => ({
		event_id: eventId,
		starts_at: item.starts_at,
		duration_minutes: item.duration_minutes,
		title: item.title,
		note: item.note,
		is_staff_only: item.is_staff_only,
		host_member_id: item.host_member_id,
	}))).throwOnError();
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

// The columns a form fills in of an event of any kind.
export const buildEventRow = (draft: EventDraft) => ({
	name: draft.name.trim(),
	short_description: draft.shortDescription.trim() || null,
	description: draft.description.trim() || null,
	place: draft.place.trim() || null,
	is_weekly: draft.isWeekly,
	signup_limit: draft.hasLimit ? draft.limit : null,
	has_waitlist: draft.hasWaitlist,
	...getStoredContribution(draft),
	bring_along: draft.bringAlong.trim() || null,
	age_note: getStoredAgeNote(draft),
});

// What the page saves: the form, and the event it started from.
type EventDraftSave = {
	// Saved as a draft, or published.
	status: Enums<'event_status'>;
	// The form as it is filled in.
	draft: EventDraft;
	// When the event starts, and when it ends. Without an end nobody said.
	startsAt: Date;
	endsAt?: Date;
	// The event the form started from, when it changes one ("Aanpassen") or copies one ("Dupliceren"). Defaults to
	// none: a new event.
	source?: EventDraftSource;
	// Whether the form copies the source into a new event ("Dupliceren") instead of changing it.
	isCopy: boolean;
};

// The event that changes: the source, unless the form copies it.
const findEditedEvent = (source: EventDraftSource | undefined, isCopy: boolean) => (isCopy ? undefined : source?.event);

// Changes the event's row, while it still has the status the form started from: a draft a colleague published meanwhile
// does not become a draft again, but fails the save.
const updateEvent = async (existing: Tables<'events'>, values: TablesUpdate<'events'>): Promise<number> => {
	const { data } = await getSupabase()
		.from('events')
		.update(values)
		.eq('id', existing.id)
		.eq('status', existing.status)
		.select('id')
		.single()
		.throwOnError();

	return data.id;
};

const saveEventDraft = ({ status, draft, startsAt, endsAt, source, isCopy }: EventDraftSave): Promise<number> => {
	const existing = findEditedEvent(source, isCopy);

	return saveWithPhoto(draft.photo, existing, async (photoPath) => {
		const values = {
			...buildEventRow(draft),
			status,
			photo_path: photoPath,
			starts_at: startsAt.toISOString(),
			ends_at: endsAt?.toISOString() ?? null,
		};
		const eventId = existing
			? await updateEvent(existing, values)
			: await insertEvent({
				...values,
				kind: draft.kind,
				slug: '',
			});

		try {
			await saveAddress(eventId, draft);

			if (isCopy && source && source.programme.length > 0) {
				await copyProgramme(eventId, source.programme);
			}
		} catch (error) {
			// Half of a new event goes again, so trying once more does not leave a second one. An event that existed keeps
			// what was saved, and the form loads it again.
			if (!existing) {
				await getSupabase().rpc('delete_event', { target_event: eventId }).throwOnError();
			}

			throw error;
		}

		return eventId;
	});
};

// What the toast says once an event is saved, from its new status and the one it had.
export const getSavedText = (status: Enums<'event_status'>, oldStatus: Enums<'event_status'> | undefined): string => {
	if (status === 'concept') {
		return 'Opgeslagen als concept. Je vindt het onder Evenementen › Concepten.';
	}

	return oldStatus === 'published' ? 'Opgeslagen.' : 'Gepubliceerd. Het staat op de site en in de agenda.';
};

// Saves the plan form, for a new event, a change and a copy, as a draft or published, and returns the event's id. Geld
// shows the names of the events, so 'money' loads again with 'events'.
export const useSaveEventDraft = () => useSave({
	save: saveEventDraft,
	success: ({ status, source, isCopy }) => getSavedText(status, findEditedEvent(source, isCopy)?.status),
	failure: SAVE_FAILURE,
	// The save has several steps, some of which may have saved, and a colleague may have changed the event meanwhile.
	refreshAfterFailure: true,
	refresh: [['events'], ['money']],
});
