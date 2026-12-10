import type { ConventionDay, LoadedConvention } from '@/data/events/convention';
import { toEventListItem } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { buildMyBlocksUrl, buildRosterUrl } from '@/lib/events/buildEventUrls';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { formatTimeSpan, formatWeekday, getDutchDay } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EventList from '@/materials/dashboard/EventList/EventList';

// The cards every version of "Start" can show (the member's, the yakuza's and the Oyabun's): "Je volgende shift" and
// the coming events. Start itself (StartPage) and the blocks for the yakuza and the Oyabun
// (LeadersStart.tsx) both use them.

const DAY = 24 * 60 * 60 * 1000;

// Where the coming events continue.
export const EVENTS_URL = '/dashboard/evenementen/';

// The member's first shift still to come, over all their cons.
export type UpcomingShift = {
	convention: LoadedConvention;
	shift: OwnShift;
};

// How far a con day is from today: "vandaag", "morgen" or "over 2 dagen". Both dates are written "2026-11-21", which
// Date reads as midnight, so the difference is a whole number of days.
const formatDaysUntil = (day: ConventionDay, now: Date): string => {
	const days = Math.round((Date.parse(day.day) - Date.parse(getDutchDay(now))) / DAY);

	if (days <= 0) {
		return 'vandaag';
	}

	if (days === 1) {
		return 'morgen';
	}

	return `over ${days} dagen`;
};

type NextShiftCardProps = {
	// The member's next shift and its con.
	upcoming: UpcomingShift;
	// The moment the page shows, to say how many days until the shift.
	now: Date;
};

// "Je volgende shift" before a con: when it is, at which con and stand, and the way to the roster and "Mijn blokken".
export const NextShiftCard = ({
	upcoming,
	now,
}: NextShiftCardProps) => {
	const { convention, shift } = upcoming;
	const { loaded, settings } = convention;
	const weekday = formatWeekday(shift.day, true);

	return (
		<div
			className="start-shift"
			data-colorset="primary"
		>
			<p className="body is-small start-shift-label">{`Je volgende shift · ${formatDaysUntil(shift.day, now)}`}</p>
			<Title
				value={`${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatTimeSpan(shift.startsAt, shift.endsAt)}`}
				size={2}
				element="p"
			/>
			<p className="body is-small">{[loaded.event.name, settings.stand && `stand ${settings.stand}`].filter(Boolean).join(' · ')}</p>
			<div className="start-shift-actions">
				<Button
					value="Rooster"
					variant="outline"
					size="small"
					url={buildRosterUrl(loaded.event.id)}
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

type EventsCardProps = {
	// The name of the card: "Agenda" for a member, "Komend" for the event team.
	title: string;
	// The words of the link to "Evenementen".
	linkLabel: string;
	// The events to list, in the order they happen.
	items: LoadedEvent[];
};

// A card with the coming events as short rows, each with how many signed up (or the viewer's own place on the list).
export const EventsCard = ({
	title,
	linkLabel,
	items,
}: EventsCardProps) => (
	<Card
		title={title}
		link={{
			value: linkLabel,
			url: EVENTS_URL,
		}}
	>
		{items.length === 0 && <p className="body is-small">Er staat nu niets in de agenda.</p>}
		{items.length > 0 && (
			<EventList
				layout="rows"
				items={items.map((loaded) => toEventListItem(loaded, false))}
			/>
		)}
	</Card>
);
