import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';

/**
 * Chip is one person or thing in a row of them, such as who stands on a block of the roster, the addresses a mail goes
 * to or the filters a list has: a face, an icon or a number, its name, and a cross that takes it out. A row of them
 * wraps.
 */
const Chip = ({
	value,
	sub,
	avatar,
	icon,
	mark,
	tone = 'default',
	isOff = false,
	onRemove,
	...props
}) => (
	<span
		{...props}
		className={classNames(
			'chip',
			`is-${tone}`,
			isOff && 'is-off',
			avatar && 'has-avatar',
			mark && 'has-mark',
			onRemove && 'is-removable',
		)}
	>
		{avatar && (
			<Avatar
				{...avatar}
				size={24}
			/>
		)}
		{icon && <Icon name={icon} />}
		{mark && (
			<IconMark
				{...mark}
				size={24}
			/>
		)}
		<span className="chip-value">{value}</span>
		{sub && <span className="chip-sub">{sub}</span>}
		{onRemove && (
			<Interactive
				icon="close"
				value={`${value} weghalen`}
				onClick={onRemove}
			/>
		)}
	</span>
);

export default Chip;
