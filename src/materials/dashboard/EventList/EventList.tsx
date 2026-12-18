// EventList is a list of events for the dashboard, each event a cream block of its own: "Overzicht", "Mijn
// aanmeldingen", "Concepten", "Geweest" and Start all show events this way, so an event looks the same wherever it
// appears. The page decides what each block says about who comes (it knows the viewer and the sign-ups); this list
// only lays it out.

import { animateListRows } from '@/lib/animateListRows';
import { classNames } from '@/lib/classNames';
import { EVENT_KIND_LABELS, formatEventPlace } from '@/lib/events/eventKinds';
import { formatDate, formatDaySpan, getDutchDay } from '@/lib/formatDates';
import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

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
	// The photo. Without one the block has no picture.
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
	// Where the block leads: the event's page.
	url: string;
	// The ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen"), for those who may change events. Defaults to none.
	actions?: MenuItem[];
};

export type EventListProps = {
	// The events, in the order they happen.
	items: EventListItem[];
	// 'timeline' groups the events per month, and within a month per day, as on "Overzicht": from a tablet up the day
	// stands above its events and each event is a large block with its photo; on a phone each event is a short row with
	// its date beside it, still per month. 'rows' is a plain list of short rows, as under "Geweest" and on Start.
	// Defaults to 'timeline'.
	layout?: 'timeline' | 'rows';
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

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// When it is, as the first line of a block: the time ("20:00"), the hours ("13:00 – 18:00"), or the days of a con
// ("za en zo", "vr t/m zo").
const formatWhen = (item: EventListItem): string => {
	const start = new Date(item.startsAt);

	if (!item.endsAt) {
		return formatDate(start, 'time');
	}

	const end = new Date(item.endsAt);

	if (getDutchDay(start) === getDutchDay(end)) {
		return `${formatDate(start, 'time')} – ${formatDate(end, 'time')}`;
	}

	return formatDaySpan(start, end);
};

// Groups the events per month, and within a month per day, keeping their order.
const groupByMonth = (items: EventListItem[]): EventMonth[] => {
	const months: EventMonth[] = [];

	for (const item of items) {
		const start = new Date(item.startsAt);
		const monthKey = getDutchDay(start).slice(0, 7);
		const dayKey = getDutchDay(start);
		let month = months.at(-1);

		if (month?.key !== monthKey) {
			month = {
				key: monthKey,
				label: capitalize(formatDate(start, 'monthWithYear')),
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

// The largest the photo is drawn, measured in the story: a small square in a short row, a wide photo in a large block
// from a tablet up.
const ROW_IMAGE_SIZE: MediaSize = 56;
const TIMELINE_IMAGE_SIZE: MediaSize = {
	default: 56,
	tablet: 132,
};
const TIMELINE_IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '1by1',
	tablet: '16by10',
};

// A date in words: the day and the month ("21 nov") with the weekday ("Zaterdag") beside or under it.
const EventDate = ({ date }: { date: Date }) => (
	<p className="event-list-date">
		<span className="event-list-date-day">{formatDate(date, 'shortDay')}</span>
		<span className="event-list-date-weekday">{capitalize(formatDate(date, 'weekday'))}</span>
	</p>
);

type EventBlockProps = {
	// The event.
	item: EventListItem;
	// The photo's sizes: the short row's, or the timeline's, which grows into a large block from a tablet up.
	imageSize: MediaSize;
	// The photo's frame, per screen width.
	imageRatio: Responsive<MediaRatio>;
};

// One event: as a short row its date, the title, one line with kind, time and place, who comes and a small photo; as a
// large block (the timeline from a tablet up) the time and kind, the title, the place, who comes with the bar, the photo
// and the ⋯ menu.
const EventBlock = ({
	item,
	imageSize,
	imageRatio,
}: EventBlockProps) => {
	const start = new Date(item.startsAt);
	const when = formatWhen(item);
	const place = formatEventPlace(item.kind, item.place);
	const weekly = item.isWeekly ? `Elke ${formatDate(start, 'weekday')}` : undefined;
	// The short line names the kind first ("Meetup · 13:00 – 18:00 · Den Haag"); an online event's place already says
	// "Online", so it starts with the time. A weekly event says so in front ("Elke donderdag · 20:00 · Online").
	const kind = item.kind === 'online' ? undefined : EVENT_KIND_LABELS[item.kind];
	const shortLine = [weekly, kind, when, place].filter(Boolean).join(' · ');

	return (
		<article className="event-list-event">
			<EventDate date={start} />

			<div className="event-list-text">
				<p className="event-list-when">
					<span>{`${when} · ${EVENT_KIND_LABELS[item.kind]}`}</span>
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

				<h3 className="event-list-title">
					<Interactive
						url={item.url}
						value={item.title}
					/>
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
							/>
						)}
					</div>
				)}
			</div>

			{item.photoUrl && (
				<Media
					src={item.photoUrl}
					alt=""
					size={imageSize}
					ratio={imageRatio}
				/>
			)}

			{item.actions && item.actions.length > 0 && (
				<div className="event-list-actions">
					<Menu items={item.actions}>
						<Button
							variant="text"
							icon="dots"
							ariaLabel={`Acties voor ${item.title}`}
						/>
					</Menu>
				</div>
			)}
		</article>
	);
};

const EventList = ({
	items,
	layout = 'timeline',
}: EventListProps) => {
	if (layout === 'rows') {
		return (
			<ul
				ref={animateListRows}
				className="event-list is-rows"
			>
				{items.map((item) => (
					<li key={item.id}>
						<EventBlock
							item={item}
							imageSize={ROW_IMAGE_SIZE}
							imageRatio="1by1"
						/>
					</li>
				))}
			</ul>
		);
	}

	// Only a month's days glide (animateListRows), in an element of their own under the month's title: an event comes or
	// goes with its day, as a day seldom holds two. The months and a day's events do not glide as well, because every
	// list animateListRows is on keeps measuring its rows.
	return (
		<div className="event-list is-timeline">
			{groupByMonth(items).map((month) => (
				<section
					key={month.key}
					className="event-list-month"
				>
					<Title
						value={month.label}
						size={4}
						element="h2"
					/>

					<div
						ref={animateListRows}
						className="event-list-days"
					>
						{month.days.map((day) => (
							<div
								key={day.key}
								className="event-list-day"
							>
								<EventDate date={day.date} />
								<ul className="event-list-items">
									{day.items.map((item) => (
										<li key={item.id}>
											<EventBlock
												item={item}
												imageSize={TIMELINE_IMAGE_SIZE}
												imageRatio={TIMELINE_IMAGE_RATIO}
											/>
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</section>
			))}
		</div>
	);
};

export default EventList;
