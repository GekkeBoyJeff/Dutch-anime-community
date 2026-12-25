import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarStackProps } from '@/types/shapes';

/**
 * AvatarStack is a few overlapping faces and a line about them: who else is going to an event (it shows a newcomer that
 * they will not be alone), or who was just counted at the stand; only the faces where the words beside it say who they
 * are. Each face lies over the one before it, and after them how many more there are, when the faces are not all.
 */
const AvatarStack = ({
	items = [],
	moreCount = 0,
	value,
	size = 32,
}: AvatarStackProps) => {
	return (
		<span className={classNames('avatar-stack', `is-${size}`)}>
			{items.length > 0 && (
				<span
					className="avatar-stack-faces"
					aria-hidden="true"
				>
					{items.map((person, index) => (
						<Avatar
							// The faces have no id of their own and never change order.
							key={index}
							src={person.src}
							size={size}
						/>
					))}
					{moreCount > 0 && <span className="avatar-stack-more">+{moreCount}</span>}
				</span>
			)}
			{value && <span className="avatar-stack-text">{value}</span>}
		</span>
	);
};

export default AvatarStack;
