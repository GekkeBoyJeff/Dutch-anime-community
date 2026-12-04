// AvatarStack shows who else is going to an event: a few overlapping faces and a sentence that names the first ones
// and counts the rest. It shows a newcomer that they will not be alone. Each face lies over the one before it.
// A consumer that wants the sentence in medium weight sets --avatar-stack-text-weight (not set, regular). The faces are
// Avatars, so --avatar-ring set on the stack reaches each of them.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';

export type AvatarStackProps = {
	// The first few faces, each a member's photo or Amelia without one (see AvatarProps), in the order they signed
	// up. Five is what fits beside the sentence. Defaults to none.
	items?: AvatarProps[];
	// The sentence beside the faces, written out in full: 'Name Surname, Name Surname en 22 anderen gaan'.
	value: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const AvatarStack = ({
	items = [],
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
				</span>
			)}
			<p className="avatar-stack-text">{value}</p>
		</div>
	);
};

export default AvatarStack;
