import { classNames } from '@/lib/classNames';

export type DateTileProps = {
	// The day of the month: '21'.
	day: string;
	// The month, short: 'nov'. It shows in capitals.
	month: string;
	// The day of the week, short: 'za'. Shown above the day when given.
	weekday?: string;
	// Puts the month above the day ("JAN 17"), as beside the date on an event's own page. Defaults to false: the
	// day on top, as in a list.
	isMonthFirst?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * DateTile is a date as a small block: "21 NOV" at the start of a row in a list, with the weekday above it when the
 * day of the week matters (a roster, a con day), or "JAN 17" beside the date on an event's page. The block keeps
 * every row's dates in one column.
 */
const DateTile = ({
	day,
	month,
	weekday,
	isMonthFirst = false,
	className,
}: DateTileProps) => {
	return (
		<span className={classNames('date-tile', className)}>
			{weekday && <span className="date-tile-weekday">{weekday}</span>}
			{isMonthFirst && <span className="date-tile-month">{month}</span>}
			<span className="date-tile-day">{day}</span>
			{!isMonthFirst && <span className="date-tile-month">{month}</span>}
		</span>
	);
};

export default DateTile;
