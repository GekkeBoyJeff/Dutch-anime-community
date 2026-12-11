// NextShiftCard is "Je volgende shift" before a con: when it is, at which con and stand, and the way to the roster and
// "Mijn blokken". A member's, the event team's and the yakuza's Start show it; the Oyabun's does not.

import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { buildEventPageUrl, buildMyBlocksUrl } from '@/lib/events/buildEventUrls';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { countDaysBetween, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';

// The member's first shift still to come, over all their cons.
export type UpcomingShift = {
	// The con the shift is at.
	convention: LoadedConvention;
	// The shift itself: its day and times.
	shift: OwnShift;
};

export type NextShiftCardProps = {
	// The member's next shift and its con.
	upcoming: UpcomingShift;
	// The moment the page shows, to say how many days until the shift.
	now: Date;
};

// How far a con day is from today: "vandaag", "morgen" or "over 2 dagen".
const formatDaysUntil = (day: ConventionDay, now: Date): string => {
	const days = countDaysBetween(now, day.day);

	if (days <= 0) {
		return 'vandaag';
	}

	if (days === 1) {
		return 'morgen';
	}

	return `over ${days} dagen`;
};

const NextShiftCard = ({
	upcoming,
	now,
}: NextShiftCardProps) => {
	const { convention, shift } = upcoming;
	const { loaded, settings } = convention;
	const weekday = formatWeekday(shift.day, true);

	return (
		<div
			className="next-shift-card"
			data-colorset="primary"
		>
			<p className="body is-small next-shift-card-label">{`Je volgende shift · ${formatDaysUntil(shift.day, now)}`}</p>
			<Title
				value={`${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatTimeSpan(shift.startsAt, shift.endsAt)}`}
				size={2}
				element="p"
			/>
			<p className="body is-small">{[loaded.event.name, settings.stand && `stand ${settings.stand}`].filter(Boolean).join(' · ')}</p>
			<div className="next-shift-card-actions">
				<Button
					value="Rooster"
					variant="outline"
					size="small"
					url={buildEventPageUrl(loaded.event.id, 'rooster')}
				/>
				<Button
					value="Mijn blokken"
					variant="outline"
					size="small"
					url={buildMyBlocksUrl(loaded.event.id)}
				/>
			</div>
		</div>
	);
};

export default NextShiftCard;
