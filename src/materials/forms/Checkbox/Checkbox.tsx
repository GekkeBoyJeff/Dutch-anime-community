'use client';

// Checkbox is a single tick-box, with or without a label beside it. It has the checkbox role for screen readers
// (including the "mixed" state) and a hidden <input>, so it submits with a normal form. With a label the whole label
// or row is clickable, and a member's face may stand between the box and the label; without one it is just the box,
// for a cell in a table, so pass ariaLabel.
// A consumer can change the label alone, not its description: --checkbox-label-color and --checkbox-label-decoration
// (such as line-through for something already done); not set, the label has the text colour and no line.

// 'use client' makes this component also run in the browser: Base UI's checkbox and useHaptics use React hooks, which
// Next.js allows only there.
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';

// How a checkbox with a label looks:
// default: the box with its label beside it, and an optional detail such as a count at the end, small and grey.
// row: a selectable row in a list, for doing many at once (paying out several declarations): the box, a title
// with a line under it, and an optional detail such as an amount at the end. A row that cannot be selected is
// disabled and says why in its line ("Je eigen declaratie. Iemand anders betaalt hem uit.").
// card: an option card, one of a few choices to tick ("Wat heb je gedaan?"): the box and its label in a card with a line
// around it, a firm ink line once it is ticked, like RadioGroup's card. The whole card can be tapped.
export type CheckboxVariant = 'default' | 'row' | 'card';

// How large a checkbox with a label is: default, or small for a dense popup such as the Filter of a list, with smaller
// type and less room around a row.
export type CheckboxSize = 'default' | 'small';

// On which side of its label the box of a card stands: before it, or at the end of the card, where the label and a face
// come first, such as who to plan in a block.
export type CheckboxBoxPosition = 'start' | 'end';

export type CheckboxProps = {
	// The key the checkbox is submitted under in a form; a CheckboxGroup passes it. Defaults to none.
	name?: string;
	// Whether it is ticked; left out inside a CheckboxGroup, which keeps the ticked values itself.
	checked?: boolean;
	// Called with the new ticked state when it is toggled; defaults to none (a locked box).
	onCheckedChange?: (checked: boolean) => void;
	// Shows a dash: neither ticked nor unticked, e.g. for "select all" when only some are selected. Defaults to false.
	indeterminate?: boolean;
	// Shows a lock and keeps the box as it is: it belongs to someone else, or the roster is fixed. Ticked or not,
	// it still shows which. Defaults to false.
	isLocked?: boolean;
	// The value submitted when ticked; a CheckboxGroup passes it. Defaults to "on".
	value?: string;
	// Blocks interaction and dims the box; defaults to false.
	disabled?: boolean;
	// The look of a checkbox with a label (see CheckboxVariant). Defaults to default.
	variant?: CheckboxVariant;
	// How large a checkbox with a label is (see CheckboxSize). Defaults to default.
	size?: CheckboxSize;
	// On which side of its label the box of a card stands (see CheckboxBoxPosition). Defaults to start.
	boxPosition?: CheckboxBoxPosition;
	// The text beside the box; leave it out for just the box. Defaults to none.
	label?: string;
	// A member's face before the label, such as one of the people to choose. Defaults to none.
	avatar?: AvatarProps;
	// A line under the label; on a disabled row, why it cannot be selected. Defaults to none.
	description?: string;
	// A short text at the end, such as an amount ("€ 18,40") or how many rows a filter matches; defaults to none.
	detail?: string;
	// Accessible name, needed when there is no visible label. Defaults to none.
	ariaLabel?: string;
	// Extra classes on the root element: the label, or the box when there is no label.
	className?: string;
};

const Checkbox = ({
	name,
	checked,
	onCheckedChange,
	indeterminate,
	isLocked = false,
	value,
	disabled,
	variant = 'default',
	size = 'default',
	boxPosition = 'start',
	label,
	avatar,
	description,
	detail,
	ariaLabel,
	className,
}: CheckboxProps) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	const handleCheckedChange = (isChecked: boolean) => {
		playHaptic();
		onCheckedChange?.(isChecked);
	};

	// The box is used both on its own and inside a label or row, so it is built once here.
	const box = (
		<BaseCheckbox.Root
			name={name}
			checked={checked}
			indeterminate={indeterminate}
			value={value}
			readOnly={isLocked}
			disabled={disabled}
			className={classNames('checkbox', isLocked && 'is-locked', !label && className)}
			aria-label={ariaLabel}
			onCheckedChange={handleCheckedChange}
		>
			{isLocked && (
				<Icon name="lock" />
			)}
			{!isLocked && (
				<BaseCheckbox.Indicator
					// Kept in the box while it is empty, both marks hidden, so a mark fades in and out instead of popping.
					keepMounted
					className="checkbox-indicator"
				>
					<Icon
						name="check"
						className="checkbox-tick"
					/>
					<Icon
						name="minus"
						className="checkbox-dash"
					/>
				</BaseCheckbox.Indicator>
			)}
		</BaseCheckbox.Root>
	);

	if (!label) {
		return box;
	}

	return (
		<label
			className={classNames(
				'checkbox-field',
				`is-${variant}`,
				size !== 'default' && `is-${size}`,
				boxPosition === 'end' && 'is-box-last',
				isLocked && 'is-locked',
				detail && 'has-detail',
				className,
			)}
		>
			{box}
			{avatar && (
				<Avatar
					src={avatar.src}
					name={avatar.name}
					alt={avatar.alt}
					size={24}
				/>
			)}
			<span className="checkbox-text">
				<span className="checkbox-label">{label}</span>
				{description && (
					<span className="checkbox-description">{description}</span>
				)}
			</span>
			{detail && (
				<span className="checkbox-detail">{detail}</span>
			)}
		</label>
	);
};

export default Checkbox;
