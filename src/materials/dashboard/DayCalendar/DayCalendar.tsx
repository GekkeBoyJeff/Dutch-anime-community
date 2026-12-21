// DayCalendar is one day as a calendar: the hours down the side, a narrow column beside a wide one, each with what
// happens when, a column of numbers per stretch at the end, and a line for now. A con's roster draws its day with it:
// the programme in the narrow column, who stands on the stand in the wide one, how many stand per block at the end.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import { MILLISECONDS_PER_MINUTE, MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { formatDate } from '@/lib/formatDates';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

// How an item looks: plain, yours (dark), over (faded), new (green), people were asked for it (yellow), someone who
// asked to leave (purple), an open place (a dashed red edge), a place that may stay empty (a dashed grey edge) or full (faded, nothing to tick).
export type DayCalendarLook = 'default' | 'mine' | 'past' | 'new' | 'asked' | 'leaving' | 'open' | 'free' | 'full';

// One thing on the day.
export type DayCalendarItem = {
	// Unique within its column.
	id: string;
	// When it starts.
	startsAt: Date;
	// When it ends. Defaults to none: a moment, drawn as a line with the title under it ("10:00 Deuren open").
	endsAt?: Date;
	// From when it holds: the time before it is hatched, such as for someone who comes later than their shift starts.
	// Defaults to none: from its start.
	presentFrom?: Date;
	// The first line ("Daan", "10:00 – 12:00", "13:00 Meet").
	title: string;
	// The line under it ("10:00 – 14:00", "Jij en 3 anderen"). Defaults to none.
	text?: string;
	// One face before the title, for an item that is one person. Defaults to none.
	face?: AvatarProps;
	// A row of faces under the text, for an item that holds several people. Defaults to none.
	faces?: AvatarProps[];
	// How many open places follow the faces, each a dashed circle with a plus. Defaults to 0.
	openPlaces?: number;
	// How it looks. Defaults to 'default'.
	look?: DayCalendarLook;
	// It is the one worked on beside the calendar: a dark ring. Defaults to false.
	isSelected?: boolean;
	// Whether it is ticked, for a day you choose items in. Without onCheckedChange there is no box.
	isChecked?: boolean;
	// Called when it is ticked or unticked. Defaults to none: no box.
	onCheckedChange?: (checked: boolean) => void;
	// Called when it is pressed, such as an open place that opens the panel to fill it. Defaults to none.
	onClick?: () => void;
};

// A column of the day, with its heading.
export type DayCalendarColumn = {
	// The heading above the column ("Op de stand").
	heading: string;
	// A grey line beside the heading ("6 plekken · min. 3"). Defaults to none.
	sub?: string;
	// What happens in it. Items that overlap stand side by side, each in the first lane that is free.
	items: DayCalendarItem[];
	// How many lanes the column is split into, so the width of an item stays the same however many people there are.
	// Defaults to 1: every item across the column.
	lanes?: number;
};

// One number in the column at the end, for a stretch of the day: how many stand in a block.
export type DayCalendarCount = {
	// Unique within the counts.
	id: string;
	startsAt: Date;
	endsAt: Date;
	// The number ("4").
	value: string;
	// The words under it ("van 6", "1 tekort").
	text: string;
	// It is too few: red. Defaults to false.
	isShort?: boolean;
	// The stretch is over: grey. Defaults to false.
	isPast?: boolean;
};

export type DayCalendarProps = {
	// Where the day begins and ends on the calendar: whole hours.
	startsAt: Date;
	endsAt: Date;
	// The wide column.
	main: DayCalendarColumn;
	// The narrow column before it, such as the programme. Defaults to none.
	side?: DayCalendarColumn;
	// The numbers at the end, with their heading ("Staan er"). Each stretch also gets a firmer line on its top. Defaults
	// to none.
	counts?: {
		heading: string;
		items: DayCalendarCount[];
	};
	// The moment shown as a red line with its time. Defaults to none: no line, also when it falls outside the day.
	now?: Date;
	// Extra classes on the root element.
	className?: string;
};

