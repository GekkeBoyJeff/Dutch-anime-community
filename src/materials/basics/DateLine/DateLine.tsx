import { classNames } from '@/lib/classNames';

export type DateLineProps = {
	// The date, written out like in a programme: '21 november', or 'Morgen' when it is tomorrow.
	date: string;
	// The day of the week, shown lighter after a slash: 'zaterdag'.
	day?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * DateLine is when an event is, as one line: "21 november / zaterdag". Dates are written out like in a printed
 * programme, never as 21-11, so nobody has to work out what day it is.
 */
const DateLine = ({
	date,
	day,
	className,
}: DateLineProps) => {
	return (
		<p className={classNames('date-line', className)}>
			{date}
			{day && <span className="date-line-day"> / {day}</span>}
		</p>
	);
};

export default DateLine;
