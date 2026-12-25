'use client';

// 'use client' makes this component also run in the browser: Base UI's select keeps whether the list is open with
// React hooks, which Next.js allows only there.
import { Select as BaseSelect } from '@base-ui/react/select';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

// Whether an entry of `items` is a group with a heading rather than a single option.
const isGroup = (item) => {
	return 'items' in item;
};

const getOptionLabel = (option) => {
	return option.label ?? option.value;
};

/**
 * Select is a dropdown for choosing one option, with the look of a text field: a styled list with typing to jump,
 * arrow keys and the right screen reader roles. Inside a Field it is labelled automatically; on its own, pass
 * ariaLabel.
 */
const Select = ({
	items = [],
	size = 'default',
	variant = 'field',
	placeholder,
	value,
	onValueChange,
	name,
	disabled,
	required,
	ariaLabel,
}) => {
	const renderOption = (option) => (
		<BaseSelect.Item
			key={option.value}
			value={option.value}
			disabled={option.disabled}
			className="select-option"
		>
			<BaseSelect.ItemIndicator
				className="select-option-indicator"
				keepMounted
			>
				<span
					className="select-check"
					aria-hidden="true"
				/>
			</BaseSelect.ItemIndicator>
			{option.icon && (
				<Icon name={option.icon} />
			)}
			<BaseSelect.ItemText className="select-option-label">{getOptionLabel(option)}</BaseSelect.ItemText>
		</BaseSelect.Item>
	);

	// Without this value-to-label map the trigger would show the raw value (say, an id) instead of
	// the option's label.
	const labels = {};
	// The icons by value, for the field to show the chosen one's.
	const icons = {};
	for (const item of items) {
		const choices = isGroup(item) ? item.items : [item];
		for (const option of choices) {
			labels[option.value] = getOptionLabel(option);

			if (option.icon) {
				icons[option.value] = option.icon;
			}
		}
	}

	// With icons, the field draws the chosen option itself: its icon before its label. Without, Base UI shows the label
	// from `labels` (and the placeholder while nothing is chosen).
	const renderValue = Object.keys(icons).length === 0
		? undefined
		: (chosen) => {
			if (chosen === null || !(chosen in labels)) {
				return placeholder;
			}

			return (
				<>
					{icons[chosen] && (
						<Icon name={icons[chosen]} />
					)}
					{labels[chosen]}
				</>
			);
		};

	return (
		<BaseSelect.Root
			items={labels}
			value={value}
			onValueChange={onValueChange}
			name={name}
			disabled={disabled}
			required={required}
		>
			<BaseSelect.Trigger
				className={classNames('select', size !== 'default' && `is-${size}`, variant !== 'field' && `is-${variant}`)}
				aria-label={ariaLabel}
			>
				<BaseSelect.Value
					className="select-value"
					placeholder={placeholder}
				>
					{renderValue}
				</BaseSelect.Value>
				<BaseSelect.Icon className="select-trigger-icon">
					<Icon name="chevron-down" />
				</BaseSelect.Icon>
			</BaseSelect.Trigger>

			<BaseSelect.Portal>
				<BaseSelect.Positioner
					className="select-positioner"
					sideOffset={6}
				>
					<BaseSelect.Popup
						className={classNames('select-popup', size !== 'default' && `is-${size}`)}
						data-colorset="white"
					>
						{items.map((item) => {
							if (!isGroup(item)) {
								return renderOption(item);
							}

							return (
								<BaseSelect.Group
									key={item.label}
									className="select-option-group"
								>
									<BaseSelect.GroupLabel className="select-option-group-label">{item.label}</BaseSelect.GroupLabel>
									{item.items.map(renderOption)}
								</BaseSelect.Group>
							);
						})}
					</BaseSelect.Popup>
				</BaseSelect.Positioner>
			</BaseSelect.Portal>
		</BaseSelect.Root>
	);
};

export default Select;