// Where something stands on the day: its start and its length in minutes from the top, and its lane.
const buildPlace = (startsAt: Date, top: Date, endsAt?: Date, lane = 0): CSSProperties => ({
	'--day-calendar-start': (startsAt.getTime() - top.getTime()) / MILLISECONDS_PER_MINUTE,
	'--day-calendar-length': endsAt ? (endsAt.getTime() - startsAt.getTime()) / MILLISECONDS_PER_MINUTE : 0,
	'--day-calendar-lane': lane,
} as CSSProperties);

// Every whole hour after the top of the day up to its end, for the labels down the side.
const listHours = (startsAt: Date, endsAt: Date): Date[] => {
	const hours: Date[] = [];

	for (let time = Math.floor(startsAt.getTime() / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR + MILLISECONDS_PER_HOUR; time <= endsAt.getTime(); time += MILLISECONDS_PER_HOUR) {
		hours.push(new Date(time));
	}

	return hours;
};

// The lane of each item: the first one that is free when it starts, in the order the items come.
const placeInLanes = (items: DayCalendarItem[]): number[] => {
	const laneEnds: number[] = [];

	return items.map((item) => {
		const start = item.startsAt.getTime();
		const end = (item.endsAt ?? item.startsAt).getTime();
		let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);

		if (lane === -1) {
			lane = laneEnds.length;
		}

		laneEnds[lane] = end;
		return lane;
	});
};

type DayCalendarEntryProps = {
	item: DayCalendarItem;
	// The top of the day.
	top: Date;
	lane: number;
};

// One item: a moment as a line with its title, or a stretch as a box with its title, text and faces, a box to tick, and
// pressable when it does something.
const DayCalendarEntry = ({
	item,
	top,
	lane,
}: DayCalendarEntryProps) => {
	const entryClass = classNames(
		'day-calendar-entry',
		`is-${item.look ?? 'default'}`,
		!item.endsAt && 'is-moment',
		item.isSelected && 'is-selected',
		item.onCheckedChange && 'has-checkbox',
		item.presentFrom && 'has-wait',
	);
	const content = (
		<>
			<span className="day-calendar-entry-title">
				{item.face && (
					<Avatar
						src={item.face.src}
						name={item.face.name}
						size={24}
					/>
				)}
				<span className="day-calendar-entry-name">{item.title}</span>
			</span>
			{item.text && <span className="day-calendar-entry-text">{item.text}</span>}
			{((item.faces?.length ?? 0) > 0 || (item.openPlaces ?? 0) > 0) && (
				<span
					className="day-calendar-entry-faces"
					aria-hidden="true"
				>
					{item.faces?.map((face, index) => (
						<Avatar
							// The faces have no id of their own and never change order.
							key={index}
							src={face.src}
							name={face.name}
							size={24}
						/>
					))}
					{Array.from({ length: item.openPlaces ?? 0 }, (_, index) => (
						<span
							key={index}
							className="day-calendar-entry-open"
						>
							+
						</span>
					))}
				</span>
			)}
		</>
	);

	return (
		<div
			className={entryClass}
			style={{
				...buildPlace(item.startsAt, top, item.endsAt, lane),
				'--day-calendar-wait': item.presentFrom ? (item.presentFrom.getTime() - item.startsAt.getTime()) / MILLISECONDS_PER_MINUTE : undefined,
			} as CSSProperties}
		>
			{item.onClick && (
				<Interactive
					className="day-calendar-entry-button"
					onClick={item.onClick}
				>
					{content}
				</Interactive>
			)}
			{!item.onClick && content}
			{item.onCheckedChange && (
				<Checkbox
					checked={item.isChecked}
					ariaLabel={`${item.title} kiezen`}
					onCheckedChange={item.onCheckedChange}
				/>
			)}
		</div>
	);
};

type DayCalendarLaneColumnProps = {
	column: DayCalendarColumn;
	top: Date;
	// Which column it is: the narrow one at the side, or the wide one.
	kind: 'side' | 'main';
};

