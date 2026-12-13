'use client';

// Select is a dropdown for choosing one option, with the look of a text field: a styled list with typing to jump,
// arrow keys and the right screen reader roles. Inside a Field it is labelled automatically; on its own, pass ariaLabel.

// 'use client' makes this component also run in the browser: Base UI's select keeps whether the list is open with
// React hooks, which Next.js allows only there.
import { Select as BaseSelect } from '@base-ui/react/select';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { TextInputSize } from '@/materials/forms/TextInput/TextInput';

// One choice in a Select's list. Other form components reuse this shape.
export type SelectOption = {
	// The value that is submitted when this option is chosen.
	value: string;
	// The text shown for the option. Defaults to the value.
	label?: string;
	// An icon before the text, in the list and in the field once it is chosen. Defaults to none.
	icon?: IconName;
	// Makes this option impossible to choose. Defaults to false.
	disabled?: boolean;
};

// A heading with its choices listed under it.
export type SelectOptionGroup = {
	// The heading text.
	label: string;
	// The choices under this heading.
	items: SelectOption[];
};

export type SelectProps = {
	// The choices, as a flat list or in groups with a heading; defaults to [].
	items?: (SelectOption | SelectOptionGroup)[];
	// default (52 high), small (46 high, the dashboard's forms) or compact (36 high, a narrow panel full of fields), the
	// same as TextInput. Defaults to default.
	size?: TextInputSize;
	// How the select looks: field (the box of a text field) or chip (a cream chip without a line, the chosen option
	// heavier with the arrow right after it, 36 high from the tablet width up and 44 below it, where a thumb needs that:
	// a choice above a list, such as the mailbox on "Berichten › Mail"; it takes no size). Defaults to field.
	variant?: 'field' | 'chip';
	// Text shown while nothing is chosen. Defaults to none.
	placeholder?: string;
	// The chosen value, or null while nothing is chosen.
	value: string | null;
	// Called with the new value when the choice changes.
	onValueChange: (value: string | null) => void;
	// The key the value is submitted under in a form.
	name?: string;
	// Blocks interaction and dims the control; defaults to false.
	disabled?: boolean;
	// A value must be chosen before the form can be submitted; defaults to false.
	required?: boolean;
	// Accessible name, needed when there is no visible label.
	ariaLabel?: string;
	// Extra classes on the trigger.
	className?: string;
};

// Whether an entry of `items` is a group with a heading rather than a single option. The `item is …` return type
// tells TypeScript which of the two it is after the check.
const isGroup = (item: SelectOption | SelectOptionGroup): item is SelectOptionGroup => {
	return 'items' in item;
};

const getOptionLabel = (option: SelectOption) => {
	return option.label ?? option.value;
};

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
	className,
}: SelectProps) => {
	const renderOption = (option: SelectOption) => (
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
	const labels: Record<string, string> = {};
	// The icons by value, for the field to show the chosen one's.
	const icons: Record<string, IconName> = {};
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
		: (chosen: string | null) => {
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
				className={classNames('select', size !== 'default' && `is-${size}`, variant !== 'field' && `is-${variant}`, className)}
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
