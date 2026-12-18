// What: how a date or a time reads, on the site and in the dashboard: in Dutch, in Dutch time, in one of the shapes
// below, the hour without a leading zero ("9:07", also for a time of day from a time column), and "Nu" / "10 min" /
// "Vandaag 9:07" / "Gisteren" / "5 mrt" for when something happened.
// Why: every event is in the Netherlands, so a time must mean the same on a phone abroad and in a build on a server
// elsewhere; written once, the same moment reads the same on every page.
// Use: formatDate(event.starts_at, 'weekdayDay') → "donderdag 5 maart"; formatWhen(media.created_at, 'dayTime') →
// "Gisteren 18:02"; formatTimeOfDay(item.starts_at) → "9:40".

import type { ConEditionDay } from '@/data/events/conEdition';

const TIME_ZONE = 'Europe/Amsterdam';

const MILLISECONDS_PER_MINUTE = 60 * 1000;

const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;

const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;

// Before this time it is still the night of the day before: a con day that closes at 1:00 closes on its own day, and a
// part of its programme at 0:30 belongs to it. The database has the same rule (the check con_edition_days_check).
export const NIGHT_ENDS_AT = '06:00';

// Every shape a date takes, with how 5 March 2026 at 9:07 reads in it.
const DATE_SHAPES = {
	// "9:07"
	time: {
		hour: 'numeric',
		minute: '2-digit',
	},
	// "5"
	dayNumber: { day: 'numeric' },
	// "mrt"
	shortMonth: { month: 'short' },
	// "maart"
	month: { month: 'long' },
	// "2026"
	year: { year: 'numeric' },
	// "do"
	shortWeekday: { weekday: 'short' },
	// "donderdag"
	weekday: { weekday: 'long' },
	// "5 mrt"
	shortDay: {
		day: 'numeric',
		month: 'short',
	},
	// "5 maart"
	day: {
		day: 'numeric',
		month: 'long',
	},
	// "5 mrt 2026"
	shortDayWithYear: {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	},
	// "5 maart 2026"
	dayWithYear: {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	},
	// "5-3-2026"
	numericDay: {
		day: 'numeric',
		month: 'numeric',
		year: 'numeric',
	},
	// "mrt 2026"
	shortMonthWithYear: {
		month: 'short',
		year: 'numeric',
	},
	// "maart 2026"
	monthWithYear: {
		month: 'long',
		year: 'numeric',
	},
	// "do 5 mrt"
	shortWeekdayShortDay: {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
	},
	// "donderdag 5 mrt"
	weekdayShortDay: {
		weekday: 'long',
		day: 'numeric',
		month: 'short',
	},
	// "donderdag 5 maart"
	weekdayDay: {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	},
	// "donderdag 5 maart 2026"
	weekdayDayWithYear: {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	},
	// "do 9:07"
	shortWeekdayTime: {
		weekday: 'short',
		hour: 'numeric',
		minute: '2-digit',
	},
	// "5 mrt, 9:07"
	shortDayTime: {
		day: 'numeric',
		month: 'short',
		hour: 'numeric',
		minute: '2-digit',
	},
	// "donderdag 5 maart om 9:07"
	weekdayDayTime: {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		hour: 'numeric',
		minute: '2-digit',
	},
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateShape = keyof typeof DATE_SHAPES;

// Built once per shape: building an Intl format is slow, and a list formats a date per row.
const FORMATS = Object.fromEntries(Object.entries(DATE_SHAPES).map(([shape, options]) => [
	shape,
	new Intl.DateTimeFormat('nl-NL', {
		...options,
		timeZone: TIME_ZONE,
	}),
])) as Record<DateShape, Intl.DateTimeFormat>;

// A date or time in one of the shapes above. Some browsers write a short month or weekday with a dot ("mrt."); the site
// writes it without. Intl still writes the hour with two digits in some shapes ("do 09:07"), so its leading zero goes
// here, in every shape.
export const formatDate = (value: Date | string, shape: DateShape): string => (
	FORMATS[shape].formatToParts(new Date(value))
		.map((part) => (part.type === 'hour' ? String(Number(part.value)) : part.value))
		.join('')
		.replaceAll('.', '')
);

// The day in the Netherlands as the database writes a date ("2026-03-05"), to compare days: the Swedish locale writes
// dates that way.
export const getDutchDay = (value: Date | string): string => new Date(value).toLocaleDateString('sv-SE', { timeZone: TIME_ZONE });

// The time on a Dutch clock as a time field writes it ("09:07"), with the hour in two digits: the value of a time field,
// and the time in a moment the code reads back. The Swedish locale writes the 24-hour clock that way.
export const getDutchTime = (value: Date | string): string => new Date(value).toLocaleTimeString('sv-SE', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: TIME_ZONE,
});

