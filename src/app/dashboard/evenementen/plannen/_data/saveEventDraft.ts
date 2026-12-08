// What: saves the plan form: the photo in Storage, the event (changed, or added under a free address), its private
// address, a con's days and staff, and for a copy the programme of the event it was copied from. Returns the event's id.
// Why: the form has one save for a new event, a change and a copy, as a draft or published; the page only checks
// the form first and says how it went.
// Use: const eventId = await saveEventDraft({ status, draft, startsAt, endsAt, conDraft, source, editId, copyId });

import { getImagePaths, getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';
import type { Database } from '@/types/database.types';

import type { ConDraft } from '../_parts/ConPlanning';
import { saveConDraft } from '../_parts/ConPlanning';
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

// What the page saves: the form, and the event it started from.
type EventDraftToSave = {
	// Saved as a draft, or published.
	status: EventStatus;
	// The form as it is filled in.
	draft: EventDraft;
	// When the event starts and ends, from the form (for a con, from its days).
	startsAt: Date;
	endsAt?: Date;
	// For a con: its days and roster settings.
	conDraft: ConDraft;
	// The event the form started from, when it changes one ("Aanpassen") or copies one ("Dupliceren").
	source?: EventDraftSource;
	// The id of the event that changes ("Aanpassen").
	editId?: number;
	// The id of the event that is copied ("Dupliceren").
	copyId?: number;
};

export const saveEventDraft = async ({
	status,
	draft,
	startsAt,
	endsAt,
	conDraft,
	source,
	editId,
	copyId,
}: EventDraftToSave): Promise<number> => {
	const existing = editId ? source?.loaded : undefined;
	const photoPath = await storePhoto(draft.photo, copyId !== undefined);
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
		await saveConDraft(eventId, conDraft, source?.conDraft, copyId !== undefined);
	}

	if (copyId && source && source.programme.length > 0) {
		await copyProgramme(eventId, source.programme);
	}

	// The old photo goes, with its widths, once the event no longer points at it.
	const oldPath = existing?.event.photo_path;

	if (oldPath && oldPath !== photoPath) {
		await getSupabase().storage.from('event-photos').remove(getImagePaths(oldPath));
	}

	return eventId;
};
