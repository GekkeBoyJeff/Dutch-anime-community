// What: loads the event that the plan form starts from, with its private address, its programme and, for a con, its
// days; and fills the form in from it (buildEventDraft).
// Why: "Aanpassen" (?id=) changes an event and "Dupliceren" (?kopie=) copies one; both start from the event as it is
// saved.
// Use: const loadedSource = await loadEventDraft(sourceId, own.id);
// if (loadedSource) setDraft(buildEventDraft(loadedSource));

import { getEventPhotoUrl, loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { ConDraft } from '../_parts/ConPlanning';
import { loadConDraft } from '../_parts/ConPlanning';
import type { Photo } from '../_parts/PhotoField';

type EventKind = Database['public']['Enums']['event_kind'];
type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// What the form holds. Dates and times are as the browser's date and time fields give them ("2026-12-06", "14:30").
export type EventDraft = {
	kind: EventKind;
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
	bringAlong: string;
	ageNote: string;
	photo?: Photo;
};

// The saved event the form starts from, for a copy ("Dupliceren") or a change ("Aanpassen").
export type EventDraftSource = {
	loaded: LoadedEvent;
	address?: string;
	programme: ProgrammeItem[];
	// For a con: its days and roster settings.
	conDraft?: ConDraft;
};

// A date as the browser's date field writes it, in the browser's own time zone. Swedish writes dates as 2026-12-06,
// exactly the format the field needs.
const toDateField = (date: Date): string => date.toLocaleDateString('sv-SE');

const toTimeField = (date: Date): string => date.toLocaleTimeString('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

// The form filled in from an existing event. For a weekly event this is its first time, not its next.
export const buildEventDraft = (source: EventDraftSource): EventDraft => {
	const { event } = source.loaded;
	const startsAt = new Date(event.starts_at);
	const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

	return {
		kind: event.kind,
		name: event.name,
		shortDescription: event.short_description ?? '',
		description: event.description ?? '',
		date: toDateField(startsAt),
		lastDate: endsAt ? toDateField(endsAt) : '',
		startTime: toTimeField(startsAt),
		endTime: endsAt ? toTimeField(endsAt) : '',
		place: event.place ?? '',
		hasPrivateAddress: source.address !== undefined,
		address: source.address ?? '',
		isWeekly: event.is_weekly,
		hasLimit: event.signup_limit !== null,
		limit: event.signup_limit,
		hasWaitlist: event.has_waitlist,
		hasContribution: event.contribution !== null,
		contribution: event.contribution ?? '',
		bringAlong: event.bring_along ?? '',
		ageNote: event.age_note ?? '',
		photo: event.photo_path
			? {
				path: event.photo_path,
				previewUrl: getEventPhotoUrl(event.photo_path),
			}
			: undefined,
	};
};

// Loads the event the form starts from, with its address and programme. `ownMemberId` is the viewer's member id.
export const loadEventDraft = async (eventId: number, ownMemberId: number): Promise<EventDraftSource | undefined> => {
	const supabase = getSupabase();
	const [events, addressResult, programmeResult] = await Promise.all([
		loadEvents(ownMemberId, eventId),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle(),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at'),
	]);

	if (addressResult.error) {
		throw addressResult.error;
	}

	if (programmeResult.error) {
		throw programmeResult.error;
	}

	const loaded = events[0];

	if (!loaded) {
		return undefined;
	}

	return {
		loaded,
		address: addressResult.data?.address,
		programme: programmeResult.data,
		conDraft: loaded.event.kind === 'con' ? await loadConDraft(eventId) : undefined,
	};
};
