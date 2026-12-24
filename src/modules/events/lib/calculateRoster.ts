// What: the sums over a con's roster: how short a block is, which blocks are short, one staff member's day, when someone
// can come, who still has to choose or pass on when they can, a member's next shift, and whether their day is done.
// Why: the con's page, "Mijn blokken" and Start all count the roster the same way.
// Use: const gaps = findRosterGaps(edition);

import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { formatTimeOfDay, formatTimeSpan } from '@/lib/formatDates';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { ConEditionBlock, ConEditionDay, ConEditionSettings, ConEditionStaff, ConEditionWithdrawal, LateArrival, LoadedConEdition, ShiftAsk } from '@/modules/events/data/conEdition';
import { getConDayMoment } from '@/modules/events/lib/calculateConDay';

// What tells whether a roster is hidden: the event team fills it, and when it was sent.
type RosterSending = {
	team_fills_roster: boolean;
	roster_sent_at: string | null;
};

// Whether the event team is still dealing out the roster, as private.is_roster_hidden() in the database says it: then
// nobody but the team sees who stands where.
export const isRosterHidden = (settings: RosterSending): boolean => settings.team_fills_roster && settings.roster_sent_at === null;

// The face of someone on the staff: a member's photo, or Amelia; someone without an account the letters of their name.
export const getStaffFace = (person: ConEditionStaff): AvatarProps => ({
	src: person.avatarUrl,
	name: person.memberId === undefined ? person.name : undefined,
});

// The viewer's first request to get out of the roster that the event team has not answered yet.
export const findOwnRequest = (edition: LoadedConEdition): ConEditionWithdrawal | undefined => edition.withdrawals.find((request) => request.staff_id === edition.ownStaffId);

// How many people a block is short of the minimum: a block that has not started with fewer than the minimum is a gap
// in the roster. 0 for a block with enough people or one that started.
export const countShortBy = (block: ConEditionBlock, settings: ConEditionSettings): number => {
	if (block.hasStarted) {
		return 0;
	}

	return Math.max(settings.min_per_block - block.staffIds.length, 0);
};

// Every gap in the roster, in time order.
export const findRosterGaps = (edition: LoadedConEdition): ConEditionBlock[] => {
	const gaps: ConEditionBlock[] = [];

	for (const day of edition.days) {
		for (const block of day.blocks) {
			if (countShortBy(block, edition.settings) > 0) {
				gaps.push(block);
			}
		}
	}

	return gaps;
};

// When someone can come on a day, in words: "Kan niet", "Kan 12:00 – 17:00", or "Kan de hele dag" once they passed it on.
// Undefined while they said nothing.
const formatDayAnswer = (edition: LoadedConEdition, staffId: number, day: ConEditionDay): string | undefined => {
	const key = `${staffId}:${day.id}`;
	const part = edition.dayParts.get(key);

	if (edition.canCome.get(key) === false) {
		return 'Kan niet';
	}

	if (part) {
		return `Kan ${formatTimeOfDay(part.from)} – ${formatTimeOfDay(part.until)}`;
	}

	return edition.settings.team_fills_roster && edition.canCome.get(key) ? 'Kan de hele dag' : undefined;
};

// Whether someone can stand in a block, from what they said: not on a day they cannot come, nor outside the part of the
// day they can. Who said nothing can. The database refuses only a no to the day; the part of a day is the event team's
// to weigh, so this greys a choice on screen.
export const canStandInBlock = (edition: LoadedConEdition, staffId: number, day: ConEditionDay, block: ConEditionBlock): boolean => {
	const key = `${staffId}:${day.id}`;
	const part = edition.dayParts.get(key);

	if (edition.canCome.get(key) === false) {
		return false;
	}

	return !part || (getConDayMoment(day.day, part.from) <= block.startsAt && getConDayMoment(day.day, part.until) >= block.endsAt);
};

// Who still has to do something, and whom remind_staff() in the database then reminds: while the staff chooses, whoever has no
// block and did not say no to every day; while it passes on when it can, whoever did not. Someone without an account
// cannot do it themselves, so they count until the event team put them in a block.
export const findWaitingStaff = (edition: LoadedConEdition): ConEditionStaff[] => edition.staff.filter((person) => {
	const hasBlock = edition.days.some((day) => day.blocks.some((block) => block.staffIds.includes(person.id)));

	if (person.memberId === undefined) {
		return !hasBlock;
	}

	if (edition.phase === 'passing') {
		return !edition.passedNotes.has(person.id);
	}

	return !hasBlock && edition.days.some((day) => edition.canCome.get(`${person.id}:${day.id}`) !== false);
});

