// What: saves the plan form: the photo in Storage, the event (changed, or added under a free address), its private
// address, a con's days and staff, and for a copy the programme of the event it was copied from; then loads the events
// and Geld again. Its answer is the event's id. A toast says whether it worked.
// Why: the form has one save for a new event, a change and a copy, as a draft or published; the page only checks
// the form first and goes on to the event afterwards. Geld shows the names of the events, so it loads again too.
// Use: const save = useSaveEventDraft(); save.mutate({ status, draft, conDraft, startsAt, endsAt, source, isCopy },
// { onSuccess: (eventId) => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { parseDutchDateTime } from '@/lib/formatDates';
import { getImagePaths, getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

import { toStaffRow } from '../../_data/toStaffRow';
import type { ConDraft } from '../_parts/ConPlanning';
import type { Photo } from '../_parts/PhotoField';

import type { EventDraft, EventDraftSource } from './loadEventDraft';

type EventStatus = Database['public']['Enums']['event_status'];
type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// The last part of the event's address on the site, from its name: "Samen naar de bios" → "samen-naar-de-bios".
// Accents go ("café" → "cafe"), everything else that is not a letter or digit becomes a dash.
const makeSlug = (name: string): string => name
	.toLowerCase()
	.normalize('NFKD')
	.replace(/[̀-ͯ]/g, '')
	.replace(/[^a-z0-9]+/g, '-')
	.replace(/^-+|-+$/g, '')
	.slice(0, 60) || 'evenement';

// Puts the photo in Storage and returns its path: a file just picked is uploaded in its widths (uploadImage); a photo
// taken over from the event that is copied ("Dupliceren") is copied with its widths under a new name, so each event
// owns its own files and deleting one never removes the other's photo. Returns the path unchanged when nothing needs
// doing.
const storePhoto = async (photo: Photo | undefined, isCopy: boolean): Promise<string | null> => {
	if (photo?.file) {
		return uploadImage('event-photos', photo.file);
	}

	if (photo?.path && isCopy) {
		const bucket = getSupabase().storage.from('event-photos');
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
			const { error } = await bucket.copy(copy.from, copy.to);

			if (error) {
				throw error;
			}
		}

		return path;
	}

	return photo?.path ?? null;
};

// Adds a new event under the first free address: "samen-naar-de-bios", else "-2", "-3" … A taken address is refused
// by the unique slug (error 23505), and the next one is tried.
const insertEvent = async (values: Database['public']['Tables']['events']['Insert']): Promise<number> => {
	const base = makeSlug(values.name);

	for (let attempt = 1; attempt <= 20; attempt += 1) {
		const slug = attempt === 1 ? base : `${base}-${attempt}`;
		const { data, error } = await getSupabase()
			.from('events')
			.insert({
				...values,
				slug,
			})
			.select('id')
			.single();

		if (!error) {
			return data.id;
		}

		if (error.code !== '23505') {
			throw error;
		}
	}

	throw new Error('No free address for this event.');
};

// Makes the address match the form: added, changed or taken away. The address has its own table, so RLS can show it
// only to those with a spot.
const saveAddress = async (eventId: number, draft: EventDraft, hasSavedAddress: boolean) => {
	const addresses = getSupabase().from('event_addresses');
	const address = draft.address.trim();
	let result;

	if (draft.hasPrivateAddress && address && hasSavedAddress) {
		result = await addresses.update({ address }).eq('event_id', eventId);
	} else if (draft.hasPrivateAddress && address) {
		result = await addresses.insert({
			event_id: eventId,
			address,
		});
	} else if (hasSavedAddress) {
		result = await addresses.delete().eq('event_id', eventId);
	}

	if (result?.error) {
		throw result.error;
	}
};

// A copy ("Dupliceren") takes over the programme of the event it was copied from.
const copyProgramme = async (eventId: number, programme: ProgrammeItem[]) => {
	const { error } = await getSupabase().from('programme_items').insert(programme.map((item) => ({
		event_id: eventId,
		starts_at: item.starts_at,
		duration_minutes: item.duration_minutes,
		title: item.title,
		note: item.note,
		host_member_id: item.host_member_id,
	})));

	if (error) {
		throw error;
	}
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
		const { error } = await supabase.from('staff').delete().in('id', removedIds);

		if (error) {
			throw error;
		}
	}

	if (added.length === 0) {
		return;
	}

	const { error } = await supabase.from('staff').insert(added.map((person) => toStaffRow(eventId, person)));

	if (error) {
		throw error;
	}
};