// The day and the time on a Dutch clock as a datetime-local field writes them ("2026-03-05T09:07"): the value of such a
// field, and a moment the code reads back. parseDutchDateTime turns it into the moment again.
export const getDutchMoment = (value: Date | string): string => `${getDutchDay(value)}T${getDutchTime(value)}`;

// The moment a date and time on a Dutch clock stand for ("2026-03-05T09:07", or "2026-03-05" for its midnight),
// wherever the browser is: what a date or time field in a form means, because every event is on Dutch time.
export const parseDutchDateTime = (field: string): Date => {
	const clock = Date.parse(`${field.slice(0, 10)}T${field.slice(11, 16) || '00:00'}:00Z`);
	// How far the Dutch clock is ahead of UTC at a moment: one hour in winter, two in summer.
	const getDutchOffset = (moment: number): number => {
		const dutchClock = Date.parse(`${getDutchMoment(new Date(moment))}:00Z`);

		return dutchClock - moment;
	};
	// The offset is read twice: the first guess can fall on the other side of a change to or from summer time.
	const guess = clock - getDutchOffset(clock);

	return new Date(clock - getDutchOffset(guess));
};

// How many days in the Netherlands lie from one moment to another: 0 on the same day, 1 the next, -1 the day before.
export const countDaysBetween = (from: Date | string, to: Date | string): number => {
	// Both days read as midnight UTC, so their difference is a whole number of days, also across a change to summer time.
	return Math.round((Date.parse(getDutchDay(to)) - Date.parse(getDutchDay(from))) / MILLISECONDS_PER_DAY);
};

// How many days in the Netherlands a moment was before now: 0 today, 1 yesterday.
export const countDaysAgo = (value: Date | string, now = new Date()): number => countDaysBetween(value, now);

// How far a day in the Netherlands is from today: "vandaag", "morgen" or "over 7 dagen". A day that has already begun
// reads "vandaag": a con that started yesterday and is not over is on today.
export const formatDaysUntil = (value: Date | string, now: Date): string => {
	const days = countDaysBetween(now, value);

	if (days <= 0) {
		return 'vandaag';
	}

	if (days === 1) {
		return 'morgen';
	}

	return `over ${days} dagen`;
};

// A day, short and with its year only when that is not this year's: "5 mrt", or "5 mrt 2025" in another year.
export const formatShortDay = (value: Date | string): string => {
	if (formatDate(value, 'year') === formatDate(new Date(), 'year')) {
		return formatDate(value, 'shortDay');
	}

	return formatDate(value, 'shortDayWithYear');
};

// How formatWhen writes it: with the time, "Vandaag 9:07", "Gisteren 18:02" and "1 dec, 14:20" ('dayTime'); the day
// alone, "Vandaag", "Gisteren" and "1 dec" ('day'); the day with the time only today, "Vandaag 9:07", "Gisteren" and
// "1 dec" ('todayTime', for a list of what was changed last); the time alone today, "9:07", "Gisteren" and "1 dec"
// ('time', for a list of messages); or how long ago today, "10 min" and "3 uur", "Gisteren" and "1 dec" ('ago', for the
// bell).
type WhenLook = 'dayTime' | 'day' | 'todayTime' | 'time' | 'ago';

// When something happened, as the lists, a conversation and the bell write it: in every look but 'day', "Nu" for less
// than a minute ago, also for a moment still ahead on the browser's clock, as the database's clock and the browser's
// can differ; then today and yesterday in the look asked for; before that "5 mrt" or, in another year, "5 mrt 2025"
// (formatShortDay), with the time in 'dayTime'.
export const formatWhen = (value: Date | string, look: WhenLook): string => {
	const millisecondsAgo = Date.now() - new Date(value).getTime();

	if (millisecondsAgo < MILLISECONDS_PER_MINUTE && look !== 'day') {
		return 'Nu';
	}

	const days = countDaysAgo(value);

	if (days === 0 && look === 'ago') {
		const minutesAgo = Math.floor(millisecondsAgo / MILLISECONDS_PER_MINUTE);

		return minutesAgo < 60 ? `${minutesAgo} min` : `${Math.floor(minutesAgo / 60)} uur`;
	}

	const time = formatDate(value, 'time');

	if (days === 0 && look === 'time') {
		return time;
	}

	if (days === 0) {
		return look === 'dayTime' || look === 'todayTime' ? `Vandaag ${time}` : 'Vandaag';
	}

	if (days === 1) {
		return look === 'dayTime' ? `Gisteren ${time}` : 'Gisteren';
	}

	return look === 'dayTime' ? `${formatShortDay(value)}, ${time}` : formatShortDay(value);
};

// "Zaterdag" from "zaterdag": the start of a line or a label.
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// A moment on the last day of something: an end in the night belongs to the day before it, so a con that closes on
// Sunday at 1:00 has Saturday as its last day, but something that starts in that night ends on the day it starts.
// Written out as a day, never as a time.
export const getLastDay = (startsAt: Date | string, endsAt: Date | string): Date => {
	const nightHours = Number(NIGHT_ENDS_AT.slice(0, 2));
	const endOfDay = new Date(endsAt).getTime() - nightHours * MILLISECONDS_PER_HOUR;

	return new Date(Math.max(new Date(startsAt).getTime(), endOfDay));
};

