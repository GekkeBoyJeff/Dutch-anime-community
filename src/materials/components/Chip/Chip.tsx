// Chip is one person or thing in a row of them, such as who stands on a block of the roster, the addresses a mail goes to
// or the filters a list has: a face, an icon or a number, its name, and a cross that takes it out. A row of them wraps.
// A consumer without room for what stands after the name hides it with --chip-sub-display (not set, inline).

import type { ComponentPropsWithRef } from 'react';

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkProps } from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';

// How a chip looks: 'default', white with a line, for a person or an address; 'dark', for a choice that narrows what
// shows (a filter), where a press anywhere on it takes it off.
export type ChipTone = 'default' | 'dark';

// Besides its own props it takes what Base UI hands to a chip in a field (a ref and the keys that walk along the chips).
export type ChipProps = ComponentPropsWithRef<'span'> & {
	// Who or what it is: 'Name', 'Alleen nieuw'.
	value: string;
	// More about it after the name, such as an address; a phone leaves it out. Defaults to none.
	sub?: string;
	// A face at the start (see Avatar). Defaults to none.
	avatar?: AvatarProps;
	// An icon at the start. Defaults to none.
	icon?: IconName;
	// A number or an icon on a coloured square at the start (see IconMark). Defaults to none.
	mark?: IconMarkProps;
	// How it looks (see ChipTone). Defaults to 'default'.
	tone?: ChipTone;
	// Whether it is switched off: crossed out, such as someone who is not thanked after all. Defaults to false.
	isOff?: boolean;
	// Called by the cross at the end, to take it out. Defaults to none: no cross.
	onRemove?: () => void;
};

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
}: ChipProps) => (
	<span
		{...props}
		className={classNames('chip', `is-${tone}`, isOff && 'is-off')}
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
				size="xs"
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
