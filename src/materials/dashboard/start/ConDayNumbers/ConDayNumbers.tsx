// ConDayNumbers is the con's numbers of today for the event team, under the greeting on Start on a con day: how long
// the stand is still open, the cards scanned, the first times and who stands there now by the roster. Once the day is
// over, the open places of the next day take the place of who stands there.

import type { ConEditionDay, LoadedConEdition } from '@/data/events/conEdition';
import { countShortBy } from '@/lib/events/calculateRoster';
import { formatDate } from '@/lib/formatDates';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';

const MINUTE = 60 * 1000;

// What was scanned at the stand today: every card, and the cards that were never scanned before.
export type TodayScans = {
	// Every card scanned today.
	scanned: number;
	// The cards scanned today that were never scanned before.
	firstTime: number;
};

// A con whose day is today, with that day and what was scanned so far.
export type ConToday = {
	edition: LoadedConEdition;
	day: ConEditionDay;
	scans: TodayScans;
};

export type ConDayNumbersProps = {
	// The con of today.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Today's scans.
	scans: TodayScans;
	// Whether the screen is a phone: then the time left stays out and the labels are short.
	isPhone: boolean;
	// The moment the page shows.
	now: Date;
};

// A stretch of minutes as hours and minutes on a clock: "6:55", "0:29".
const formatClock = (minutes: number): string => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

// The tile with the time: before the doors open how long until they do, while open how long it still is, with a bar
// for how far the day is. Nothing once the day is over.
const buildTimeTile = (today: ConEditionDay, now: Date) => {
	const opensAt = today.blocks[0]?.startsAt;
	const closesAt = today.blocks.at(-1)?.endsAt;

	if (!opensAt || !closesAt || now >= closesAt) {
		return undefined;
	}

	if (now < opensAt) {
		return {
			value: `over ${formatClock(Math.ceil((opensAt.getTime() - now.getTime()) / MINUTE))}`,
			label: `open om ${formatDate(opensAt, 'time')}`,
			passed: 0,
			length: 1,
		};
	}

	return {
		value: `nog ${formatClock(Math.ceil((closesAt.getTime() - now.getTime()) / MINUTE))}`,
		label: `open tot ${formatDate(closesAt, 'time')}`,
		passed: now.getTime() - opensAt.getTime(),
		length: closesAt.getTime() - opensAt.getTime(),
	};
};

// The last number: who stands there now by the roster ("4 van 6"), or once the day is over how many open places the
// next day has. Undefined after the last day.
const buildRosterNumber = (edition: LoadedConEdition, today: ConEditionDay, now: Date) => {
	const closesAt = today.blocks.at(-1)?.endsAt;
	const nextDay = edition.days.find((day) => day.day > today.day);

	if (closesAt && now >= closesAt) {
		return nextDay
			? {
				value: String(nextDay.blocks.filter((block) => countShortBy(block, edition.settings) > 0).length),
				label: 'open plekken morgen',
			}
			: undefined;
	}

	const blockNow = today.blocks.find((block) => block.startsAt <= now && block.endsAt > now);

	return {
		value: `${blockNow?.staffIds.length ?? 0} van ${edition.settings.max_per_block}`,
		label: 'nu op de stand',
	};
};

const ConDayNumbers = ({
	edition,
	today,
	scans,
	isPhone,
	now,
}: ConDayNumbersProps) => {
	const timeTile = isPhone ? undefined : buildTimeTile(today, now);
	const rosterNumber = buildRosterNumber(edition, today, now);
	const numbers = [
		{
			value: String(scans.scanned),
			label: 'kaarten gescand',
		},
		{
			value: String(scans.firstTime),
			label: isPhone ? 'eerste keer' : 'eerste keer bij de stand',
		},
		...(rosterNumber ? [rosterNumber] : []),
	];

	return (
		<ul className="con-day-numbers">
			{timeTile && (
				<li className="con-day-number">
					<Title
						value={timeTile.value}
						size={3}
						element="span"
					/>
					<span className="body is-small con-day-number-label">{timeTile.label}</span>
					<Progress
						value={timeTile.passed}
						max={timeTile.length}
						ariaLabel="Hoe ver de dag is"
					/>
				</li>
			)}
			{numbers.map((number) => (
				<li
					key={number.label}
					className="con-day-number"
				>
					<Title
						value={number.value}
						size={3}
						element="span"
					/>
					<span className="body is-small con-day-number-label">{number.label}</span>
				</li>
			))}
		</ul>
	);
};

export default ConDayNumbers;
