'use client';

// CheckboxGroup is a set of related checkboxes that share one list of ticked values, such as "Which topics interest
// you?", or a list of rows to act on at once. Each option is a normal Checkbox, so it looks and behaves the same as one
// on its own. The group needs an accessible name: pass ariaLabel or aria-labelledby.

// 'use client' makes this component also run in the browser: Base UI's checkbox group keeps the ticked values with
// React hooks, which Next.js allows only there.
import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import type { Ref } from 'react';

import { classNames } from '@/lib/classNames';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import type { CheckboxVariant } from '@/materials/forms/Checkbox/Checkbox';
import type { SelectOption } from '@/materials/forms/Select/Select';

// One checkbox in the group. Its value is added to the ticked list when the box is ticked.
export type CheckboxOption = SelectOption & {
	// A line under the label; on a disabled row, why it cannot be selected. Defaults to none.
	description?: string;
	// A short text at the end of a row, such as an amount. Defaults to none.
	detail?: string;
};

export type CheckboxGroupProps = {
	// The checkboxes to show; defaults to [].
	options?: CheckboxOption[];
	// The ticked values, when the parent keeps the state.
	value?: string[];
	// The values ticked at the start, when the group keeps its own state.
	defaultValue?: string[];
	// Called with the new list of ticked values.
	onValueChange?: (value: string[]) => void;
	// Disables every checkbox in the group; defaults to false.
	disabled?: boolean;
	// The look of every checkbox: boxes with a label, or selectable rows (see CheckboxVariant). Defaults to default.
	variant?: CheckboxVariant;
	// Accessible name for the group; use this or aria-labelledby.
	ariaLabel?: string;
	// The id of a visible heading that names the group; use this or ariaLabel.
	'aria-labelledby'?: string;
	// Extra classes on the root element.
	className?: string;
	// Ref to the root element. In React 19 a ref is a plain prop, so no forwardRef is needed.
	ref?: Ref<HTMLDivElement>;
};

const CheckboxGroup = ({
	options = [],
	value,
	defaultValue,
	onValueChange,
	disabled,
	variant = 'default',
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
	className,
	ref,
}: CheckboxGroupProps) => {
	// A group of checkboxes has no name of its own; without one a screen reader announces just "group".
	if (process.env.NODE_ENV !== 'production' && !ariaLabel && !ariaLabelledBy) {
		console.warn('CheckboxGroup: provide an accessible name via ariaLabel or aria-labelledby.');
	}

	return (
		<BaseCheckboxGroup
			ref={ref}
			className={classNames('checkbox-group', `is-${variant}`, className)}
			value={value}
			defaultValue={defaultValue}
			onValueChange={onValueChange}
			disabled={disabled}
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
		>
			{options.map((option) => (
				<Checkbox
					key={option.value}
					name={option.value}
					value={option.value}
					variant={variant}
					disabled={option.disabled}
					label={option.label}
					description={option.description}
					detail={option.detail}
				/>
			))}
		</BaseCheckboxGroup>
	);
};

export default CheckboxGroup;