// "za en zo" for two days, "vr t/m zo" for more, as the lists write the days of a con.
export const formatDaySpan = (startsAt: Date, endsAt: Date): string => {
	const lastDay = getLastDay(startsAt, endsAt);
	const joiner = countDaysBetween(startsAt, lastDay) > 1 ? 't/m' : 'en';

	return `${formatDate(startsAt, 'shortWeekday')} ${joiner} ${formatDate(lastDay, 'shortWeekday')}`;
};

// How formatDaysWithMonth writes the days: with the whole month ('long'), the whole month and the year ('longWithYear',
// for a survey's period in its pdf), or a short month and the year ('shortWithYear', for a table of editions over the
// years).
type DaysLook = 'long' | 'longWithYear' | 'shortWithYear';

// The shapes of the first and the last day per look, when they fall in another month (the first day) and on the last
// day.
const DAYS_SHAPES: Record<DaysLook, { first: DateShape; firstInOtherYear: DateShape; last: DateShape }> = {
	long: {
		first: 'day',
		firstInOtherYear: 'day',
		last: 'day',
	},
	longWithYear: {
		first: 'day',
		firstInOtherYear: 'dayWithYear',
		last: 'dayWithYear',
	},
	shortWithYear: {
		first: 'shortDay',
		firstInOtherYear: 'shortDayWithYear',
		last: 'shortDayWithYear',
	},
};

// The dates from one day to another with their month: "12 – 13 juni" in one month, "30 mei – 1 juni" across two,
// "12 juni" for one day, as the days of an event read wherever they are written out: Cons, an event's own page, its
// costs in "Geld" and an event to choose for a post. With 'longWithYear': "24 – 30 november 2026", and across two years
// "30 december 2026 – 5 januari 2027". With 'shortWithYear': "12 – 13 jun 2027", "30 mei – 1 jun 2027", and across two
// years "30 dec 2026 – 1 jan 2027". formatDaySpan names only the weekdays ("za en zo"), as the lists write them. An end in
// the night belongs to the day before (getLastDay), so a last day without a time is passed as its noon.
export const formatDaysWithMonth = (startsAt: Date | string, endsAt: Date | string, look: DaysLook = 'long'): string => {
	const lastMoment = getLastDay(startsAt, endsAt);
	const firstDay = getDutchDay(startsAt);
	const lastDay = getDutchDay(lastMoment);
	const shapes = DAYS_SHAPES[look];
	const lastShape = shapes.last;

	if (firstDay === lastDay) {
		return formatDate(startsAt, lastShape);
	}

	let firstShape = shapes.first;

	if (firstDay.slice(0, 7) === lastDay.slice(0, 7)) {
		firstShape = 'dayNumber';
	} else if (firstDay.slice(0, 4) !== lastDay.slice(0, 4)) {
		firstShape = shapes.firstInOtherYear;
	}

	return `${formatDate(startsAt, firstShape)} – ${formatDate(lastMoment, lastShape)}`;
};

// The days of a con with their weekdays, "za 11 – zo 12 december", or "za 11 december" for one day, as the steps of a
// new edition and its preview write them.
export const formatWeekdaysWithMonth = (startsAt: Date | string, endsAt: Date | string): string => {
	const lastMoment = getLastDay(startsAt, endsAt);
	const lastDay = `${formatDate(lastMoment, 'shortWeekday')} ${formatDate(lastMoment, 'day')}`;

	if (getDutchDay(startsAt) === getDutchDay(lastMoment)) {
		return lastDay;
	}

	const isOneMonth = formatDate(startsAt, 'month') === formatDate(lastMoment, 'month');

	return `${formatDate(startsAt, 'shortWeekday')} ${formatDate(startsAt, isOneMonth ? 'dayNumber' : 'day')} – ${lastDay}`;
};

// "10:00 – 12:00".
export const formatTimeSpan = (startsAt: Date, endsAt: Date): string => `${formatDate(startsAt, 'time')} – ${formatDate(endsAt, 'time')}`;

// A time of day as a time column ("09:40:00") or a time field ("09:40") holds it, without the leading zero of its hour
// as every time reads: "9:40". A time field's own value keeps its two digits.
export const formatTimeOfDay = (time: string): string => `${Number(time.slice(0, 2))}${time.slice(2, 5)}`;

// "Zaterdag 21 nov".
export const formatDayTitle = (day: ConEditionDay): string => capitalize(formatDate(day.date, 'weekdayShortDay'));

// "Zaterdag" or, with isShort, "za".
export const formatWeekday = (day: ConEditionDay, isShort = false): string => {
	const weekday = formatDate(day.date, 'weekday');

	return isShort ? weekday.slice(0, 2) : capitalize(weekday);
};
