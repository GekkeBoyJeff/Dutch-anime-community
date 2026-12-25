import Actions from '@/materials/basics/Actions/Actions';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

/**
 * NextConCard is the next con DAC goes to in one card: the date, the name, when and where, a few facts as tags from the
 * desktop up, and the button.
 */
const NextConCard = ({
	day,
	month,
	title,
	sub,
	tags = [],
	action,
}) => {
	return (
		<div className="next-con-card">
			<DateTile
				day={day}
				month={month}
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
			{action && <Actions actions={[action]} />}
		</div>
	);
};

export default NextConCard;
