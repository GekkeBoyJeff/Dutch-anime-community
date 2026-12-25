// One edition of a con as its pages show it: its settings (its row in con_editions) and the name of its convention, its
// days with their blocks, its programme, its staff with who stands where, the requests to step out of a block, and the
// packing list.
// The staff, the roster and the packing list come back only for the event team and the con's own staff (RLS and
// con_staff()); for anyone else those lists are empty, and so is the convention's name (RLS on conventions). Every
// save about a con loads everything under 'events' again.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { parseDutchDateTime } from '@/lib/formatDates';
import { loadEventsFromRows, loadSignUps } from '@/modules/events/data/events';
import type { LoadedEvent } from '@/modules/events/data/events';
import { loadProgramme } from '@/modules/events/data/programme';
import type { Enums, Tables } from '@/types/database.types';

export type ConEditionSettings = Tables<'con_editions'>;

// A request of someone on the staff to be taken out of the roster ("Ik kan toch niet"), as stored.
export type ConEditionWithdrawal = Tables<'roster_withdrawals'>;

// The phase of the roster, as roster_phase() in the database says it: open (staff choose), fixed (only a gap can be
// filled) or on the day (what started is fixed for everyone); and before that on a con whose event team fills the
// roster: passing (the staff passes on when they can) and dealing (the team deals out, until it sends the roster).
export type RosterPhase = 'passing' | 'dealing' | 'open' | 'fixed' | 'on_the_day';

// The part of a day someone can come, as times of day ("12:00").
export type ConDayPart = {
	from: string;
	until: string;
};

// Someone on the staff: a member, or someone without an account as just a name.
export type ConEditionStaff = {
	id: number;
	memberId?: number;
	name: string;
	handle?: string;
	avatarUrl?: string;
	rank?: Enums<'member_rank'>;
	// Whether this is the signed-in member.
	isMe: boolean;
};

