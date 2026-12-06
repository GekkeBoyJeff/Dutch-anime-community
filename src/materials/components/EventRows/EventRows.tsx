// EventRows is a run of events on a gold dotted line, under the name of the month the first one falls in: per event the
// day large with the weekday under it, a dot on the line, and a card with the kind and time, the name, the place,
// what it costs when that is given, and the photo as a tilted print. The next event is larger, with its
// countdown; a later month is written in gold above the day of its first event.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// The kinds of event, as Evenementen knows them.
export type EventRowsKind = 'online' | 'meetup' | 'con';

// One event on the line.
export type EventRowsItem = {
	// What kind of event it is, written before the time: 'Meetup · 19:30'.
	kind: EventRowsKind;
	// The day of the month, written big: '6'.
	day: string;
	// The day of the week, short, under the day: 'Za', or 'Vr–zo' for an event of more days.
	weekday: string;
	// The month and the year it falls in: 'December' and '2026'. The first event's month is the heading of the rows.
	month: string;
	year: string;
	// The month in short: 'jan'. Written in gold above the day when the event falls in a later month than the one
	// before it.
	shortMonth: string;
	// When it starts: '19:30', or 'hele dag'.
	time: string;
	// The name of the event: 'Samen naar de bios'.
	title: string;
	// Where it is: 'Kinepolis Leiden', or the channel on Discord: 'Discord, #cinema'.
	place: string;
	// What it costs: 'Gratis', 'Eigen kaartje'. Leave it out to show no cost.
	cost?: string;
	// How many places are left, when the host set a limit. Written after the cost in gold: 'Gratis · nog 4 plekken', or
	// 'vol' when none are.
	placesLeft?: number;
	// Whether it is the next event: its card is larger, with "Eerstvolgende" and the countdown. Defaults to false.
	isNext?: boolean;
	// How long until it starts, beside "Eerstvolgende": 'over 7 dagen'.
	countdown?: string;
	// The photo, shown slightly tilted in the card (the "print"). Defaults to none.
	media?: MediaProps;
	// What the print shows when there is no photo (see PhotoPlaceholder): Amelia on a soft colour, or a TV for something
	// online. Without a photo and without this there is no print.
	placeholder?: PhotoPlaceholderName;
	// The event's own page. The whole card is the link.
	url?: string;
};

export type EventRowsProps = {
	// The events, in date order. Defaults to none.
	items?: EventRowsItem[];
	// The heading level of the month above the rows; the name of each event is one level deeper. Defaults to 3.
	level?: 2 | 3;
	// Extra class names on the root element, for the consumer's own styling. The consumer may set the width of the day
	// (--event-rows-date-width) and of the line (--event-rows-rail-width), the side the day keeps to
	// (--event-rows-date-align: start or end) and the least height of a card (--event-rows-card-min-size).
	className?: string;
};

type EventRowsRowProps = {
	event: EventRowsItem;
	// Whether the event falls in a later month than the one before it, so its month is written above its day.
	isNewMonth: boolean;
	// The heading element of the event's name.
	titleElement: 'h3' | 'h4';
};

// The word for a kind, in the line above an event's name.
const KIND_LABELS: Record<EventRowsKind, string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};

// The largest the photo of an event is drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 208,
	desktop: 288,
};

// What the cost line says: the cost, then the places left.
const getCostParts = (event: EventRowsItem): string[] => {
	const costParts: string[] = [];

	if (event.cost) {
		costParts.push(event.cost);
	}

	if (event.placesLeft === 0) {
		costParts.push('vol');
	} else if (event.placesLeft === 1) {
		costParts.push('nog 1 plek');
	} else if (typeof event.placesLeft === 'number') {
		costParts.push(`nog ${event.placesLeft} plekken`);
	}

	return costParts;
};

// One day on the line: the day of the month, a dot on the line, and the event as a card. The photo lies in the card
// as a slightly tilted print with soft gold lines behind it, like the news card. The name is the link, stretched over
// the whole card.
const EventRowsRow = ({
	event,
	isNewMonth,
	titleElement: TitleElement,
}: EventRowsRowProps) => {
	const costParts = getCostParts(event);

	return (
		<li className={classNames('event-rows-row', event.isNext && 'is-next')}>
			<p className="event-rows-date">
				{isNewMonth && (
					<span className="event-rows-date-month">{event.shortMonth}</span>
				)}
				<span className="event-rows-date-number">{event.day}</span>
				<span className="event-rows-date-weekday">{event.weekday}</span>
			</p>
			<span
				className="event-rows-dot"
				aria-hidden="true"
			/>

			<article className="event-rows-card">
				<span
					className="event-rows-lines"
					aria-hidden="true"
				/>
				<div className="event-rows-text">
					{event.isNext && (
						<p className="body is-caption event-rows-next">
							{event.countdown ? `Eerstvolgende · ${event.countdown}` : 'Eerstvolgende'}
						</p>
					)}
					<p className="body is-small event-rows-kind">{`${KIND_LABELS[event.kind]} · ${event.time}`}</p>
					<TitleElement className="title is-h3 event-rows-title">
						{event.url ? (
							<Interactive
								url={event.url}
								value={event.title}
							/>
						) : (
							event.title
						)}
					</TitleElement>
					<p className="body is-small event-rows-place">
						<Icon name="map-pin" />
						{event.place}
					</p>
					{costParts.length > 0 && (
						<p className={classNames('body is-small event-rows-cost', typeof event.placesLeft === 'number' && 'is-few')}>
							{costParts.join(' · ')}
						</p>
					)}
				</div>

				{(event.media || event.placeholder) && (
					<span className="event-rows-print">
						{event.media?.src ? (
							<Media
								{...event.media}
								size={IMAGE_SIZE}
								ratio="16by10"
							/>
						) : (
							<PhotoPlaceholder
								name={event.placeholder}
								size={IMAGE_SIZE}
								ratio="16by10"
							/>
						)}
					</span>
				)}
			</article>
		</li>
	);
};

const EventRows = ({
	items = [],
	level = 3,
	className,
}: EventRowsProps) => {
	const [firstEvent] = items;

	if (!firstEvent) {
		return null;
	}

	const MonthTitle = `h${level}` as const;
	const titleElement = level === 2 ? 'h3' : 'h4';

	// An event starts a new month when its month or its year differs from the event before it.
	const isNewMonth = (event: EventRowsItem, index: number): boolean => {
		const previousEvent = items[index - 1];

		if (!previousEvent) {
			return false;
		}

		return previousEvent.month !== event.month || previousEvent.year !== event.year;
	};

	return (
		<div className={classNames('event-rows', className)}>
			<MonthTitle className="event-rows-month">
				<Title
					value={firstEvent.month}
					size={2}
					element="span"
				/>
				{' '}
				<span className="body is-small event-rows-month-year">{firstEvent.year}</span>
			</MonthTitle>
			<ol className="event-rows-list">
				{items.map((event, index) => (
					<EventRowsRow
						key={`${event.day}-${event.title}`}
						event={event}
						isNewMonth={isNewMonth(event, index)}
						titleElement={titleElement}
					/>
				))}
			</ol>
		</div>
	);
};

export default EventRows;
