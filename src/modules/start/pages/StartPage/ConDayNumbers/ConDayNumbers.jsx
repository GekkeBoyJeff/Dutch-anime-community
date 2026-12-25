import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { formatDate } from '@/lib/formatDates';
import NumberTile from '@/materials/dashboard/NumberTile/NumberTile';
import { findNextConDay, getBlockHours } from '@/modules/events/lib/calculateConDay';
import { countShortBy } from '@/modules/events/lib/calculateRoster';

// A stretch of minutes as hours and minutes on a clock: "6:55", "0:29".
const formatClock = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

// What the bar under the time says to a screen reader.
const DAY_PROGRESS_LABEL = 'Hoe ver de dag is';

// The tile with the time: before the doors open how long until they do, while open how long it still is, with a bar
// for how far the day is. Nothing once the day is over.
const buildTimeTile = (today, now) => {
	const { opensAt, closesAt } = getBlockHours(today);

	if (!opensAt || !closesAt || now >= closesAt) {
		return undefined;
	}

	if (now < opensAt) {
		return {
			value: `over ${formatClock(Math.ceil((opensAt.getTime() - now.getTime()) / MILLISECONDS_PER_MINUTE))}`,
			context: `open om ${formatDate(opensAt, 'time')}`,
			progress: {
				value: 0,
				ariaLabel: DAY_PROGRESS_LABEL,
			},
		};
	}

	return {
		value: `nog ${formatClock(Math.ceil((closesAt.getTime() - now.getTime()) / MILLISECONDS_PER_MINUTE))}`,
		context: `open tot ${formatDate(closesAt, 'time')}`,
		progress: {
			value: now.getTime() - opensAt.getTime(),
			max: closesAt.getTime() - opensAt.getTime(),
			ariaLabel: DAY_PROGRESS_LABEL,
		},
	};
};

// The last number: who stands there now by the roster ("4 van 6"), or once the day is over how many open places the
// next day has. Undefined after the last day.
const buildRosterTile = (edition, today, now) => {
	const { closesAt } = getBlockHours(today);
	const nextDay = findNextConDay(edition.days, today);

	if (closesAt && now >= closesAt) {
		return nextDay
			? {
				value: nextDay.blocks.filter((block) => countShortBy(block, edition.settings) > 0).length,
				context: 'open plekken morgen',
			}
			: undefined;
	}

	const blockNow = today.blocks.find((block) => block.startsAt <= now && block.endsAt > now);

	return {
		value: `${blockNow?.staffIds.length ?? 0} van ${edition.settings.max_per_block}`,
		context: 'nu op de stand',
	};
};

/**
 * ConDayNumbers is the con's numbers of today for the event team, under the greeting on Start on a con day: how long
 * the stand is still open, the cards scanned, the first times and who stands there now by the roster. Once the day is
 * over, the open places of the next day take the place of who stands there.
 */
const ConDayNumbers = ({
	// The con of today.
	edition,
	// Today among the con's days.
	today,
	// Today's scans.
	scans,
	// Whether the screen is a phone: then the time left stays out and the labels are short.
	isPhone,
	// The moment the page shows.
	now,
}) => {
	const tiles = [
		isPhone ? undefined : buildTimeTile(today, now),
		{
			value: scans.scanned,
			context: 'kaarten gescand',
		},
		{
			value: scans.firstTime,
			context: isPhone ? 'eerste keer' : 'eerste keer bij de stand',
		},
		buildRosterTile(edition, today, now),
	];

	return (
		<ul className="con-day-numbers">
			{tiles.filter((tile) => tile !== undefined).map((tile, index) => (
				<li
					// The words change with the time, the place of a number does not.
					key={index}
					className="con-day-number"
				>
					<NumberTile {...tile} />
				</li>
			))}
		</ul>
	);
};

export default ConDayNumbers;
