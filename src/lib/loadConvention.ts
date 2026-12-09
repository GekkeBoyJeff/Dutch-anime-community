// What: loads one con with everything its pages show: the roster settings, the days with their blocks and who stands
// in them, the staff with their names, who can come which day, the requests "Ik kan toch niet", the packing list and
// the phase of the roster.
// Why: a con's tabs, Mijn blokken, Meenemen, the scanner and Start all read a con this way, so they always agree. What
// comes back is decided by the database: the staff, the roster and the packing list only for the event team and the
// con's own staff (RLS); for anyone else those lists are empty.
// Use: const convention = useQuery(conventionQuery(eventId, own.id)); or await loadConvention(eventId, own.id).

import { queryOptions } from '@tanstack/react-query';

import { loadEvents } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import type { PersonChipVariant } from '@/materials/dashboard/PersonChip/PersonChip';
import type { RosterDay } from '@/materials/dashboard/Roster/Roster';
import type { Database } from '@/types/database.types';

type Rank = Database['public']['Enums']['member_rank'];
type ConventionSettings = Database['public']['Tables']['conventions']['Row'];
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
	// Noon on that day, for formatting the date without slipping into the day before.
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

// Every time and date in a con is Dutch time, wherever the browser is.
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

const DAY_TITLE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'Europe/Amsterdam',
});

const MOMENT_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	timeZone: 'Europe/Amsterdam',
});

// "Zaterdag" from "zaterdag": the start of a line or a label.
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// "10:00 – 12:00".
export const formatTimeSpan = (startsAt: Date, endsAt: Date): string => `${TIME_FORMAT.format(startsAt)} – ${TIME_FORMAT.format(endsAt)}`;

// "zaterdag 21 november 23:59": until when the staff signs up for the roster.
export const formatMoment = (moment: Date): string => MOMENT_FORMAT.format(moment);

// "Zaterdag 21 november".
export const formatDayTitle = (day: ConventionDay): string => capitalize(DAY_TITLE_FORMAT.format(day.date));

// "Zaterdag" or, with isShort, "za".
export const formatWeekday = (day: ConventionDay, isShort = false): string => {
	const weekday = WEEKDAY_FORMAT.format(day.date);

	return isShort ? weekday.slice(0, 2) : capitalize(weekday);
};

// "4 blokken" or "1 blok".
export const formatBlockCount = (count: number): string => (count === 1 ? '1 blok' : `${count} blokken`);

// How many people a block is short of the minimum: a block that has not started with fewer than the minimum is a gap
// in the roster. 0 for a block with enough people or one that started.
export const countShortBy = (block: ConventionBlock, settings: ConventionSettings): number => {
	if (block.hasStarted) {
		return 0;
	}

	return Math.max(settings.min_per_block - block.staffIds.length, 0);
};

// Every gap in the roster, in time order.
export const findRosterGaps = (convention: LoadedConvention): ConventionBlock[] => {
	const gaps: ConventionBlock[] = [];

	for (const day of convention.days) {
		for (const block of day.blocks) {
			if (countShortBy(block, convention.settings) > 0) {
				gaps.push(block);
			}
		}
	}

	return gaps;
};

// What someone does on one day, in words, never as a bar per hour: their blocks as times ("10:00 – 14:00", two
// stretches as "10:00 – 12:00 en 16:00 – 18:00"), "Hele dag" for every block of the day, "Kan niet" when they said so,
// or "Nog niets". Blocks that follow each other are one stretch.
export const buildStaffDay = (convention: LoadedConvention, staffId: number, day: ConventionDay) => {
	const blocks = day.blocks.filter((block) => block.staffIds.includes(staffId));
	const stretches: { startsAt: Date; endsAt: Date }[] = [];

	for (const block of blocks) {
		const last = stretches.at(-1);

		if (last && last.endsAt.getTime() === block.startsAt.getTime()) {
			last.endsAt = block.endsAt;
		} else {
			stretches.push({
				startsAt: block.startsAt,
				endsAt: block.endsAt,
			});
		}
	}

	let text = 'Nog niets';

	if (blocks.length > 0 && blocks.length === day.blocks.length) {
		text = 'Hele dag';
	} else if (blocks.length > 0) {
		text = stretches.map((stretch) => formatTimeSpan(stretch.startsAt, stretch.endsAt)).join(' en ');
	} else if (convention.canCome.get(`${staffId}:${day.id}`) === false) {
		text = 'Kan niet';
	}

	let minutes = 0;

	for (const block of blocks) {
		minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / 60000;
	}

	return {
		text,
		blocks,
		stretches,
		minutes,
	};
};

