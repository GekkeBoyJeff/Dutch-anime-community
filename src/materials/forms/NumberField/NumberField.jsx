'use client';

// 'use client' makes this component also run in the browser: Base UI's number field and useHaptics use React hooks,
// which Next.js allows only there.
import { NumberField as BaseNumberField } from '@base-ui/react/number-field';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { TextInputSize } from '@/materials/forms/TextInput/TextInput';

export type NumberFieldProps = {
	// The value; null means empty.
	value: number | null;
	// Called on every change with the new value (null when cleared).
	onValueChange: (value: number | null) => void;
	// The smallest allowed value; defaults to no limit.
	min?: number;
	// The largest allowed value; defaults to no limit.
	max?: number;
	// How much the buttons and arrow keys change the value; defaults to 1.
	step?: number;
	// Shows the number as an amount in euros ("€ 12,50"). An amount is typed, so it gets no − and + buttons. Defaults
	// to false.
	isMoney?: boolean;
	// Blocks interaction and dims the control; defaults to false.
	disabled?: boolean;
	// Shows the value but does not let it change; defaults to false.
	readOnly?: boolean;
	// How tall it is: default, small or compact, the same as TextInput (see TextInputSize), or large for an amount that
	// stands out, with its number as large as a title. Defaults to default.
	size?: TextInputSize | 'large';
};

// How an amount in euros is shown and read back.
const MONEY_FORMAT: Intl.NumberFormatOptions = {
	style: 'currency',
	currency: 'EUR',
};

// A count has no decimals: Base UI rounds a typed "2,5" when the field loses focus.
const COUNT_FORMAT: Intl.NumberFormatOptions = {
	maximumFractionDigits: 0,
};

/**
 * NumberField is a number input with − and + buttons, for a count (places, people, seconds: always a whole number), or
 * an amount in euros. It shows and reads the number the Dutch way ("7,50"), steps with the arrow keys, repeats while a
 * button is held down, and keeps the value between min and max. Put it in a Field, so the Field's label, hint and error
 * are tied to the input for screen readers.
 */
const NumberField = ({
	value,
	onValueChange,
	min,
	max,
	step = 1,
	isMoney = false,
	disabled,
	readOnly,
	size = 'default',
}: NumberFieldProps) => {
	// playHaptic() gives a short vibration on a phone, the same feedback every control gives when it is used.
	const { playHaptic } = useHaptics();

	// A count reaches the page as a whole number while it is typed too, so a dialog closed before the field loses focus
	// never keeps a decimal.
	const handleValueChange = (next: number | null) => {
		playHaptic();

		if (next === null || isMoney) {
			onValueChange(next);
			return;
		}

		onValueChange(Math.round(next));
	};

	return (
		<BaseNumberField.Root
			className={classNames('number-field', size !== 'default' && `is-${size}`)}
			value={value}
			onValueChange={handleValueChange}
			min={min}
			max={max}
			step={step}
			format={isMoney ? MONEY_FORMAT : COUNT_FORMAT}
			locale="nl-NL"
			disabled={disabled}
			readOnly={readOnly}
		>
			<BaseNumberField.Group className={classNames('number-field-group', isMoney && 'is-money')}>
				{!isMoney && (
					<BaseNumberField.Decrement
						className="number-field-step"
						aria-label="Minder"
					>
						<Icon name="minus" />
					</BaseNumberField.Decrement>
				)}
				<BaseNumberField.Input className="number-field-input" />
				{!isMoney && (
					<BaseNumberField.Increment
						className="number-field-step"
						aria-label="Meer"
					>
						<Icon name="plus" />
					</BaseNumberField.Increment>
				)}
			</BaseNumberField.Group>
		</BaseNumberField.Root>
	);
};

export default NumberField;
