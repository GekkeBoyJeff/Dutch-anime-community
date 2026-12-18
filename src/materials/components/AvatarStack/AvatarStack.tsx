// AvatarStack is a few overlapping faces and a line about them: who else is going to an event (it shows a newcomer that
// they will not be alone), or who was just counted at the stand. Each face lies over the one before it, and after them
// how many more there are, when the faces are not all.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';

export type AvatarStackProps = {
	// The first few faces, each a member's photo or Amelia without one (see AvatarProps), in the order they signed
	// up. Five is what fits beside the sentence. Defaults to none.
	items?: AvatarProps[];
	// How many more there are than the faces show, as "+20" after them. Defaults to none.
	moreCount?: number;
	// The sentence beside the faces, written out in full: 'Name Surname, Name Surname en 22 anderen gaan'.
	value: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const AvatarStack = ({
	items = [],
	moreCount = 0,
	value,
	className,
}: AvatarStackProps) => {
	return (
		<div className={classNames('avatar-stack', className)}>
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
							size={32}
						/>
					))}
					{moreCount > 0 && <span className="avatar-stack-more">+{moreCount}</span>}
				</span>
			)}
			<p className="avatar-stack-text">{value}</p>
		</div>
	);
};

export default AvatarStack;
