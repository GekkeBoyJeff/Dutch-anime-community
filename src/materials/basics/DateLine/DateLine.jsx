/**
 * DateLine is when an event is, as one line: "21 november / zaterdag". Dates are written out like in a printed
 * programme, never as 21-11, so nobody has to work out what day it is.
 */
const DateLine = ({
	date,
	day,
}) => {
	return (
		<p className="date-line">
			{date}
			{day && <span className="date-line-day"> / {day}</span>}
		</p>
	);
};

export default DateLine;
