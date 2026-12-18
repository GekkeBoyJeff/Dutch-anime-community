// What: the times of a day of a con to choose from, every half hour from six in the morning; after 23:30 the list goes
// on into the night, under a heading that names the day it is by then ("Zondag, na middernacht").
// Why: the opening hours of a day and the parts of its programme are chosen from the same list, and after midnight a
// time still belongs to the day before it (calculateConDay.ts).
// Use: <Select items={buildTimeChoices('2027-12-11', { after: '10:00', value: '18:00' })} />

import { getNextDay, isInNight, isLaterOnDay } from '@/lib/events/calculateConDay';
import { formatDate } from '@/lib/formatDates';
import type { SelectOption, SelectOptionGroup } from '@/materials/forms/Select/Select';

const HALF_HOURS = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`);

type TimeChoicesOptions = {
	// Only the times after this one. Defaults to every time of the day.
	after?: string;
	// Only the times before this one, such as when the doors close. Defaults to every time of the day.
	before?: string;
	// The time chosen now, which is in the list too when it is not on a half hour. Defaults to none.
	value?: string;
	// Whether the list goes on into the night. Defaults to true.
	hasNight?: boolean;
};

const toOption = (time: string): SelectOption => ({ value: time });

// `day` is the day of the con, as the database writes a date.
export const buildTimeChoices = (day: string, {
	after,
	before,
	value,
	hasNight = true,
}: TimeChoicesOptions = {}): (SelectOption | SelectOptionGroup)[] => {
	const everyTime = [...new Set(value ? [...HALF_HOURS, value] : HALF_HOURS)];
	const laterTimes = everyTime.filter((time) => !after || isLaterOnDay(time, after));
	const times = laterTimes.filter((time) => !before || isLaterOnDay(before, time)).toSorted();
	const nightTimes = hasNight ? times.filter(isInNight) : [];
	const choices: (SelectOption | SelectOptionGroup)[] = times.filter((time) => !isInNight(time)).map(toOption);

	if (nightTimes.length > 0) {
		const weekday = formatDate(`${getNextDay(day)}T12:00:00Z`, 'weekday');

		choices.push({
			label: `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, na middernacht`,
			items: nightTimes.map(toOption),
		});
	}

	return choices;
};
