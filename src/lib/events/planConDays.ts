// What: the days of a con after its first and last day are picked again, and the programme of a con moved along with its
// days.
// Why: picking days on a calendar takes two clicks, and the days that stay must keep their hours and their programme,
// while a con that moves to other dates takes both along. A part of the programme knows its day by its place among the
// days, so that place has to follow.
// Use: const days = pickConDays(first, last, before, latestDays); const programme = moveProgramme(parts, before, days);

import { getNextDay } from '@/lib/events/calculateConDay';
import type { ConDayDraft } from '@/materials/dashboard/events/ConPlanning/ConPlanning';
import type { ProgrammePartDraft } from '@/materials/dashboard/events/EditionProgrammeStep/EditionProgrammeStep';

// The opening hours a day gets when there is no other day to take them from.
const DEFAULT_HOURS = {
	opensAt: '10:00',
	closesAt: '18:00',
};

// Whether two lists of days have a date in common; without one the con moved to other dates.
const hasSameDate = (days: ConDayDraft[], others: ConDayDraft[]): boolean => days.some((day) => others.some((other) => other.day === day.day));

// Every day from the first to the last. A day that was there before keeps its hours, and its row in the database; a con
// that moved to other dates takes its hours along day by day; another day gets the hours of the same day last time, or
// of the last day then.
export const pickConDays = (first: string, last: string, before: ConDayDraft[], latestDays: ConDayDraft[]): ConDayDraft[] => {
	const days: ConDayDraft[] = [];

	for (let day = first; day <= last; day = getNextDay(day)) {
		days.push({
			...DEFAULT_HOURS,
			day,
		});
	}

	const isMoved = !hasSameDate(days, before);

	return days.map((day, index) => {
		const same = before.find((item) => item.day === day.day);
		const hours = same ?? (isMoved ? before[index] : undefined) ?? latestDays[index] ?? latestDays.at(-1) ?? day;

		return {
			id: same?.id,
			day: day.day,
			opensAt: hours.opensAt,
			closesAt: hours.closesAt,
		};
	});
};

// The programme after the days changed: a part stays on its date; on a con that moved to other dates it stays on the
// same day of the con; and a part on a day that is gone goes with it.
export const moveProgramme = (parts: ProgrammePartDraft[], before: ConDayDraft[], days: ConDayDraft[]): ProgrammePartDraft[] => {
	if (!hasSameDate(days, before)) {
		return parts;
	}

	return parts.flatMap((part) => {
		const dayIndex = days.findIndex((day) => day.day === before[part.dayIndex]?.day);

		return dayIndex === -1
			? []
			: [{
				...part,
				dayIndex,
			}];
	});
};