// The days as the Roster shows them, for the viewer (a con's Rooster tab and the con day on Start): their own blocks
// gold with "Jij" first, a gap red, the block going on now with a ring and one that is over grey. With `onAdd` a gap
// gets the chip "Inplannen".
export const buildRosterDays = (
	convention: LoadedConvention,
	selectedBlockId: number | undefined,
	newEntries: Set<string>,
	onAdd?: (block: ConventionBlock) => void,
): RosterDay[] => convention.days.map((day) => ({
	title: formatDayTitle(day),
	sub: `${day.opensAt} – ${day.closesAt} · ${formatBlockCount(day.blocks.length)}`,
	label: formatWeekday(day),
	blocks: day.blocks.map((block) => {
		const blockStaff = block.staffIds
			.map((staffId) => convention.staff.find((person) => person.id === staffId))
			.filter((person) => person !== undefined);
		// The signed-in member first.
		const people = blockStaff.toSorted((first, second) => Number(second.isMe) - Number(first.isMe));
		const shortBy = countShortBy(block, convention.settings);
		let period: 'now' | 'past' | undefined;

		if (block.isOver) {
			period = 'past';
		} else if (block.hasStarted) {
			period = 'now';
		}

		return {
			id: String(block.id),
			time: formatTimeSpan(block.startsAt, block.endsAt),
			isMine: people.some((person) => person.isMe),
			shortBy,
			period,
			isSelected: block.id === selectedBlockId,
			people: people.map((person) => {
				let variant: PersonChipVariant = 'default';

				if (person.isMe) {
					variant = 'me';
				} else if (newEntries.has(`${block.id}:${person.id}`)) {
					variant = 'new';
				}

				return {
					name: person.isMe ? 'Jij' : person.name,
					variant,
					avatarUrl: person.avatarUrl,
				};
			}),
			onAdd: onAdd && shortBy > 0 ? () => onAdd(block) : undefined,
		};
	}),
}));

// The date in the Netherlands as the database writes a con day ("2026-11-21"), to find today among a con's days.
export const getDutchDay = (moment: Date): string => moment.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });

// One stretch of blocks the viewer stands in, with its day.
export type OwnShift = {
	day: ConventionDay;
	startsAt: Date;
	endsAt: Date;
};

// The viewer's shift that is going on now or comes first, or undefined when they have none left or are not on the
// staff. Start shows it before the con ("Je volgende shift") and on the con day ("Jouw shift").
export const findNextOwnShift = (convention: LoadedConvention, now: Date): OwnShift | undefined => {
	if (convention.ownStaffId === undefined) {
		return undefined;
	}

	for (const day of convention.days) {
		for (const stretch of buildStaffDay(convention, convention.ownStaffId, day).stretches) {
			if (stretch.endsAt > now) {
				return {
					day,
					startsAt: stretch.startsAt,
					endsAt: stretch.endsAt,
				};
			}
		}
	}

	return undefined;
};

// How many of the viewer's own things to bring are packed ("2 van 3 klaar").
export const countOwnPacking = (convention: LoadedConvention) => {
	const own = convention.packing.filter((item) => item.staff_id === convention.ownStaffId);
	const packed = own.filter((item) => item.is_packed);

	return {
		packed: packed.length,
		total: own.length,
	};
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
		date: new Date(`${day.day}T12:00:00`),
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

// The addresses of a con's own pages. Each is one static page that reads ?id=, because the site is a static export.
export const buildMyBlocksUrl = (eventId: number): string => `/dashboard/evenementen/mijn-blokken/?id=${eventId}`;
export const buildPackingUrl = (eventId: number): string => `/dashboard/evenementen/meenemen/?id=${eventId}`;
export const buildScannerUrl = (eventId: number): string => `/dashboard/evenementen/scannen/?id=${eventId}`;
export const buildRosterUrl = (eventId: number): string => `/dashboard/evenementen/evenement/?id=${eventId}&deel=rooster`;
