// What: the moments a day of a con opens and closes, the moment of a time on its programme, which of two times on a day
// comes first, whether its hours make sense, how many blocks it gets, and which day of a con is on.
// Why: a day can run into the night: one that closes at 1:00 closes the morning after, as private.con_day_closes_at() in
// the database says, and a part of the programme at 0:30 is in the night after its day. The steps of a new edition, the
// roster, Start and the scanner all have to count that night with the day before it.
// Use: const { opensAt, closesAt } = getConDayHours(day); const day = findConDayOn(edition.days, new Date());

import { NIGHT_ENDS_AT, parseDutchDateTime } from '@/lib/formatDates';

const MINUTES_PER_DAY = 24 * 60;

const MILLISECONDS_PER_MINUTE = 60 * 1000;

// A day of a con with its opening hours: the date as the database writes it ("2026-11-21") and times of day ("10:00").
export type ConDayTimes = {
	day: string;
	opensAt: string;
	closesAt: string;
};

// The day after a day, as the database writes a date. Read at noon UTC, so a change to summer time never moves it.
export const getNextDay = (day: string): string => {
	const next = new Date(`${day}T12:00:00Z`);
	next.setUTCDate(next.getUTCDate() + 1);

	return next.toISOString().slice(0, 10);
};

// Whether a time of day is in the night after a day of the con.
export const isInNight = (time: string): boolean => time < NIGHT_ENDS_AT;

// A time as text that sorts in the order of a day of the con: the night comes last.
export const getDayOrder = (time: string): string => `${isInNight(time) ? 1 : 0}${time}`;

// Whether a time comes after another on the same day of a con: 0:30 comes after 23:00.
export const isLaterOnDay = (time: string, other: string): boolean => getDayOrder(time) > getDayOrder(other);

// The time of day some minutes after another, on the clock: 0:30 is 60 minutes after 23:30.
export const addMinutes = (time: string, minutes: number): string => {
	const [hour = 0, minute = 0] = time.split(':').map(Number);
	const total = (hour * 60 + minute + minutes) % MINUTES_PER_DAY;

	return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// Whether a day closes in the night after it.
export const isOpenIntoNight = ({ opensAt, closesAt }: ConDayTimes): boolean => closesAt <= opensAt;

// Whether the hours of a day make sense: it closes after it opens, or in the night after it.
export const hasConDayHours = ({ opensAt, closesAt }: ConDayTimes): boolean => closesAt > opensAt || isInNight(closesAt);

// When the day opens and closes.
export const getConDayHours = (conDay: ConDayTimes) => ({
	opensAt: parseDutchDateTime(`${conDay.day}T${conDay.opensAt}`),
	closesAt: parseDutchDateTime(`${isOpenIntoNight(conDay) ? getNextDay(conDay.day) : conDay.day}T${conDay.closesAt}`),
});

// The moment of a time on a day's programme: before six in the morning it is in the night after that day.
export const getConDayMoment = (day: string, time: string): Date => (
	parseDutchDateTime(`${isInNight(time) ? getNextDay(day) : day}T${time}`)
);

// The day of a con that is on at a moment: the day of that date, or the day before it until it closes in the night.
// Undefined when none is on. The days come in their order.
export const findConDayOn = <Day extends ConDayTimes>(days: Day[], moment: Date): Day | undefined => days.find((conDay) => {
	const dayStart = parseDutchDateTime(conDay.day);
	const nextDayStart = parseDutchDateTime(getNextDay(conDay.day));
	const { closesAt } = getConDayHours(conDay);

	return dayStart <= moment && moment < (closesAt > nextDayStart ? closesAt : nextDayStart);
});

// How many blocks a day gets: its opening hours divided into blocks, a shorter one at the end counting as one.
export const countBlocksInDay = (day: ConDayTimes, blockMinutes: number): number => {
	if (!hasConDayHours(day)) {
		return 0;
	}

	const { opensAt, closesAt } = getConDayHours(day);

	return Math.ceil((closesAt.getTime() - opensAt.getTime()) / (blockMinutes * MILLISECONDS_PER_MINUTE));
};

// How many minutes there are between two times of day, on the clock: from 23:30 to 0:30 is 60.
export const countMinutesUntil = (time: string, end: string): number => {
	const [hour = 0, minute = 0] = time.split(':').map(Number);
	const [endHour = 0, endMinute = 0] = end.split(':').map(Number);

	return (endHour * 60 + endMinute - hour * 60 - minute + MINUTES_PER_DAY) % MINUTES_PER_DAY;
};
