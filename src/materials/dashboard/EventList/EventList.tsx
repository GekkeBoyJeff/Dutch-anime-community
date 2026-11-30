// EventList is a list of events for the dashboard: "Overzicht", "Mijn aanmeldingen", "Concepten", "Geweest" and "Jij"
// all show events this way, so an event looks the same wherever it appears. The page decides what each row says about
// who comes (it knows the viewer and the sign-ups); this list only lays it out.

import Link from 'next/link';

import { classNames } from '@/lib/classNames';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// The kind of an event: online (in Discord), a meetup (somewhere in the country) or a con (the DAC stand).
export type EventKind = 'online' | 'meetup' | 'con';

// How the line about who comes reads: plain, good news (green, "Je bent aangemeld") or something to watch
// (yellow, "Vol · 3 op de wachtlijst").
export type EventListTone = 'default' | 'good' | 'warning';

// One event in the list.
export type EventListItem = {
	// A unique key for the row, such as the event's id.
	id: string;
	// The name of the event.
	title: string;
	// The kind (see EventKind).
	kind: EventKind;
	// When it starts, as an ISO date and time. For a weekly event: the next time it happens.
	startsAt: string;
	// When it ends, as an ISO date and time; on another day for a con. Leave it out when unknown.
	endsAt?: string;
	// Whether it happens every week on this weekday ("Elke donderdag"). Defaults to false.
	isWeekly?: boolean;
	// Where it is, as everyone may see it ("Den Haag", "Discord #bioscoop").
	place?: string;
	// The photo. Without it the row shows the placeholder of its kind: a TV for online, otherwise Amelia.
	photoUrl?: string;
	// A short tag beside the time, such as "Vol" or "Concept".
	tag?: {
		// The word on the tag.
		value: string;
		// How the tag looks (see TagTone). Defaults to 'default'.
		tone?: TagTone;
	};
	// The line about who comes ("14 van 20 aangemeld", "Je bent aangemeld").
	status?: {
		// The words of the line.
		text: string;
		// How the line reads (see EventListTone). Defaults to 'default': plain.
		tone?: EventListTone;
	};
	// How full it is, as a bar after the status line, for an event with a limit.
	filled?: {
		// The spots taken.
		value: number;
		// The number of spots.
		max: number;
	};
	// Where the row leads: the event's page.
	url: string;
	// The ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen"), for those who may change events. Defaults to none.
	actions?: MenuItem[];
};

export type EventListProps = {
	// The events, in the order they happen.
	items: EventListItem[];
	// 'timeline' groups the events per month with the date beside them, as on "Overzicht"; 'rows' is a plain list of
	// short rows with a DateTile, as under "Geweest" and on "Jij". On a phone the timeline also shows short rows, still
	// per month. Defaults to 'timeline'.
	layout?: 'timeline' | 'rows';
	// Extra classes on the root element.
	className?: string;
};

// The events of one day, under one date in the timeline.
type EventDay = {
	key: string;
	date: Date;
	items: EventListItem[];
};

// The days of one month, under one heading in the timeline.
type EventMonth = {
	key: string;
	label: string;
	days: EventDay[];
};

const KIND_LABELS: Record<EventKind, string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};

// All dates and times are written in Dutch, in the browser's own time zone (DAC's members are in the Netherlands).
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});
const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { month: 'short' });
const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { weekday: 'short' });
const WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { weekday: 'long' });

// "nov." becomes "nov": the dot of the Dutch short month does not belong in a DateTile.
const formatShortMonth = (date: Date): string => SHORT_MONTH_FORMAT.format(date).replace('.', '');

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// The day as a key, so events on the same day share one date in the timeline ("2026-11-21").
const makeDayKey = (date: Date): string => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

// When it is, as the first line of a row: the time ("20:00"), the hours ("13:00 – 18:00"), or the days of a con
// ("za en zo", "vr t/m zo").
const formatRowWhen = (item: EventListItem): string => {
	const start = new Date(item.startsAt);

	if (!item.endsAt) {
		return TIME_FORMAT.format(start);
	}

	const end = new Date(item.endsAt);

	if (makeDayKey(start) === makeDayKey(end)) {
		return `${TIME_FORMAT.format(start)} – ${TIME_FORMAT.format(end)}`;
	}

	const dayCount = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
	const joiner = dayCount > 1 ? 't/m' : 'en';

	return `${SHORT_WEEKDAY_FORMAT.format(start)} ${joiner} ${SHORT_WEEKDAY_FORMAT.format(end)}`;
};

// Where it is: an online event is always "Online", followed by its channel.
const formatRowPlace = (item: EventListItem): string | undefined => {
	if (item.kind === 'online') {
		return item.place ? `Online · ${item.place}` : 'Online';
	}

	return item.place;
};

