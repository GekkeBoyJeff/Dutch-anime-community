'use client';

// 'use client' makes this component also run in the browser: Base UI's checkbox group keeps the ticked values with
// React hooks, which Next.js allows only there.
import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

/**
 * CheckboxGroup is a set of related checkboxes that share one list of ticked values, such as "Which topics interest
 * you?", or a list of rows to act on at once. Each option is a normal Checkbox, so it looks and behaves the same as one
 * on its own. The group needs an accessible name: pass ariaLabel or aria-labelledby.
 */
const CheckboxGroup = ({
	items = [],
	value,
	onValueChange,
	disabled,
	variant = 'default',
	size = 'default',
	controlPosition = 'start',
	columns,
	isDivided = false,
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
}) => {
	// A group of checkboxes has no name of its own; without one a screen reader announces just "group".
	if (process.env.NODE_ENV !== 'production' && !ariaLabel && !ariaLabelledBy) {
		console.warn('CheckboxGroup: provide an accessible name via ariaLabel or aria-labelledby.');
	}

	const renderOption = (option) => (
		<Checkbox
			key={option.value}
			name={option.value}
			value={option.value}
			variant={variant}
			size={size}
			controlPosition={controlPosition}
			disabled={option.disabled}
			label={option.label}
			avatar={option.avatar}
			description={option.description}
			detail={option.detail}
		/>
	);

	return (
		<BaseCheckboxGroup
			className={classNames('checkbox-group', `is-${variant}`, isDivided && 'is-divided', columns && 'is-grid')}
			value={value}
			onValueChange={onValueChange}
			disabled={disabled}
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
		>
			{columns && (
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
			{!columns && items.map(renderOption)}
		</BaseCheckboxGroup>
	);
};

export default CheckboxGroup;
