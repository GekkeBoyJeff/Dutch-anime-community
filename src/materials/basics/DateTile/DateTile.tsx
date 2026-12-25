export type DateTileProps = {
	// The day of the month: '21'.
	day: string;
	// The month, short: 'nov'. It shows in capitals.
	month: string;
};

/**
 * DateTile is a date as a small block: the month above the day ("JAN 17"), as on the card of the next con in the Hero.
 */
const DateTile = ({
	day,
	month,
}: DateTileProps) => {
	return (
		<span className="date-tile">
			<span className="date-tile-month">{month}</span>
			<span className="date-tile-day">{day}</span>
		</span>
	);
};

export default DateTile;
