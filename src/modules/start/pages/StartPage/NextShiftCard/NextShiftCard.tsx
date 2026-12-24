import { formatDateTitle, formatDaysUntil, formatTimeSpan } from '@/lib/formatDates';
import { buildEventPageUrl, buildMyBlocksUrl } from '@/lib/urls/buildEventUrls';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import ConPracticalRow from '@/modules/events/components/ConPracticalRow/ConPracticalRow';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';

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

/**
 * NextShiftCard is "Je volgende shift" before a con: how many days until it, when it is, at which con and stand, and
 * the way to the roster and "Mijn blokken", and for a con that is an edition of a convention to its "Informatie" ("Goed
 * om te weten"), on the butter surface. The heading stands above it on a computer, where the parts of Start stand side
 * by side under their headings; below that the shift opens the white sheet on its own. A member's, the event team's and
 * the yakuza's Start show it; the Oyabun's does not.
 */
const NextShiftCard = ({
	upcoming,
	now,
}: NextShiftCardProps) => {
	const { edition, shift } = upcoming;
	const { loaded, settings } = edition;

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
				<p className="body is-small next-shift-card-label">{daysUntil}</p>
				<Title
					value={`${formatDateTitle(shift.day.date, 'shortWeekday')} ${formatTimeSpan(shift.startsAt, shift.endsAt)}`}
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
