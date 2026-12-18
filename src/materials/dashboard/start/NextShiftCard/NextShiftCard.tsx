// NextShiftCard is "Je volgende shift" before a con: how many days until it, when it is, at which con and stand, and the
// way to the roster and "Mijn blokken", and for a con that is an edition of a convention to its "Praktisch" ("Goed om
// te weten"), on the butter surface. The heading stands above it on a computer, where the parts of Start stand side by
// side under their headings; below that the shift opens the white sheet on its own. A member's, the event team's and
// the yakuza's Start show it; the Oyabun's does not.

import type { LoadedConEdition } from '@/data/events/conEdition';
import { buildEventPageUrl, buildMyBlocksUrl } from '@/lib/events/buildEventUrls';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { formatDaysUntil, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import ConPracticalRow from '@/materials/dashboard/events/ConPracticalRow/ConPracticalRow';

// The member's first shift still to come, over all their cons.
export type UpcomingShift = {
	// The con the shift is at.
	edition: LoadedConEdition;
	// The shift itself: its day and times.
	shift: OwnShift;
};

export type NextShiftCardProps = {
	// The member's next shift and its con.
	upcoming: UpcomingShift;
	// The moment the page shows, to say how many days until the shift.
	now: Date;
};

const NextShiftCard = ({
	upcoming,
	now,
}: NextShiftCardProps) => {
	const { edition, shift } = upcoming;
	const { loaded, settings } = edition;
	const weekday = formatWeekday(shift.day, true);

	const daysUntil = formatDaysUntil(shift.day.day, now);

	return (
		<section className="next-shift-card">
			<Title
				value="Je volgende shift"
				size="part"
				element="h2"
			/>
			<div
				className="next-shift-card-surface"
				data-colorset="primary"
			>
				<p className="body is-small next-shift-card-label">{`${daysUntil.charAt(0).toUpperCase()}${daysUntil.slice(1)}`}</p>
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
						url={buildEventPageUrl(loaded.event.id, 'rooster')}
					/>
					<Button
						value="Mijn blokken"
						variant="outline"
						url={buildMyBlocksUrl(loaded.event.id)}
					/>
				</div>
				{settings.convention_id !== null && <ConPracticalRow eventId={loaded.event.id} />}
			</div>
		</section>
	);
};

export default NextShiftCard;