// What someone does on one day: the words, their blocks, the stretches those make, and their minutes.
export type StaffDay = {
	// The day in words: "10:00 – 14:00", "Hele dag", "Kan niet" or "Nog niets".
	text: string;
	// Their blocks that day.
	blocks: ConEditionBlock[];
	// Their blocks joined where one follows the other.
	stretches: { startsAt: Date; endsAt: Date }[];
	// Their minutes on the stand that day.
	minutes: number;
};

// What someone does on one day, in words, never as a bar per hour: their blocks as times ("10:00 – 14:00", two
// stretches as "10:00 – 12:00 en 16:00 – 18:00"), "Hele dag" for every block of the day, else when they can
// (formatDayAnswer), or "Nog niets". Blocks that follow each other are one stretch.
export const buildStaffDay = (edition: LoadedConEdition, staffId: number, day: ConEditionDay): StaffDay => {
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
	} else {
		text = formatDayAnswer(edition, staffId, day) ?? text;
	}

	let minutes = 0;

	for (const block of blocks) {
		minutes += (block.endsAt.getTime() - block.startsAt.getTime()) / MILLISECONDS_PER_MINUTE;
	}

	return {
		text,
		blocks,
		stretches,
		minutes,
	};
};

// That someone is later than one of their shifts starts, when they said so. `shiftStartsAt` is the start of the stretch.
export const findLateArrival = (edition: LoadedConEdition, staffId: number, shiftStartsAt: Date): LateArrival | undefined => (
	edition.lateArrivals.find((late) => late.staffId === staffId && late.shiftStartsAt.getTime() === shiftStartsAt.getTime())
);

// The ask to the staff about a block that still waits for a yes. None once it is filled or the block has started.
export const findOpenAsk = (edition: LoadedConEdition, block: ConEditionBlock): ShiftAsk | undefined => (
	block.hasStarted ? undefined : edition.shiftAsks.find((ask) => ask.blockId === block.id && ask.filledAt === undefined)
);

// What a block does to someone's day: it makes their shift longer, starts it earlier, or stands on its own. The
// database words its notifications by the same three (private.describe_shift_change).
export type ShiftChange = 'longer' | 'earlier' | 'apart';

export const getShiftChange = (staffId: number, day: ConEditionDay, block: ConEditionBlock): ShiftChange => {
	const own = day.blocks.filter((item) => item.staffIds.includes(staffId));

	if (own.some((item) => item.endsAt.getTime() === block.startsAt.getTime())) {
		return 'longer';
	}

	return own.some((item) => item.startsAt.getTime() === block.endsAt.getTime()) ? 'earlier' : 'apart';
};

// Who is not there yet when a block starts, with from when they are: "Name rond 12:30" in the roster per block. Someone
// later than an hour into a long shift can miss the start of more than one block.
export const findLateInBlock = (edition: LoadedConEdition, block: ConEditionBlock): { person: ConEditionStaff; arrivesAt: Date }[] => {
	const day = edition.days.find((item) => item.id === block.dayId);
	const lateStaff: { person: ConEditionStaff; arrivesAt: Date }[] = [];

	for (const person of edition.staff) {
		if (!day || !block.staffIds.includes(person.id)) {
			continue;
		}

		const shift = buildStaffDay(edition, person.id, day).stretches.find((stretch) => stretch.startsAt <= block.startsAt && stretch.endsAt >= block.endsAt);
		const late = shift && findLateArrival(edition, person.id, shift.startsAt);

		if (late && late.arrivesAt > block.startsAt) {
			lateStaff.push({
				person,
				arrivesAt: late.arrivesAt,
			});
		}
	}

	return lateStaff;
};

// One stretch of blocks the viewer stands in, with its day.
export type OwnShift = {
	day: ConEditionDay;
	startsAt: Date;
	endsAt: Date;
};

// The viewer's shift that is going on now or comes first, or undefined when they have none left or are not on the
// staff. Start shows it before the con ("Je volgende shift") and on the con day ("Jouw shift").
export const findNextOwnShift = (edition: LoadedConEdition, now: Date): OwnShift | undefined => {
	if (edition.ownStaffId === undefined) {
		return undefined;
	}

	for (const day of edition.days) {
		for (const stretch of buildStaffDay(edition, edition.ownStaffId, day).stretches) {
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

// Whether the viewer stood at the stand today and every one of their shifts today is over. On a con day ConDay picks
// its version by it (what goes home instead of the roster), and the page its title ("Goed gedaan"), so both decide it
// the same way.
export const isOwnDayDone = (edition: LoadedConEdition, today: ConEditionDay, now: Date): boolean => {
	if (edition.ownStaffId === undefined) {
		return false;
	}

	const lastStretch = buildStaffDay(edition, edition.ownStaffId, today).stretches.at(-1);

	return lastStretch !== undefined && lastStretch.endsAt <= now;
};
