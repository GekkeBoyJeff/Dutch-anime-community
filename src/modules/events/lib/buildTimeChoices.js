// What: the times of a day of a con to choose from, every half hour from six in the morning; after midnight the list
// goes on into the night, under a heading that names the day it is by then ("Zondag, na middernacht").
// Why: the opening hours of a day and the parts of its programme are chosen from the same list, and after midnight a
// time still belongs to the day before it (calculateConDay.js).
// Use: <Select items={buildTimeChoices('2027-12-11', { after: '10:00', value: '18:00' })} />

import { MINUTES_PER_DAY } from '@/lib/durations';
import { formatDateTitle } from '@/lib/formatDates';
import { addMinutes, getNextDay, isInNight, isLaterOnDay } from '@/modules/events/lib/calculateConDay';

const toOption = (time) => ({ value: time });

// "Zondag, na middernacht" above the night after a day, or only "Na middernacht" when the day is not known.
const getNightLabel = (day) => {
	if (!day) {
		return 'Na middernacht';
	}

	return `${formatDateTitle(getNextDay(day), 'weekday')}, na middernacht`;
};

// `day` is the day of the con, as the database writes a date; undefined for an event that is no con.
export const buildTimeChoices = (day, {
	// Only the times after this one. Defaults to every time of the day.
	after,
	// Only the times before this one, such as when the doors close. Defaults to every time of the day.
	before,
	// The time chosen now, which is in the list too when it is not on a half hour.
	value,
	// Whether the list goes on into the night. Defaults to true.
	hasNight = true,
	// How many minutes there are between two times. Defaults to 30.
	step = 30,
} = {}) => {
	const stepTimes = Array.from({ length: MINUTES_PER_DAY / step }, (_, index) => addMinutes('00:00', index * step));
	const everyTime = [...new Set(value ? [...stepTimes, value] : stepTimes)];
	const laterTimes = everyTime.filter((time) => !after || isLaterOnDay(time, after));
	const times = laterTimes.filter((time) => !before || isLaterOnDay(before, time)).toSorted();
	const nightTimes = hasNight ? times.filter(isInNight) : [];
	const choices = times.filter((time) => !isInNight(time)).map(toOption);

	if (nightTimes.length > 0) {
		choices.push({
			label: getNightLabel(day),
			items: nightTimes.map(toOption),
		});
	}

	return choices;
};
