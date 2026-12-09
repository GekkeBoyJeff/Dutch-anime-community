// What: loads what the plan form starts from, as a query: for a change or a copy the saved event, with its private
// address, its programme and, for a con, its roster settings, days and staff, and the form filled in from it; for a new event an empty form. Null
// when the event to change or copy does not exist.
// Why: "Nieuw evenement" starts empty, "Aanpassen" (?id=) changes an event and "Dupliceren" (?kopie=) copies one; both
// start from the event as it is saved, and the save compares the form with it.
// Use: const plan = useQuery(eventDraftQuery(sourceId, own.id));

import { queryOptions } from '@tanstack/react-query';

import { getEventPhotoUrl, loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { ConDraft } from '../_parts/ConPlanning';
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

// What the form starts from: the form filled in, and the saved event it came from.
type EventDraftStart = {
	draft: EventDraft;
	// The event the form changes ("Aanpassen") or copies ("Dupliceren"). Defaults to none: a new event.
	source?: EventDraftSource;
};

// The form of a new event.
export const EMPTY_DRAFT: EventDraft = {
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
	bringAlong: '',
	ageNote: '',
};

// A date as the browser's date field writes it, in the browser's own time zone. Swedish writes dates as 2026-12-06,
// exactly the format the field needs.
const toDateField = (date: Date): string => date.toLocaleDateString('sv-SE');

const toTimeField = (date: Date): string => date.toLocaleTimeString('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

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

// A moment as a datetime-local field writes it, in the browser's own time zone ("2026-11-18T23:59").
const toMomentField = (value: string | null): string => {
	if (!value) {
		return '';
	}

	const date = new Date(value);

	return `${date.toLocaleDateString('sv-SE')}T${date.toLocaleTimeString('nl-NL', {
		hour: '2-digit',
		minute: '2-digit',
	})}`;
};

// Loads a con's settings, days and staff into the form. The save compares the form with them, to know which days and
// staff were added or taken away.
const loadConDraft = async (eventId: number): Promise<ConDraft> => {
	const supabase = getSupabase();
	const [settingsResult, daysResult, staffResult] = await Promise.all([
		supabase.from('conventions').select('*').eq('event_id', eventId).single(),
		supabase.from('convention_days').select('*').eq('event_id', eventId).order('day'),
		supabase.rpc('con_staff', { target_event: eventId }),
	]);

	if (settingsResult.error) {
		throw settingsResult.error;
	}

	if (daysResult.error) {
		throw daysResult.error;
	}

	if (staffResult.error) {
		throw staffResult.error;
	}

	const settings = settingsResult.data;

	return {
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
const loadEventDraft = async (eventId: number | undefined, ownMemberId: number): Promise<EventDraftStart | null> => {
	if (!eventId) {
		return { draft: EMPTY_DRAFT };
	}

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

// The start of the form under ['events', 'draft', id], or 'new' for a new event, so every save about events loads it
// again.
export const eventDraftQuery = (eventId: number | undefined, ownMemberId: number) => queryOptions({
	queryKey: ['events', 'draft', eventId ?? 'new'],
	queryFn: () => loadEventDraft(eventId, ownMemberId),
});
