'use client';

// 'use client' makes this component also run in the browser: Base UI's checkbox and useHaptics use React hooks, which
// Next.js allows only there.
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';

/**
 * Checkbox is a single tick-box, with or without a label beside it. It has the checkbox role for screen readers
 * (including the "mixed" state) and a hidden `<input>`, so it submits with a normal form. With a label the whole label
 * or row is clickable, and a member's face may stand between the box and the label; without one it is just the box,
 * for a cell in a table, so pass ariaLabel.
 * A consumer can change the label alone, not its description: --checkbox-label-color and --checkbox-label-decoration
 * (such as line-through for something already done); not set, the label has the text colour and no line.
 */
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
	controlPosition = 'start',
	label,
	avatar,
	description,
	detail,
	ariaLabel,
}) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	const handleCheckedChange = (isChecked) => {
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
			className={classNames('checkbox', isLocked && 'is-locked')}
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
				controlPosition === 'end' && 'is-control-end',
				isLocked && 'is-locked',
				detail && 'has-detail',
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