// A column of the day with its items in their lanes.
const DayCalendarLaneColumn = ({
	column,
	top,
	kind,
}: DayCalendarLaneColumnProps) => {
	const items = column.items.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());
	const lanes = placeInLanes(items);
	const laneCount = Math.max(column.lanes ?? 1, ...lanes.map((lane) => lane + 1));

	return (
		<div
			className={classNames('day-calendar-column', `is-${kind}`, laneCount > 1 && 'has-lanes')}
			style={{ '--day-calendar-lanes': laneCount } as CSSProperties}
		>
			{items.map((item, index) => (
				<DayCalendarEntry
					key={item.id}
					item={item}
					top={top}
					lane={lanes[index] ?? 0}
				/>
			))}
		</div>
	);
};

type DayCalendarHeadingProps = {
	column: DayCalendarColumn;
	kind: 'side' | 'main';
};

// The heading above a column, with its grey line.
const DayCalendarHeading = ({
	column,
	kind,
}: DayCalendarHeadingProps) => (
	<span className={classNames('day-calendar-heading', `is-${kind}`)}>
		{column.heading}
		{column.sub && <span className="day-calendar-heading-sub">{column.sub}</span>}
	</span>
);

// Overlapping items in a column stand side by side in lanes; a column with as many lanes as the most people a block
// may have stays as wide whatever the size of the staff. The stretches of the counts get a firmer line across the
// columns, which stands before them so the items cover it.
const DayCalendar = ({
	startsAt,
	endsAt,
	main,
	side,
	counts,
	now,
	className,
}: DayCalendarProps) => {
	const isNowShown = now !== undefined && now >= startsAt && now <= endsAt;

	return (
		<div className={classNames('day-calendar', side && 'has-side', counts && 'has-counts', className)}>
			<div className="day-calendar-head">
				<span className="day-calendar-heading is-gutter" />
				{side && (
					<DayCalendarHeading
						column={side}
						kind="side"
					/>
				)}
				<DayCalendarHeading
					column={main}
					kind="main"
				/>
				{counts && <span className="day-calendar-heading is-counts">{counts.heading}</span>}
			</div>
			<div
				className="day-calendar-body"
				style={{ '--day-calendar-minutes': (endsAt.getTime() - startsAt.getTime()) / MILLISECONDS_PER_MINUTE } as CSSProperties}
			>
				<div
					className="day-calendar-gutter"
					aria-hidden="true"
				>
					{listHours(startsAt, endsAt).map((hour) => (
						<span
							key={hour.getTime()}
							className="day-calendar-hour"
							style={buildPlace(hour, startsAt)}
						>
							{formatDate(hour, 'time')}
						</span>
					))}
				</div>
				{counts?.items.map((count) => (
					<span
						key={count.id}
						className="day-calendar-stretch"
						style={buildPlace(count.startsAt, startsAt)}
						aria-hidden="true"
					/>
				))}
				{side && (
					<DayCalendarLaneColumn
						column={side}
						top={startsAt}
						kind="side"
					/>
				)}
				<DayCalendarLaneColumn
					column={main}
					top={startsAt}
					kind="main"
				/>
				{counts && (
					<div className="day-calendar-counts">
						{counts.items.map((count) => (
							<p
								key={count.id}
								className={classNames('day-calendar-count', count.isShort && 'is-short', count.isPast && 'is-past')}
								style={buildPlace(count.startsAt, startsAt, count.endsAt)}
							>
								<span className="day-calendar-count-value">{count.value}</span>
								<span className="day-calendar-count-text">{count.text}</span>
							</p>
						))}
					</div>
				)}
				{isNowShown && (
					<span
						className="day-calendar-now"
						style={buildPlace(now, startsAt)}
					>
						<span className="day-calendar-now-time">{formatDate(now, 'time')}</span>
					</span>
				)}
			</div>
		</div>
	);
};

export default DayCalendar;
