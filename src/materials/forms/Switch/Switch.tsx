'use client';

// 'use client' makes this component also run in the browser: Base UI's switch and useHaptics use React hooks, which
// Next.js allows only there.
import { Switch as BaseSwitch } from '@base-ui/react/switch';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';

// How big the row is: default (a settings row between two hairlines) or compact (smaller type and switch, without the
// hairlines, for a narrow panel full of fields such as the page editor's).
export type SwitchSize = 'default' | 'compact';

export type SwitchProps = {
	// What the switch turns on, e.g. "Enquêtes".
	label: string;
	// A line under the label on what it does, e.g. "Als er een nieuwe voor je klaarstaat"; defaults to none.
	description?: string;
	// Whether it is on.
	checked: boolean;
	// Called with the new state when the switch flips.
	onCheckedChange: (checked: boolean) => void;
	// Blocks interaction and dims the switch; defaults to false.
	disabled?: boolean;
	// How big the row is (see SwitchSize). Defaults to default.
	size?: SwitchSize;
	// Extra classes on the root element.
	className?: string;
};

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
	className,
}: SwitchProps) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	const handleCheckedChange = (isChecked: boolean) => {
		playHaptic();
		onCheckedChange(isChecked);
	};

	return (
		<label className={classNames('switch', size !== 'default' && `is-${size}`, disabled && 'is-disabled', className)}>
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
