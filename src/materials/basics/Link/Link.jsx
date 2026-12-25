import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { LinkProps } from '@/types/shapes';

/**
 * Link is a text link in medium weight, with no line until you hover or focus it. Inside a sentence it takes the size
 * of the text around it; with an icon it stands on its own at body size. Without a url it stands there greyed out and
 * disabled: where it goes is not known yet. For an action use Button.
 */
const Link = ({
	value,
	url,
	disabled = false,
	icon,
	iconPosition = 'end',
	className,
	...rest
}: LinkProps) => {
	if (!icon) {
		return (
			<Interactive
				className={classNames('link', className)}
				value={value}
				url={url}
				disabled={disabled || !url}
				{...rest}
			/>
		);
	}

	return (
		<Interactive
			className={classNames('link', 'has-icon', className)}
			url={url}
			disabled={disabled || !url}
			{...rest}
		>
			{iconPosition === 'start' && <Icon name={icon} />}
			<span className="link-text">{value}</span>
			{iconPosition === 'end' && <Icon name={icon} />}
		</Interactive>
	);
};

export default Link;
