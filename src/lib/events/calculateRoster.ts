// What: the sums over a con's roster: how short a block is, which blocks are short, one staff member's day, the roster
// per day as Roster draws it, and a member's next shift.
// Why: the con's page, "Mijn blokken" and Start all count the roster the same way.
// Use: const gaps = findRosterGaps(edition);

import type { ConEditionBlock, ConEditionDay, ConEditionSettings, LoadedConEdition } from '@/data/events/conEdition';
import { formatBlockCount } from '@/lib/events/formatBlockCount';
import { formatDayTitle, formatTimeOfDay, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import type { PersonChipVariant } from '@/materials/dashboard/PersonChip/PersonChip';
import type { RosterDay } from '@/materials/dashboard/Roster/Roster';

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
// stretches as "10:00 – 12:00 en 16:00 – 18:00"), "Hele dag" for every block of the day, "Kan niet" when they said so,
// or "Nog niets". Blocks that follow each other are one stretch.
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
	} else if (edition.canCome.get(`${staffId}:${day.id}`) === false) {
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
	edition: LoadedConEdition,
	selectedBlockId: number | undefined,
	newEntries: Set<string>,
	onAdd?: (block: ConEditionBlock) => void,
): RosterDay[] => edition.days.map((day) => ({
	title: formatDayTitle(day),
	sub: `${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)} · ${formatBlockCount(day.blocks.length)}`,
	label: formatWeekday(day),
	blocks: day.blocks.map((block) => {
		const blockStaff = block.staffIds
			.map((staffId) => edition.staff.find((person) => person.id === staffId))
			.filter((person) => person !== undefined);
		// The signed-in member first.
		const people = blockStaff.toSorted((first, second) => Number(second.isMe) - Number(first.isMe));
		const shortBy = countShortBy(block, edition.settings);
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
