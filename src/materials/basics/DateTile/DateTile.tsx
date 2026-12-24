export type DateTileProps = {
	// The day of the month: '21'.
	day: string;
	// The month, short: 'nov'. It shows in capitals.
	month: string;
	// Puts the month above the day ("JAN 17"), as on the card of the next con in the Hero. Defaults to false: the day
	// on top.
	isMonthFirst?: boolean;
};

/**
 * DateTile is a date as a small block: the day above the month ("21 NOV"), or the month above the day ("JAN 17") as on
 * the card of the next con in the Hero.
 */
const DateTile = ({
	day,
	month,
	isMonthFirst = false,
}: DateTileProps) => {
	return (
		<span className="date-tile">
			{isMonthFirst && <span className="date-tile-month">{month}</span>}
			<span className="date-tile-day">{day}</span>
			{!isMonthFirst && <span className="date-tile-month">{month}</span>}
		</span>
	);
};

export default DateTile;
