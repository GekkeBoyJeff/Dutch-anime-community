import { classNames } from '@/lib/classNames';
import { formatTimeSpan } from '@/lib/formatDates';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import { findShiftCompany, formatShiftCompany } from '@/modules/events/lib/formatShiftCompany';

/**
 * ShiftCard shows one shift of the viewer on a con day: a label, its times, where it is and who stands with them, and
 * under it what belongs to that shift. Light yellow for the shift that is on or still to come, the dashboard's light
 * surface once it is over. Start shows it on a con day, for the shift that is on or next and for the one that is done
 * (DoneShiftCard).
 */
const ShiftCard = ({
	// The con, for who stands in the shift.
	edition,
	// The viewer's shift.
	shift,
	// What it says above the times: "Jouw shift · over 29 minuten".
	label,
	// The times. Defaults to those of the shift; a day with a break in it passes both parts.
	value = formatTimeSpan(shift.startsAt, shift.endsAt),
	// Where, or which day, under the times.
	text,
	// Whether the shift is over: then the card is light instead of yellow. Defaults to false.
	isDone = false,
	// What belongs to this shift: whether the viewer is later, or what goes home.
	children,
}) => {
	const company = findShiftCompany(edition, shift);
	const companyText = formatShiftCompany(company, shift, isDone);

	return (
		<section
			className={classNames('shift-card', isDone && 'is-done')}
			data-colorset={isDone ? 'light' : 'primary'}
		>
			<p className="body is-small shift-card-label">{label}</p>
			<Title
				value={value}
				size={1}
				element="p"
			/>
			<p className="body is-small shift-card-text">{text}</p>
			{companyText && (
				<AvatarStack
					items={company.map((item) => ({ src: item.person.avatarUrl }))}
					value={companyText}
				/>
			)}
			{children}
		</section>
	);
};

export default ShiftCard;
