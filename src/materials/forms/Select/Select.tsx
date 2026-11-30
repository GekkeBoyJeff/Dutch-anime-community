'use client';

// Select is a dropdown for choosing one option, with the look of a text field. By default it is a styled list with
// typing to jump, arrow keys and the right screen reader roles; with `isNative` it is the browser's own <select>, which
// works without JavaScript and is easiest on phones. Inside a Field it is labelled automatically; on its own, pass
// ariaLabel.

// 'use client' makes this component also run in the browser: Base UI's select keeps whether the list is open with
// React hooks, which Next.js allows only there.
import { Select as BaseSelect } from '@base-ui/react/select';
import type { ChangeEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { TextInputSize } from '@/materials/forms/TextInput/TextInput';

// One choice in a list of options. Other form components reuse this shape.
export type SelectOption = {
	// The value that is submitted when this option is chosen.
	value: string;
	// The text shown for the option. Defaults to the value.
	label?: string;
	// An icon before the text, in the list and in the field once it is chosen; the browser's own list (isNative) leaves
	// it out. Defaults to none.
	icon?: IconName;
	// Makes this option impossible to choose. Defaults to false.
	disabled?: boolean;
};

// A heading with the options listed under it.
export type SelectOptionGroup = {
	// The heading text.
	label: string;
	// The options under this heading.
	options: SelectOption[];
};

export type SelectProps = {
	// The options, as a flat list or in groups with a heading; defaults to [].
	options?: (SelectOption | SelectOptionGroup)[];
	// Render the browser's own <select> instead of the styled list; good for long lists and phones. Defaults to false.
	isNative?: boolean;
	// default (52 high), small (46 high, the dashboard's forms) or compact (36 high, a narrow panel full of fields), the
	// same as TextInput. Defaults to default.
	size?: TextInputSize;
	// Text shown while nothing is chosen. Defaults to none.
	placeholder?: string;
	// The chosen value when the parent keeps the state.
	value?: string;
	// The value chosen at the start when the component keeps its own state.
	defaultValue?: string;
	// Called with the new value when the choice changes.
	onValueChange?: (value: string | null) => void;
	// The key the value is submitted under in a form.
	name?: string;
	// Blocks interaction and dims the control; defaults to false.
	disabled?: boolean;
	// A value must be chosen before the form can be submitted; defaults to false.
	required?: boolean;
	// Accessible name, needed when there is no visible label.
	ariaLabel?: string;
	// Extra classes on the trigger (or on the <select> in native mode).
	className?: string;
};

// Whether an entry of `options` is a group with a heading rather than a single option. The `item is …` return type
// tells TypeScript which of the two it is after the check.
const isGroup = (item: SelectOption | SelectOptionGroup): item is SelectOptionGroup => {
	return 'options' in item;
};

const getOptionLabel = (option: SelectOption) => {
	return option.label ?? option.value;
};

const Select = ({
	options = [],
	isNative = false,
	size = 'default',
	placeholder,
	value,
	defaultValue,
	onValueChange,
	name,
	disabled,
	required,
	ariaLabel,
	className,
}: SelectProps) => {
	if (isNative) {
		const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
			onValueChange?.(event.target.value);
		};

		return (
			<select
				className={classNames('select', 'is-native', size !== 'default' && `is-${size}`, className)}
				value={value}
				defaultValue={defaultValue}
				onChange={handleChange}
				name={name}
				disabled={disabled}
				required={required}
				aria-label={ariaLabel}
			>
				{/* The placeholder is a disabled option without a value: it shows, but cannot be chosen again. */}
				{placeholder && (
					<option
						value=""
						disabled
					>
						{placeholder}
					</option>
				)}
				{options.map((item) => {
					if (!isGroup(item)) {
						return (
							<option
								key={item.value}
								value={item.value}
								disabled={item.disabled}
							>
								{getOptionLabel(item)}
							</option>
						);
					}

					return (
						<optgroup
							key={item.label}
							label={item.label}
						>
							{item.options.map((option) => (
								<option
									key={option.value}
									value={option.value}
									disabled={option.disabled}
								>
									{getOptionLabel(option)}
								</option>
							))}
						</optgroup>
					);
				})}
			</select>
		);
	}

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
				<Icon
					name={option.icon}
					className="select-option-icon"
				/>
			)}
			<BaseSelect.ItemText className="select-option-label">{getOptionLabel(option)}</BaseSelect.ItemText>
		</BaseSelect.Item>
	);

	// Without this value-to-label map the trigger would show the raw value (say, an id) instead of
	// the option's label.
	const labels: Record<string, string> = {};
	// The icons by value, for the field to show the chosen one's.
	const icons: Record<string, IconName> = {};
	for (const item of options) {
		const itemOptions = isGroup(item) ? item.options : [item];
		for (const option of itemOptions) {
			labels[option.value] = getOptionLabel(option);

			if (option.icon) {
				icons[option.value] = option.icon;
			}
		}
	}

	// With icons, the field draws the chosen option itself: its icon before its label. Without, Base UI shows the label
	// from `items` (and the placeholder while nothing is chosen).
	const renderValue = Object.keys(icons).length === 0
		? undefined
		: (chosen: string | null) => {
			if (chosen === null || !(chosen in labels)) {
				return placeholder;
			}

			return (
				<>
					{icons[chosen] && (
						<Icon
							name={icons[chosen]}
							className="select-value-icon"
						/>
					)}
					{labels[chosen]}
				</>
			);
		};

	return (
		<BaseSelect.Root
			items={labels}
			value={value}
			defaultValue={defaultValue}
			onValueChange={onValueChange}
			name={name}
			disabled={disabled}
			required={required}
		>
			{/* The accessible name goes on the trigger button: Select.Root renders no element of its own. */}
			<BaseSelect.Trigger
				className={classNames('select', size !== 'default' && `is-${size}`, className)}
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

			{/* The portal puts the open list at the end of <body>, so no section around the field can cut it off. Out
			    there it no longer sits in the section's colorset, so the list sets its own: white. */}
			<BaseSelect.Portal>
				<BaseSelect.Positioner
					className="select-positioner"
					sideOffset={6}
				>
					<BaseSelect.Popup
						className={classNames('select-popup', size !== 'default' && `is-${size}`)}
						data-colorset="white"
					>
						{options.map((item) => {
							if (!isGroup(item)) {
								return renderOption(item);
							}

							return (
								<BaseSelect.Group
									key={item.label}
									className="select-option-group"
								>
									<BaseSelect.GroupLabel className="select-option-group-label">{item.label}</BaseSelect.GroupLabel>
									{item.options.map(renderOption)}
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
