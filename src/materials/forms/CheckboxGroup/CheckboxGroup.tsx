'use client';

// CheckboxGroup is a set of related checkboxes that share one list of ticked values, such as "Which topics interest
// you?", or a list of rows to act on at once. Each option is a normal Checkbox, so it looks and behaves the same as one
// on its own. The group needs an accessible name: pass ariaLabel or aria-labelledby.

// 'use client' makes this component also run in the browser: Base UI's checkbox group keeps the ticked values with
// React hooks, which Next.js allows only there.
import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';

import { classNames } from '@/lib/classNames';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import type { CheckboxBoxPosition, CheckboxSize, CheckboxVariant } from '@/materials/forms/Checkbox/Checkbox';
import type { SelectOption } from '@/materials/forms/Select/Select';

// One checkbox in the group. Its value is added to the ticked list when the box is ticked.
export type CheckboxOption = SelectOption & {
	// A line under the label; on a disabled row, why it cannot be selected. Defaults to none.
	description?: string;
	// A short text at the end, such as an amount or how many rows a filter matches. Defaults to none.
	detail?: string;
	// A member's face between the box and the label, when the options are people. Defaults to none.
	avatar?: AvatarProps;
};

export type CheckboxGroupProps = {
	// The checkboxes to show; defaults to [].
	items?: CheckboxOption[];
	// The values of the ticked checkboxes; an empty list when none is ticked.
	value: string[];
	// Called with the new list of ticked values.
	onValueChange: (value: string[]) => void;
	// Disables every checkbox in the group; defaults to false.
	disabled?: boolean;
	// The look of every checkbox: boxes with a label, or selectable rows (see CheckboxVariant). Defaults to default.
	variant?: CheckboxVariant;
	// How large every checkbox is (see CheckboxSize). Defaults to default.
	size?: CheckboxSize;
	// On which side of its label the box of every card stands (see CheckboxBoxPosition). Defaults to start.
	boxPosition?: CheckboxBoxPosition;
	// Puts cards side by side, two in a row at every width, such as what DAC does at a con. Defaults to false: one under
	// the other.
	isSideBySide?: boolean;
	// Draws a line above, between and below the checkboxes, so they read as one list of rows. Defaults to false.
	isDivided?: boolean;
	// Accessible name for the group; use this or aria-labelledby.
	ariaLabel?: string;
	// The id of a visible heading that names the group; use this or ariaLabel.
	'aria-labelledby'?: string;
	// Extra classes on the root element.
	className?: string;
};

const CheckboxGroup = ({
	items = [],
	value,
	onValueChange,
	disabled,
	variant = 'default',
	size = 'default',
	boxPosition = 'start',
	isSideBySide = false,
	isDivided = false,
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
	className,
}: CheckboxGroupProps) => {
	// A group of checkboxes has no name of its own; without one a screen reader announces just "group".
	if (process.env.NODE_ENV !== 'production' && !ariaLabel && !ariaLabelledBy) {
		console.warn('CheckboxGroup: provide an accessible name via ariaLabel or aria-labelledby.');
	}

	const renderOption = (option: CheckboxOption) => (
		<Checkbox
			key={option.value}
			name={option.value}
			value={option.value}
			variant={variant}
			size={size}
			boxPosition={boxPosition}
			disabled={option.disabled}
			label={option.label}
			avatar={option.avatar}
			description={option.description}
			detail={option.detail}
		/>
	);

	return (
		<BaseCheckboxGroup
			className={classNames('checkbox-group', `is-${variant}`, isDivided && 'is-divided', isSideBySide && 'is-side-by-side', className)}
			value={value}
			onValueChange={onValueChange}
			disabled={disabled}
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
		>
			{isSideBySide && (
				<Columns>
					{items.map((option) => (
						<Column
							key={option.value}
							span={6}
						>
							{renderOption(option)}
						</Column>
					))}
				</Columns>
			)}
			{!isSideBySide && items.map(renderOption)}
		</BaseCheckboxGroup>
	);
};

export default CheckboxGroup;
