import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import { formatTimeSpan } from '@/lib/formatDates';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';
import { findShiftCompany, formatShiftCompany } from '@/modules/events/lib/formatShiftCompany';

export type ShiftCardProps = {
	// The con, for who stands in the shift.
	edition: LoadedConEdition;
	// The viewer's shift.
	shift: OwnShift;
	// What it says above the times: "Jouw shift · over 29 minuten".
	label: string;
	// The times. Defaults to those of the shift; a day with a break in it passes both parts.
	value?: string;
	// Where, or which day, under the times.
	text: string;
	// Whether the shift is over: then the card is light instead of yellow. Defaults to false.
	isDone?: boolean;
	// What belongs to this shift: whether the viewer is later, or what goes home.
	children?: ReactNode;
};

/**
 * ShiftCard shows one shift of the viewer on a con day: a label, its times, where it is and who stands with them, and
 * under it what belongs to that shift. Light yellow for the shift that is on or still to come, the dashboard's light
 * surface once it is over. Start shows it on a con day, for the shift that is on or next and for the one that is done
 * (DoneShiftCard).
 */
const ShiftCard = ({
	edition,
	shift,
	label,
	value = formatTimeSpan(shift.startsAt, shift.endsAt),
	text,
	isDone = false,
	children,
}: ShiftCardProps) => {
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
