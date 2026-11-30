import { classNames } from '@/lib/classNames';
import { getDutchDay, buildMyBlocksUrl, buildRosterUrl, formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionDay, LoadedConvention, OwnShift } from '@/lib/loadConvention';
import { toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Button from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';
import Card from '@/materials/components/Card/Card';
import EventList from '@/materials/dashboard/EventList/EventList';

// The cards every version of "Start" can show (the member's, the yakuza's and the Oyabun's): the top row of a card,
// "Je volgende shift" and the coming events. Start itself (page.tsx) and the blocks for the yakuza and the Oyabun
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

type CardHeadProps = {
	// The name of the card ("Je kaart").
	title: string;
	// The words of the link on the right ("Naar je kaart"). Defaults to none: the card has no link.
	linkLabel?: string;
	// Where the link goes: the page where the card's subject continues. Defaults to none: the card has no link.
	url?: string;
};

// The top row of every card on "Start": its name on the left, a link to where it continues on the right.
export const CardHead = ({
	title,
	linkLabel,
	url,
}: CardHeadProps) => (
	<div className="start-page-card-head">
		<h2 className="title is-h4">{title}</h2>
		{linkLabel && url && (
			<Link
				value={linkLabel}
				url={url}
				icon="arrow-right"
			/>
		)}
	</div>
);

type NextShiftCardProps = {
	// The member's next shift and its con.
	upcoming: UpcomingShift;
	// The moment the page shows, to say how many days until the shift.
	now: Date;
	// Extra classes, for where the page places the card. Defaults to none.
	className?: string;
};

// "Je volgende shift" before a con: when it is, at which con and stand, and the way to the roster and "Mijn blokken".
export const NextShiftCard = ({
	upcoming,
	now,
	className,
}: NextShiftCardProps) => {
	const { convention, shift } = upcoming;
	const { loaded, settings } = convention;
	const weekday = formatWeekday(shift.day, true);

	return (
		<div
			className={classNames('start-page-shift', className)}
			data-colorset="primary"
		>
			<p className="body is-small start-page-shift-label">{`Je volgende shift · ${formatDaysUntil(shift.day, now)}`}</p>
			<p className="title is-h2">{`${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatTimeSpan(shift.startsAt, shift.endsAt)}`}</p>
			<p className="body is-small">{[loaded.event.name, settings.stand && `stand ${settings.stand}`].filter(Boolean).join(' · ')}</p>
			<div className="start-page-shift-actions">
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
		header={(
			<CardHead
				title={title}
				linkLabel={linkLabel}
				url={EVENTS_URL}
			/>
		)}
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
