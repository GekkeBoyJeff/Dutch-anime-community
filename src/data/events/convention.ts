// One con as its pages show it: its days with their blocks, its staff with who stands where, the requests to step
// out of a block, and the packing list. The staff, the roster and the packing list come back only for the event team
// and the con's own staff (RLS and con_staff()); for anyone else those lists are empty. Every save about a con loads
// everything under 'events' again.

import { queryOptions } from '@tanstack/react-query';

import { loadEvents } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { getSupabase } from '@/data/supabase';
import { parseDutchDateTime } from '@/lib/formatDates';
import type { Database, Tables } from '@/types/database.types';

type Rank = Database['public']['Enums']['member_rank'];

export type ConventionSettings = Tables<'conventions'>;

// A request of someone on the staff to be taken out of the roster ("Ik kan toch niet"), as stored.
export type ConventionWithdrawal = Database['public']['Tables']['roster_withdrawals']['Row'];

type PackingItem = Database['public']['Tables']['packing_list']['Row'];

// The phase of the roster, as roster_phase() in the database says it: open (staff choose), fixed (only a gap can be
// filled) or on the day (what started is fixed for everyone).
export type RosterPhase = 'open' | 'fixed' | 'on_the_day';

// Someone on the staff: a member, or someone without an account as just a name.
export type ConventionStaff = {
	id: number;
	memberId?: number;
	name: string;
	handle?: string;
	avatarUrl?: string;
	rank?: Rank;
	// Whether this is the signed-in member.
	isMe: boolean;
};

// One block of the roster.
export type ConventionBlock = {
	id: number;
	dayId: number;
	startsAt: Date;
	endsAt: Date;
	// Who stands in it, as staff ids, in the order they joined.
	staffIds: number[];
	// Whether it began already: from then on nobody changes it.
	hasStarted: boolean;
	// Whether it is over.
	isOver: boolean;
};

// One day of the con with its opening hours and blocks.
export type ConventionDay = {
	id: number;
	// The date as the database writes it ("2026-11-21").
	day: string;
	// Noon on that day in the Netherlands, for formatting the date.
	date: Date;
	// The opening hours in Dutch time ("10:00").
	opensAt: string;
	closesAt: string;
	blocks: ConventionBlock[];
};

export type LoadedConvention = {
	loaded: LoadedEvent;
	settings: ConventionSettings;
	days: ConventionDay[];
	staff: ConventionStaff[];
	// Whether someone can come on a day: `${staffId}:${dayId}` → true or false. No entry: they said nothing yet.
	canCome: Map<string, boolean>;
	// The requests the viewer may see: their own, or all for the event team. Only the open ones.
	withdrawals: ConventionWithdrawal[];
	packing: PackingItem[];
	phase: RosterPhase;
	// The viewer's own place on the staff, when they are on it.
	ownStaffId?: number;
};

// Loads one con, or undefined when it does not exist, is not a con, or the viewer may not see it. `ownMemberId` is the
// viewer's member id, from useDashboard().own.
export const loadConvention = async (eventId: number, ownMemberId: number): Promise<LoadedConvention | undefined> => {
	const supabase = getSupabase();
	const [events, settingsResult, daysResult, staffResult, staffDaysResult, entriesResult, withdrawalsResult, packingResult, phaseResult] = await Promise.all([
		loadEvents(ownMemberId, eventId),
		supabase.from('conventions').select('*').eq('event_id', eventId).maybeSingle(),
		supabase.from('convention_days').select('*, blocks (*)').eq('event_id', eventId).order('day'),
		supabase.rpc('con_staff', { target_event: eventId }),
		supabase.from('staff_days').select('staff_id, day_id, can_come, staff!inner (event_id)').eq('staff.event_id', eventId),
		supabase.from('roster_entries').select('block_id, staff_id, created_at, staff!inner (event_id)').eq('staff.event_id', eventId).order('created_at'),
		supabase.from('roster_withdrawals').select('*, staff!inner (event_id)').eq('staff.event_id', eventId).eq('status', 'open').order('created_at'),
		supabase.from('packing_list').select('*').eq('event_id', eventId).order('id'),
		supabase.rpc('roster_phase', { target_event: eventId }),
	]);
	const loaded = events[0];

	for (const result of [settingsResult, daysResult, staffResult, staffDaysResult, entriesResult, withdrawalsResult, packingResult, phaseResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	if (!loaded || loaded.event.kind !== 'con' || !settingsResult.data) {
		return undefined;
	}

	const now = new Date();
	const staffByBlock = new Map<number, number[]>();

	for (const entry of entriesResult.data ?? []) {
		staffByBlock.set(entry.block_id, [...(staffByBlock.get(entry.block_id) ?? []), entry.staff_id]);
	}

	const days: ConventionDay[] = (daysResult.data ?? []).map((day) => ({
		id: day.id,
		day: day.day,
		date: parseDutchDateTime(`${day.day}T12:00`),
		opensAt: day.opens_at.slice(0, 5),
		closesAt: day.closes_at.slice(0, 5),
		blocks: day.blocks
			.map((block) => {
				const startsAt = new Date(block.starts_at);
				const endsAt = new Date(block.ends_at);

				return {
					id: block.id,
					dayId: day.id,
					startsAt,
					endsAt,
					staffIds: staffByBlock.get(block.id) ?? [],
					hasStarted: startsAt <= now,
					isOver: endsAt <= now,
				};
			})
			.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime()),
	}));

	const staff: ConventionStaff[] = (staffResult.data ?? []).map((person) => ({
		id: person.staff_id,
		memberId: person.member_id ?? undefined,
		name: person.name ?? 'Verwijderd lid',
		handle: person.handle || undefined,
		avatarUrl: person.avatar_url ?? undefined,
		rank: person.rank ?? undefined,
		isMe: person.member_id === loaded.ownMemberId,
	}));

	return {
		loaded,
		settings: settingsResult.data,
		days,
		staff,
		canCome: new Map((staffDaysResult.data ?? []).map((row) => [`${row.staff_id}:${row.day_id}`, row.can_come])),
		withdrawals: withdrawalsResult.data ?? [],
		packing: packingResult.data ?? [],
		phase: (phaseResult.data ?? 'open') as RosterPhase,
		ownStaffId: staff.find((person) => person.isMe)?.id,
	};
};

// One con under the key ['events', eventId, 'convention'], so every save about events loads it again; null when there
// is no such con, because a query may not answer undefined. Its pages narrow it with `select` (who may see it).
export const conventionQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'convention'],
	queryFn: async () => (await loadConvention(eventId, ownMemberId)) ?? null,
});
