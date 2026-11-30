// Link is a text link in medium weight, with no line until you hover or focus it. Inside a sentence it takes the size
// of the text around it; with an icon it stands on its own at body size. For an action use Button.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { InteractiveProps } from '@/materials/basics/Interactive/Interactive';

// A Link takes everything a clickable thing takes (target, disabled, onClick, …), but text and url are required.
export type LinkProps = InteractiveProps & {
	// The visible text.
	value: string;
	// Where the link goes.
	url: string;
	// An icon beside the text: an arrow after a link that leads on to more ("Hele agenda →"), or a calendar before
	// "In je agenda". Defaults to none.
	icon?: IconName;
	// Where the icon goes: start (before the text) or end. Defaults to end.
	iconPosition?: 'start' | 'end';
};

const Link = ({
	value,
	icon,
	iconPosition = 'end',
	className,
	...rest
}: LinkProps) => {
	if (!icon) {
		return (
			<Interactive
				className={classNames('link', className)}
				{...rest}
			>
				{value}
			</Interactive>
		);
	}

	return (
		<Interactive
			className={classNames('link', 'has-icon', className)}
			{...rest}
		>
			{iconPosition === 'start' && <Icon name={icon} />}
			<span className="link-text">{value}</span>
			{iconPosition === 'end' && <Icon name={icon} />}
		</Interactive>
	);
};

export default Link;
