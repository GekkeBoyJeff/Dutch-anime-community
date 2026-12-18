'use client';

// EventList is a list of events for the dashboard, one row per event: "Overzicht", "Mijn aanmeldingen", "Concepten" and
// "Geweest" all show events this way, so an event looks the same wherever it appears. From a tablet up a row has fixed
// columns (the date, what it is, how it stands, its picture and at the end the ⋯ menu or an arrow) and the rows stand
// per month; on a phone the date is a heading above the events of that day. How an event stands comes with it
// (toEventListItem knows the viewer and the sign-ups); this list only lays it out.

// 'use client' makes this component also run in the browser: useMediaQuery reads the width of the screen there.

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { animateListRows } from '@/lib/animateListRows';
import { classNames } from '@/lib/classNames';
import { EVENT_KIND_ICONS, EVENT_KIND_LABELS, formatEventPlace } from '@/lib/events/eventKinds';
import { formatDate, formatDaySpan, formatShortDay, formatTimeSpan, getDutchDay, getLastDay } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import type { ProgressProps } from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// The kind of an event: online (in Discord), a meetup (somewhere in the country) or a con (the DAC stand).
export type EventKind = 'online' | 'meetup' | 'con';

// How a status reads: plain, good news (green, "Je bent aangemeld"), something to watch (warm yellow, "Vol"), or not
// there yet (muted, "Concept").
export type EventListTone = 'default' | 'good' | 'warning' | 'muted';

// How an event stands, in two short lines; on a phone one line joined by a dot ("Vol · 3 op de wachtlijst").
export type EventListStatus = {
	// The first line: "23 aangemeld", "Je bent aangemeld".
	value: string;
	// The line under it: "Geen limiet", "Nog 6 plekken". Defaults to none: a weekly event then says "Elke donderdag"
	// there, from a tablet up.
	detail?: string;
	// How it reads (see EventListTone). Defaults to 'default'.
	tone?: EventListTone;
	// An icon, so a colour never stands alone: before the second line, or without one before the first; not on a phone.
	// Defaults to none.
	icon?: IconName;
	// How full the event is, as a thin bar beside the first line ("14 van 20"); not on a phone. Defaults to none.
	progress?: ProgressProps;
};

// One event in the list.
export type EventListItem = {
	// A unique key for the row, such as the event's id.
	id: string;
	// The name of the event.
	title: string;
	// The kind (see EventKind).
	kind: EventKind;
	// When it starts, as an ISO date and time. For a weekly event: the next time it happens. Leave it out for a draft
	// whose days are not chosen yet: it stands under "Nog geen datum".
	startsAt?: string;
	// When it ends, as an ISO date and time; on another day for a con. Leave it out when unknown.
	endsAt?: string;
	// Whether it happens every week on this weekday ("Elke donderdag"). Defaults to false.
	isWeekly?: boolean;
	// Where it is, as everyone may see it ("Den Haag", "Discord #bioscoop").
	place?: string;
	// The photo. Without one the row has a cream tile with the icon of its kind.
	photoUrl?: string;
	// How it stands (see EventListStatus). Defaults to none.
	status?: EventListStatus;
	// Where the row leads: the event's page.
	url: string;
	// The ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen"), for those who may change events; not on a phone. Defaults
	// to none: the row then ends with an arrow.
	actions?: MenuItem[];
};

export type EventListProps = {
	// The events, in the order they are shown.
	items: EventListItem[];
	// Which events these are: 'coming', cream rows per month; or 'past', rows with a line around them and no months, as
	// under "Geweest". On a phone both stand per day. Defaults to 'coming'.
	variant?: 'coming' | 'past';
};

// The events under one heading: a month, on a phone a day, or all of what has been, which has no heading.
type EventGroup = {
	key: string;
	label?: string;
	items: EventListItem[];
};

// The widths the photo is drawn at.
const PHOTO_SIZE = {
	default: 56,
	tablet: 64,
};

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const uncapitalize = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

// Whether an event has its days instead of a time: a con of more than one day.
const hasMoreDays = (item: EventListItem): boolean => item.startsAt !== undefined
	&& item.endsAt !== undefined
	&& getDutchDay(item.startsAt) !== getDutchDay(getLastDay(item.startsAt, item.endsAt));