// One block of the roster.
export type ConEditionBlock = {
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
export type ConEditionDay = {
	id: number;
	// The date as the database writes it ("2026-11-21").
	day: string;
	// Noon on that day in the Netherlands, for formatting the date.
	date: Date;
	// The opening hours in Dutch time ("10:00").
	opensAt: string;
	closesAt: string;
	blocks: ConEditionBlock[];
	// When the event team said what goes home with whom the night after this day. Defaults to none: not yet.
	nightArrangedAt?: Date;
};

// Someone who is there later than their shift starts ("Ik ben later").
export type LateArrival = {
	staffId: number;
	// When the shift starts: the first block of a stretch.
	shiftStartsAt: Date;
	// From when they are there.
	arrivesAt: Date;
	// When they said so.
	saidAt: Date;
};

// An ask to the staff to fill an open place in a block ("Kun je tot 16:00 blijven?").
export type ShiftAsk = {
	id: number;
	blockId: number;
	// The member who asked. Defaults to none: their account is gone.
	askedBy?: number;
	askedAt: Date;
	// How many people were asked.
	askedCount: number;
	// Who on the staff filled the place, and when. Defaults to none: it still waits for a yes.
	filledBy?: number;
	filledAt?: Date;
	// Who was asked, with what they answered (none: not yet) and whether they saw that someone else was first. The event
	// team sees everyone, someone on the staff only themselves (RLS).
	answers: { staffId: number; canHelp?: boolean; isRead: boolean }[];
};

export type LoadedConEdition = {
	loaded: LoadedEvent;
	settings: ConEditionSettings;
	// The name of the convention it is an edition of: "Dutch Comic Con". Defaults to none: no convention, or one this
	// member may not read.
	conventionName?: string;
	days: ConEditionDay[];
	// The parts of its programme, in the order they happen, which its days show beside the roster.
	programme: Tables<'programme_items'>[];
	staff: ConEditionStaff[];
	// Whether someone can come on a day: `${staffId}:${dayId}` → true or false. No entry: they said nothing yet.
	canCome: Map<string, boolean>;
	// The part of a day someone can come, by the same key. No entry: the whole day, or they said nothing yet.
	dayParts: Map<string, ConDayPart>;
	// Who passed on when they can, by staff id, with their line for the event team, empty without one. The event team
	// sees everyone, someone on the staff only themselves (RLS).
	passedNotes: Map<number, string>;
	// Who is later than their shift starts, as they said themselves.
	lateArrivals: LateArrival[];
	// The asks to fill an open place that the viewer may see: every one for the event team, else the ones they were
	// asked in. The newest first.
	shiftAsks: ShiftAsk[];
	// The requests the viewer may see: their own, or all for the event team. Only the open ones, on a roster that is out:
	// while it is open again, or dealt out, everyone's blocks can still change without one.
	withdrawals: ConEditionWithdrawal[];
	// The viewer's own requests that the event team answered, about blocks still to come, the newest first.
	ownAnswers: ConEditionWithdrawal[];
	// The blocks still to come that the event team put the viewer in, on a con whose staff chooses.
	ownPlannedBlockIds: Set<number>;
	packing: Tables<'packing_list'>[];
	// What goes home with whom the night after a day. What is not in it stays at the stand.
	packingNights: Tables<'packing_nights'>[];
	phase: RosterPhase;
	// The viewer's own place on the staff, when they are on it.
	ownStaffId?: number;
};

// Loads one edition, or undefined when it does not exist, is not a con, or the viewer may not see it. `ownMemberId` is
// the viewer's member id, from useDashboard().own.
export const loadConEdition = async (eventId: number, ownMemberId: number): Promise<LoadedConEdition | undefined> => {
	const supabase = getSupabase();
	const [settingsResult, signUps, daysResult, programme, staffResult, staffDaysResult, passedResult, entriesResult, withdrawalsResult, lateResult, asksResult, packingResult, nightsResult, phaseResult] = await Promise.all([
		supabase.from('con_editions').select('*, conventions (name), events (*)').eq('event_id', eventId).maybeSingle().throwOnError(),
		loadSignUps(eventId),
		supabase.from('con_edition_days').select('*, blocks (*)').eq('event_id', eventId).order('day').throwOnError(),
		loadProgramme(eventId),
		supabase.rpc('con_staff', { target_event: eventId }, { get: true }).throwOnError(),
		supabase
			.from('staff_days')
			.select('staff_id, day_id, can_come, available_from, available_until, staff!inner (event_id)')
			.eq('staff.event_id', eventId)
			.throwOnError(),
		supabase.from('staff_availability').select('staff_id, note, staff!inner (event_id)').eq('staff.event_id', eventId).throwOnError(),
		supabase
			.from('roster_entries')
			.select('block_id, staff_id, assigned_by, created_at, staff!inner (event_id)')
			.eq('staff.event_id', eventId)
			.order('created_at')
			.throwOnError(),
		supabase
			.from('roster_withdrawals')
			.select('*, staff!inner (event_id)')
			.eq('staff.event_id', eventId)
			.order('created_at')
			.throwOnError(),
		supabase.from('late_arrivals').select('*, staff!inner (event_id)').eq('staff.event_id', eventId).order('arrives_at').throwOnError(),
		supabase
			.from('shift_asks')
			.select('*, shift_ask_answers (staff_id, can_help, read_at), blocks!inner (con_edition_days!inner (event_id))')
			.eq('blocks.con_edition_days.event_id', eventId)
			.order('asked_at', { ascending: false })
			.throwOnError(),
		supabase.from('packing_list').select('*').eq('event_id', eventId).order('id').throwOnError(),
		supabase.from('packing_nights').select('item_id, day_id, staff_id, packing_list!inner (event_id)').eq('packing_list.event_id', eventId).throwOnError(),
		supabase.rpc('roster_phase', { target_event: eventId }, { get: true }).throwOnError(),
	]);

	if (!settingsResult.data) {
		return undefined;
	}

	// The convention and the event come back beside the settings, so the settings are the row without them.
	const { conventions: convention, events: event, ...settings } = settingsResult.data;

	// Only a draft of a con is without a date: it is still in the steps of "Nieuwe editie", and its pages do not show it.
	if (event.kind !== 'con' || event.starts_at === null) {
		return undefined;
	}

	// starts_at is written out again so the type knows what the check above found: the event has a date.
	const [loaded] = await loadEventsFromRows([{ ...event, starts_at: event.starts_at }], signUps, ownMemberId);

	if (!loaded) {
		return undefined;
	}

	const now = new Date();
	const staffByBlock = new Map<number, number[]>();

	for (const entry of entriesResult.data) {
		staffByBlock.set(entry.block_id, [...(staffByBlock.get(entry.block_id) ?? []), entry.staff_id]);
	}

	const days: ConEditionDay[] = daysResult.data.map((day) => ({
		id: day.id,
		day: day.day,
		date: parseDutchDateTime(`${day.day}T12:00`),
		opensAt: day.opens_at.slice(0, 5),
		closesAt: day.closes_at.slice(0, 5),
		nightArrangedAt: day.night_arranged_at ? new Date(day.night_arranged_at) : undefined,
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

	const staff: ConEditionStaff[] = staffResult.data.map((person) => ({
		id: person.staff_id,
		memberId: person.member_id ?? undefined,
		name: person.name ?? 'Verwijderd lid',
		handle: person.handle || undefined,
		avatarUrl: person.avatar_url ?? undefined,
		rank: person.rank ?? undefined,
		isMe: person.member_id === loaded.ownMemberId,
	}));

	const ownStaffId = staff.find((person) => person.isMe)?.id;
	const dayParts = new Map<string, ConDayPart>();

	for (const row of staffDaysResult.data) {
		if (row.available_from && row.available_until) {
			dayParts.set(`${row.staff_id}:${row.day_id}`, {
				from: row.available_from.slice(0, 5),
				until: row.available_until.slice(0, 5),
			});
		}
	}

	// A block someone ticked themselves was assigned by them.
	const plannedEntries = settings.team_fills_roster ? [] : entriesResult.data.filter((entry) => (
		entry.staff_id === ownStaffId && entry.assigned_by !== null && entry.assigned_by !== loaded.ownMemberId
	));
	const comingBlockIds = new Set(days.flatMap((day) => day.blocks.filter((block) => !block.hasStarted).map((block) => block.id)));
	const lateArrivals: LateArrival[] = lateResult.data.map((row) => ({
		staffId: row.staff_id,
		shiftStartsAt: new Date(row.shift_starts_at),
		arrivesAt: new Date(row.arrives_at),
		saidAt: new Date(row.said_at),
	}));
	// Someone may have left the shift since they said it, or stand there from an earlier block now.
	const isShiftStart = ({ staffId, shiftStartsAt }: LateArrival): boolean => days.some(({ blocks }) => {
		const ownBlocks = blocks.filter((block) => block.staffIds.includes(staffId));

		return ownBlocks.some((block) => block.startsAt.getTime() === shiftStartsAt.getTime())
			&& !ownBlocks.some((block) => block.endsAt.getTime() === shiftStartsAt.getTime());
	});
	const shiftAsks: ShiftAsk[] = asksResult.data.map((row) => ({
		id: row.id,
		blockId: row.block_id,
		askedBy: row.asked_by ?? undefined,
		askedAt: new Date(row.asked_at),
		askedCount: row.asked_count,
		filledBy: row.filled_by ?? undefined,
		filledAt: row.filled_at ? new Date(row.filled_at) : undefined,
		answers: row.shift_ask_answers.map((answer) => ({
			staffId: answer.staff_id,
			canHelp: answer.can_help ?? undefined,
			isRead: answer.read_at !== null,
		})),
	}));
	const phase = (phaseResult.data ?? 'open') as RosterPhase;
	const requests = phase === 'fixed' || phase === 'on_the_day' ? withdrawalsResult.data : [];
	// A request or an answer from before the roster was opened again may be about blocks the person has left since.
	const isStanding = (request: ConEditionWithdrawal): boolean => days.some((day) => day.blocks.some((block) => (
		block.staffIds.includes(request.staff_id) && block.startsAt >= new Date(request.starts_at) && block.endsAt <= new Date(request.ends_at)
	)));
	const answered = requests.filter((request) => (
		request.staff_id === ownStaffId
		&& new Date(request.starts_at) > now
		&& ((request.status === 'kept' && isStanding(request)) || (request.status === 'removed' && !isStanding(request)))
	));

	return {
		loaded,
		settings,
		conventionName: convention?.name,
		days,
		programme,
		staff,
		canCome: new Map(staffDaysResult.data.map((row) => [`${row.staff_id}:${row.day_id}`, row.can_come])),
		dayParts,
		passedNotes: new Map(passedResult.data.map((row) => [row.staff_id, row.note ?? ''])),
		lateArrivals: lateArrivals.filter(isShiftStart),
		shiftAsks,
		withdrawals: requests.filter((request) => request.status === 'open' && isStanding(request)),
		ownAnswers: answered.toReversed(),
		ownPlannedBlockIds: new Set(plannedEntries.map((entry) => entry.block_id).filter((blockId) => comingBlockIds.has(blockId))),
		packing: packingResult.data,
		packingNights: nightsResult.data.map(({ item_id, day_id, staff_id }) => ({
			item_id,
			day_id,
			staff_id,
		})),
		phase,
		ownStaffId,
	};
};

// One edition under the key ['events', eventId, 'edition'], so every save about events loads it again; null when
// there is no such con, because a query may not answer undefined. Its pages narrow it with `select` (who may see it).
export const conEditionQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'edition'],
	queryFn: async () => (await loadConEdition(eventId, ownMemberId)) ?? null,
});