// Saves the con's settings, days and staff, and makes the blocks of every day whose hours or block length changed.
// The database refuses new blocks for a day where people already stand (generate_blocks); that error comes back.
// `isCopy` is true for a copy ("Dupliceren"): its days and staff are new rows, not the original's.
const saveConDraft = async (eventId: number, draft: ConDraft, saved: ConDraft | undefined, isCopy: boolean) => {
	const supabase = getSupabase();
	const { error: settingsError } = await supabase
		.from('conventions')
		.update({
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
		.eq('event_id', eventId);

	if (settingsError) {
		throw settingsError;
	}

	const savedDays = isCopy ? [] : saved?.days ?? [];
	const keptIds = new Set(draft.days.map((day) => day.id));
	const removedIds = savedDays.flatMap((day) => (day.id !== undefined && !keptIds.has(day.id) ? [day.id] : []));
	const isNewLength = saved !== undefined && saved.blockMinutes !== draft.blockMinutes;

	if (removedIds.length > 0) {
		const { error } = await supabase.from('convention_days').delete().in('id', removedIds);

		if (error) {
			throw error;
		}
	}

	for (const day of draft.days) {
		if (!day.day || !day.opensAt || !day.closesAt) {
			continue;
		}

		const before = savedDays.find((item) => item.id === day.id);
		let dayId = isCopy ? undefined : day.id;

		if (dayId === undefined) {
			const { data, error } = await supabase
				.from('convention_days')
				.insert({
					event_id: eventId,
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.select('id')
				.single();

			if (error) {
				throw error;
			}

			dayId = data.id;
		} else if (before && (before.day !== day.day || before.opensAt !== day.opensAt || before.closesAt !== day.closesAt)) {
			const { error } = await supabase
				.from('convention_days')
				.update({
					day: day.day,
					opens_at: day.opensAt,
					closes_at: day.closesAt,
				})
				.eq('id', dayId);

			if (error) {
				throw error;
			}
		} else if (!isNewLength) {
			continue;
		}

		const { error } = await supabase.rpc('generate_blocks', { target_day: dayId });

		if (error) {
			throw error;
		}
	}

	await saveStaff(eventId, draft, saved, isCopy);
};

// What the page saves: the form, and the event it started from.
type EventDraftSave = {
	// Saved as a draft, or published.
	status: EventStatus;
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
		contribution: draft.hasContribution ? draft.contribution.trim() || null : null,
		bring_along: draft.bringAlong.trim() || null,
		age_note: draft.ageNote.trim() || null,
	};
	let eventId = editId;

	if (eventId) {
		const { error } = await getSupabase().from('events').update(values).eq('id', eventId);

		if (error) {
			throw error;
		}
	} else {
		eventId = await insertEvent({
			...values,
			kind: draft.kind,
			slug: '',
		});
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
		// Its error is not checked: the event is saved, and a photo left in Storage is shown nowhere, so saying the save
		// failed would be wrong.
		await getSupabase().storage.from('event-photos').remove(getImagePaths(oldPath));
	}

	return eventId;
};

export const useSaveEventDraft = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveEventDraft,
		// The toast shows as soon as the event is saved; the save stays pending until the events have loaded again.
		onSuccess: (_eventId, { status, source, isCopy }) => {
			const isPublished = findEditedEvent(source, isCopy)?.event.status === 'published';
			let title = 'Gepubliceerd. Het staat op de site en in de agenda.';

			if (status === 'concept') {
				title = 'Opgeslagen als concept. Alleen het event-team ziet het.';
			} else if (isPublished) {
				title = 'Opgeslagen.';
			}

			notify({ title });

			return Promise.all([
				queryClient.invalidateQueries({ queryKey: ['events'] }),
				queryClient.invalidateQueries({ queryKey: ['money'] }),
			]);
		},
		// generate_blocks refuses (check_violation, 23514) to redraw the blocks of a day where people already stand, so a
		// con day's hours or block length cannot change under them. Say that, instead of "try again".
		onError: (error) => {
			const isRosterInTheWay = error.message.startsWith('generate_blocks: people stand');

			notify({
				title: isRosterInTheWay
					? 'Op die dag staan al mensen in het rooster. Haal ze eerst uit hun blokken, dan kun je de tijden of de bloklengte veranderen.'
					: 'Opslaan lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		},
	});
};