// The weekday of an event ("zaterdag"), or the days of a con ("za en zo", "vr t/m zo").
const formatWeekdays = ({ startsAt, endsAt, ...item }: EventListItem): string => {
	if (!startsAt) {
		return '';
	}

	if (endsAt && hasMoreDays({
		...item,
		startsAt,
		endsAt,
	})) {
		return formatDaySpan(new Date(startsAt), new Date(endsAt));
	}

	return formatDate(startsAt, 'weekday');
};

// The time of an event ("20:00"), or from when to when ("13:00 – 18:00").
const formatHours = ({ startsAt, endsAt }: EventListItem): string => {
	if (!startsAt) {
		return '';
	}

	return endsAt ? formatTimeSpan(new Date(startsAt), new Date(endsAt)) : formatDate(startsAt, 'time');
};

// The line "Elke donderdag" of a weekly event.
const formatWeekly = ({ startsAt, isWeekly }: EventListItem): string | undefined => (
	startsAt && isWeekly ? `Elke ${formatDate(startsAt, 'weekday')}` : undefined
);

// What has been can be of another year, which no heading then says: its date names the year itself.
const isOfAnotherYear = (startsAt: string): boolean => getDutchDay(startsAt).slice(0, 4) !== getDutchDay(new Date()).slice(0, 4);

// Puts the events that share a heading together, keeping their order; the key and the heading come from when an event
// starts, and the drafts without a date have a heading of their own.
const groupEvents = (items: EventListItem[], getKey: (startsAt: string) => string, getLabel: (startsAt: string) => string): EventGroup[] => {
	const groups: EventGroup[] = [];

	for (const item of items) {
		const key = item.startsAt ? getKey(item.startsAt) : 'undated';
		let group = groups.at(-1);

		if (group?.key !== key) {
			group = {
				key,
				label: item.startsAt ? capitalize(getLabel(item.startsAt)) : 'Nog geen datum',
				items: [],
			};
			groups.push(group);
		}

		group.items.push(item);
	}

	return groups;
};

const groupByDay = (items: EventListItem[], isPast: boolean): EventGroup[] => groupEvents(
	items,
	getDutchDay,
	(startsAt) => formatDate(startsAt, isPast && isOfAnotherYear(startsAt) ? 'weekdayDayWithYear' : 'weekdayDay'),
);

const groupByMonth = (items: EventListItem[]): EventGroup[] => groupEvents(
	items,
	(startsAt) => getDutchDay(startsAt).slice(0, 7),
	(startsAt) => formatDate(startsAt, 'monthWithYear'),
);

type EventStatusProps = {
	// How the event stands.
	status: EventListStatus;
	// "Elke donderdag" for a weekly event, which takes the second line when the status has none. Defaults to none.
	weekly?: string;
};

// How an event stands from a tablet up: its two lines, with the bar beside the first and the icon before the second.
// Without a second line of its own the icon stands before the first.
const EventStatus = ({
	status,
	weekly,
}: EventStatusProps) => (
	<div className={classNames('event-list-status', status.tone && `is-${status.tone}`)}>
		<div className="event-list-status-value">
			{status.icon && !status.detail && <Icon name={status.icon} />}
			{status.value}
			{status.progress && <Progress {...status.progress} />}
		</div>
		{status.detail && (
			<p className="event-list-status-detail">
				{status.icon && <Icon name={status.icon} />}
				{status.detail}
			</p>
		)}
		{!status.detail && weekly && (
			<p className="event-list-status-detail">
				<Icon name="rotate" />
				{weekly}
			</p>
		)}
	</div>
);

type EventItemProps = {
	// The event.
	item: EventListItem;
};

// The photo of an event, or a tile with the icon of its kind.
const EventPicture = ({ item }: EventItemProps) => {
	if (item.photoUrl) {
		return (
			<Media
				src={item.photoUrl}
				alt=""
				size={PHOTO_SIZE}
				ratio="1by1"
			/>
		);
	}

	return (
		<span className="event-list-tile">
			<Icon name={EVENT_KIND_ICONS[item.kind]} />
		</span>
	);
};

