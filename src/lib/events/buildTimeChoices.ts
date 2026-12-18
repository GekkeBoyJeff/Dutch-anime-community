// What: the times of a day of a con to choose from, every half hour from six in the morning; after midnight the list
// goes on into the night, under a heading that names the day it is by then ("Zondag, na middernacht").
// Why: the opening hours of a day and the parts of its programme are chosen from the same list, and after midnight a
// time still belongs to the day before it (calculateConDay.ts).
// Use: <Select items={buildTimeChoices('2027-12-11', { after: '10:00', value: '18:00' })} />

import { addMinutes, getNextDay, isInNight, isLaterOnDay } from '@/lib/events/calculateConDay';
import { formatDate } from '@/lib/formatDates';
import type { SelectOption, SelectOptionGroup } from '@/materials/forms/Select/Select';

const MINUTES_PER_DAY = 24 * 60;

type TimeChoicesOptions = {
	// Only the times after this one. Defaults to every time of the day.
	after?: string;
	// Only the times before this one, such as when the doors close. Defaults to every time of the day.
	before?: string;
	// The time chosen now, which is in the list too when it is not on a half hour. Defaults to none.
	value?: string;
	// Whether the list goes on into the night. Defaults to true.
	hasNight?: boolean;
	// How many minutes there are between two times. Defaults to 30.
	step?: number;
};

const toOption = (time: string): SelectOption => ({ value: time });

// "Zondag, na middernacht" above the night after a day, or only "Na middernacht" when the day is not known.
const getNightLabel = (day: string | undefined): string => {
	if (!day) {
		return 'Na middernacht';
	}

	const weekday = formatDate(`${getNextDay(day)}T12:00:00Z`, 'weekday');

	return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, na middernacht`;
};

// `day` is the day of the con, as the database writes a date; undefined for an event that is no con.
export const buildTimeChoices = (day: string | undefined, {
	after,
	before,
	value,
	hasNight = true,
	step = 30,
}: TimeChoicesOptions = {}): (SelectOption | SelectOptionGroup)[] => {
	const stepTimes = Array.from({ length: MINUTES_PER_DAY / step }, (_, index) => addMinutes('00:00', index * step));
	const everyTime = [...new Set(value ? [...stepTimes, value] : stepTimes)];
	const laterTimes = everyTime.filter((time) => !after || isLaterOnDay(time, after));
	const times = laterTimes.filter((time) => !before || isLaterOnDay(before, time)).toSorted();
	const nightTimes = hasNight ? times.filter(isInNight) : [];
	const choices: (SelectOption | SelectOptionGroup)[] = times.filter((time) => !isInNight(time)).map(toOption);

	if (nightTimes.length > 0) {
		choices.push({
			label: getNightLabel(day),
			items: nightTimes.map(toOption),
		});
	}

	return choices;
};
