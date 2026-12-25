import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

/**
 * IconMark is one icon or number on a tint of its own, in a circle or a rounded square, beside or above the words it
 * stands for, such as a fact in a row, a kind beside its name, or an empty space that waits for a choice. Every such
 * square is this one. A consumer that puts the default tint on a surface of the same colour sets another with
 * --icon-mark-background (not set, the tag colour); one whose kinds have colours of their own (BlockIcon) also sets
 * --icon-mark-color (not set, the colour of the text).
 */
const IconMark = ({
	icon,
	value,
	size = 40,
	tone = 'default',
	shape = 'circle',
}) => (
	<span
		className={classNames('icon-mark', `is-${size}`, `is-${tone}`, `is-${shape}`, !icon && 'has-value')}
		data-colorset={tone === 'dark' ? 'dark' : undefined}
	>
		{icon ? <Icon name={icon} /> : value}
	</span>
);

export default IconMark;