// One event on a phone: its name, one line that starts with what the date above it does not say (its kind, the days of
// a con, every which day), how it stands in one line, and its picture at the right. Its text runs on over more lines.
const PhoneEventRow = ({ item }: EventItemProps) => {
	const { status } = item;
	// An event online says so as its place, so only the other kinds are named in front.
	const line = [
		formatWeekly(item),
		item.kind === 'online' ? undefined : EVENT_KIND_LABELS[item.kind],
		hasMoreDays(item) ? formatWeekdays(item) : formatHours(item),
		formatEventPlace(item.kind, item.place),
	].filter(Boolean).join(' · ');

	return (
		<article className="event-list-event">
			<div className="event-list-text">
				<h3 className="event-list-title">
					<Interactive
						url={item.url}
						value={item.title}
					/>
				</h3>
				<p className="event-list-line">{line}</p>
				{status && (
					<p className={classNames('event-list-status', status.tone && `is-${status.tone}`)}>
						{status.detail ? `${status.value} · ${uncapitalize(status.detail)}` : status.value}
					</p>
				)}
			</div>
			<EventPicture item={item} />
		</article>
	);
};

type WideEventRowProps = EventItemProps & {
	// Whether it has been: then its date names its year when that is not this year.
	isPast: boolean;
};

// One event from a tablet up, in fixed columns: the date with its weekday, the name with its time, kind and place, how
// it stands, its picture, and the ⋯ menu or an arrow. A weekly event says so as the second line of its status, or in
// front of its time when that line says something else.
const WideEventRow = ({
	item,
	isPast,
}: WideEventRowProps) => {
	const { status, startsAt } = item;
	let dayLabel = '–';

	if (startsAt) {
		dayLabel = isPast ? formatShortDay(startsAt) : formatDate(startsAt, 'shortDay');
	}

	const weekly = formatWeekly(item);
	const isWeeklyInStatus = status !== undefined && status.detail === undefined;
	const line = [
		isWeeklyInStatus ? undefined : weekly,
		hasMoreDays(item) ? undefined : formatHours(item),
		item.kind === 'online' ? undefined : EVENT_KIND_LABELS[item.kind],
		formatEventPlace(item.kind, item.place),
	].filter(Boolean).join(' · ');
	const actions = item.actions ?? [];

	return (
		<article className="event-list-event">
			<p className="event-list-date">
				<span className="event-list-date-day">{dayLabel}</span>
				<span className="event-list-date-weekday">{capitalize(formatWeekdays(item))}</span>
			</p>

			<div className="event-list-text">
				<h3 className="event-list-title">
					<Interactive
						url={item.url}
						value={item.title}
					/>
				</h3>
				<p className="event-list-line">{line}</p>
			</div>

			{status && (
				<EventStatus
					status={status}
					weekly={weekly}
				/>
			)}

			<EventPicture item={item} />

			{actions.length > 0 && (
				<div className="event-list-actions">
					<Menu items={actions}>
						<Button
							variant="text"
							icon="dots"
							ariaLabel={`Acties voor ${item.title}`}
						/>
					</Menu>
				</div>
			)}
			{actions.length === 0 && <Icon name="chevron-right" />}
		</article>
	);
};

const EventList = ({
	items,
	variant = 'coming',
}: EventListProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const isPast = variant === 'past';
	let groups: EventGroup[];

	if (isPhone) {
		groups = groupByDay(items, isPast);
	} else if (isPast) {
		groups = [
			{
				key: 'past',
				items,
			},
		];
	} else {
		groups = groupByMonth(items);
	}

	// One level glides (animateListRows): the events of a month, or on a phone the days, because a day seldom holds two.
	return (
		<div
			ref={isPhone ? animateListRows : undefined}
			className={classNames('event-list', isPast && 'is-past')}
		>
			{groups.map((group) => (
				<section
					key={group.key}
					className="event-list-group"
				>
					{group.label && (
						<Title
							value={group.label}
							size={isPhone ? 'caption' : 'part'}
							element="h2"
						/>
					)}
					<ul
						ref={isPhone ? undefined : animateListRows}
						className="event-list-items"
					>
						{group.items.map((item) => (
							<li key={item.id}>
								{isPhone && <PhoneEventRow item={item} />}
								{!isPhone && (
									<WideEventRow
										item={item}
										isPast={isPast}
									/>
								)}
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
};

export default EventList;
