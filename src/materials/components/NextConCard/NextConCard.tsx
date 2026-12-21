// NextConCard is the next con DAC goes to in one card: the date, the name, when and where, a few facts as tags from the
// desktop up, and the button.

import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

export type NextConCardProps = {
	// The day of the month: '21'.
	day: string;
	// The month, short: 'nov'.
	month: string;
	// The name, with the word in front: 'Volgende: Dutch Comic Con winter'.
	title: string;
	// When and where: 'Za 21 en zo 22 november · Jaarbeurs Utrecht'.
	sub: string;
	// Short facts as tags, from the desktop up: 'Fan Village, hal 7', 'DAC Meet za 15:00'. Defaults to none.
	tags?: string[];
	// The button: 'Ik ga ook', to the con in the agenda.
	action?: Action;
};

const NextConCard = ({
	day,
	month,
	title,
	sub,
	tags = [],
	action,
}: NextConCardProps) => {
	return (
		<div className="next-con-card">
			<DateTile
				day={day}
				month={month}
				isMonthFirst
			/>
			<div className="next-con-card-text">
				<Title
					value={title}
					size={4}
					element="p"
				/>
				<p className="body is-small next-con-card-sub">{sub}</p>
			</div>
			{tags.length > 0 && (
				<div className="next-con-card-tags">
					{tags.map((tag) => (
						<Tag
							key={tag}
							value={tag}
						/>
					))}
				</div>
			)}
			{action && (
				<Button
					value={action.value}
					url={action.url}
					target={action.target}
					variant={action.variant}
					icon={action.icon}
				/>
			)}
		</div>
	);
};

export default NextConCard;