// Groups the events per month, and within a month per day, keeping their order.
const groupByMonth = (items: EventListItem[]): EventMonth[] => {
	const months: EventMonth[] = [];

	for (const item of items) {
		const start = new Date(item.startsAt);
		const monthKey = `${start.getFullYear()}-${start.getMonth()}`;
		const dayKey = makeDayKey(start);
		let month = months.at(-1);

		if (month?.key !== monthKey) {
			month = {
				key: monthKey,
				label: capitalize(MONTH_FORMAT.format(start)),
				days: [],
			};
			months.push(month);
		}

		let day = month.days.at(-1);

		if (day?.key !== dayKey) {
			day = {
				key: dayKey,
				date: start,
				items: [],
			};
			month.days.push(day);
		}

		day.items.push(item);
	}

	return months;
};

// The largest the photo of an event is drawn, measured in the story: small on a phone, larger from a tablet.
const IMAGE_SIZE: MediaSize = {
	default: 64,
	tablet: 152,
};

// One event: on a desktop timeline a card with the time and kind, the title, the place, who comes and the photo;
// as a short row a DateTile, the title, one line with kind, time and place, who comes and a small photo.
const EventRow = ({ item }: { item: EventListItem }) => {
	const start = new Date(item.startsAt);
	const when = formatRowWhen(item);
	const place = formatRowPlace(item);
	const weekly = item.isWeekly ? `Elke ${WEEKDAY_FORMAT.format(start)}` : undefined;
	// The short line starts with the kind ("Online"), so the place then leaves its own "Online" out; a weekly event
	// starts with "Elke donderdag" instead and keeps it.
	const shortPlace = weekly ? place : item.place;
	const shortLine = [weekly ?? KIND_LABELS[item.kind], when, shortPlace].filter(Boolean).join(' · ');
	// Without a photo the event shows the placeholder picture of its kind.
	const placeholderName = item.kind === 'online' ? 'online' : 'creative';

	return (
		<article className="event-list-row">
			<DateTile
				day={String(start.getDate())}
				month={formatShortMonth(start)}
				weekday={SHORT_WEEKDAY_FORMAT.format(start)}
				className="event-list-tile"
			/>

			<div className="event-list-text">
				<p className="event-list-when">
					<span>{`${when} · ${KIND_LABELS[item.kind]}`}</span>
					{weekly && (
						<span className="event-list-weekly">
							<Icon name="rotate" />
							{weekly}
						</span>
					)}
					{item.tag && (
						<Tag
							value={item.tag.value}
							tone={item.tag.tone}
							isPill
						/>
					)}
				</p>

				{/* The title is the link; its ::after stretches over the whole row, so the row is one big target
				    while the ⋯ menu above it stays a button of its own. */}
				<h3 className="event-list-title">
					<Link href={item.url}>{item.title}</Link>
				</h3>

				{place && (
					<p className="event-list-place">
						<Icon name="map-pin" />
						{place}
					</p>
				)}

				<p className="event-list-short">{shortLine}</p>

				{item.status && (
					<div className={classNames('event-list-status', item.status.tone && `is-${item.status.tone}`)}>
						<Icon name="users" />
						{item.status.text}
						{item.filled && (
							<Progress
								value={Math.min(item.filled.value, item.filled.max)}
								max={item.filled.max}
								ariaLabel={`${item.filled.value} van ${item.filled.max} plekken bezet`}
								className="event-list-bar"
							/>
						)}
					</div>
				)}
			</div>

			{item.actions && item.actions.length > 0 && (
				<div className="event-list-actions">
					<Menu
						items={item.actions}
						triggerLabel={`Acties voor ${item.title}`}
					/>
				</div>
			)}

			{item.photoUrl ? (
				<Media
					src={item.photoUrl}
					alt=""
					size={IMAGE_SIZE}
					ratio="4by3"
					className="event-list-photo"
				/>
			) : (
				<PhotoPlaceholder
					name={placeholderName}
					size={IMAGE_SIZE}
					ratio="4by3"
					className="event-list-photo"
				/>
			)}
		</article>
	);
};

const EventList = ({
	items,
	layout = 'timeline',
	className,
}: EventListProps) => {
	if (layout === 'rows') {
		return (
			<ul className={classNames('event-list is-rows', className)}>
				{items.map((item) => (
					<li key={item.id}>
						<EventRow item={item} />
					</li>
				))}
			</ul>
		);
	}

	return (
		<div className={classNames('event-list is-timeline', className)}>
			{groupByMonth(items).map((month) => (
				<section
					key={month.key}
					className="event-list-month"
				>
					<h2 className="event-list-month-title">{month.label}</h2>

					{month.days.map((day) => (
						<div
							key={day.key}
							className="event-list-day"
						>
							<p className="event-list-date">
								<span className="event-list-date-day">{`${day.date.getDate()} ${formatShortMonth(day.date)}`}</span>
								<span className="event-list-date-weekday">{capitalize(WEEKDAY_FORMAT.format(day.date))}</span>
							</p>
							<ul className="event-list-items">
								{day.items.map((item) => (
									<li key={item.id}>
										<EventRow item={item} />
									</li>
								))}
							</ul>
						</div>
					))}
				</section>
			))}
		</div>
	);
};

export default EventList;
