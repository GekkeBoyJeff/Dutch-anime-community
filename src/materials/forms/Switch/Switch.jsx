'use client';

// 'use client' makes this component also run in the browser: Base UI's switch and useHaptics use React hooks, which
// Next.js allows only there.
import { Switch as BaseSwitch } from '@base-ui/react/switch';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';

/**
 * Switch is an on/off setting as a settings row: the label and a line on what it does on the left, the switch on the
 * right, between two hairlines, as in a list of push settings. It has the switch role for screen readers, and the whole
 * row is the label, so a click anywhere on it flips the switch.
 */
const Switch = ({
	label,
	description,
	checked,
	onCheckedChange,
	disabled,
	size = 'default',
}) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	const handleCheckedChange = (isChecked) => {
		playHaptic();
		onCheckedChange(isChecked);
	};

	return (
		<label className={classNames('switch', size !== 'default' && `is-${size}`, disabled && 'is-disabled')}>
			<span className="switch-text">
				<span className="switch-label">{label}</span>
				{description && (
					<span className="switch-description">{description}</span>
				)}
			</span>
			<BaseSwitch.Root
				checked={checked}
				disabled={disabled}
				className="switch-control"
				onCheckedChange={handleCheckedChange}
			>
				<BaseSwitch.Thumb className="switch-thumb" />
			</BaseSwitch.Root>
		</label>
	);
};

export default Switch;
