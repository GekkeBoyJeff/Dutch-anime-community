'use client';

// Combobox is a field for choosing one option from a long list, such as a province: typing in it narrows the list
// under it to the options whose label holds what was typed. It has the look of a text field and Select's list, with the
// right screen reader roles and the arrow keys; a list short enough to scan without typing is a Select.

// 'use client' makes this component also run in the browser: Base UI's combobox keeps what was typed and whether the
// list is open with React hooks, which Next.js allows only there.
import { Combobox as BaseCombobox } from '@base-ui/react/combobox';

import Icon from '@/materials/basics/Icon/Icon';
import type { SelectOption } from '@/materials/forms/Select/Select';

// An option as the list shows it, with its label: Base UI shows and searches the label of an object of this shape.
type ComboboxOption = {
	value: string;
	label: string;
	disabled?: boolean;
};

export type ComboboxProps = {
	// The options, in the order the list shows them.
	items: SelectOption[];
	// The value of the chosen option, or null while nothing is chosen.
	value: string | null;
	// Called with the value of the option that was chosen.
	onValueChange: (value: string) => void;
	// Text in the field while nothing is typed or chosen, such as "Zoek je antwoord". Defaults to none.
	placeholder?: string;
	// Accessible name, needed when there is no visible label.
	ariaLabel?: string;
};

const Combobox = ({
	items,
	value,
	onValueChange,
	placeholder,
	ariaLabel,
}: ComboboxProps) => {
	const options: ComboboxOption[] = items.map((item) => ({
		value: item.value,
		label: item.label ?? item.value,
		disabled: item.disabled,
	}));
	const chosen = options.find((option) => option.value === value) ?? null;

	// Clearing what was typed leaves the choice as it was, so nothing is handed back for it.
	const handleValueChange = (option: ComboboxOption | null) => {
		if (option) {
			onValueChange(option.value);
		}
	};

	return (
		<BaseCombobox.Root
			items={options}
			value={chosen}
			onValueChange={handleValueChange}
		>
			<BaseCombobox.InputGroup className="combobox">
				<Icon name="search" />
				<BaseCombobox.Input
					className="combobox-input"
					placeholder={placeholder}
					aria-label={ariaLabel}
				/>
				<BaseCombobox.Icon className="combobox-icon">
					<Icon name="chevron-down" />
				</BaseCombobox.Icon>
			</BaseCombobox.InputGroup>

			<BaseCombobox.Portal>
				<BaseCombobox.Positioner
					className="combobox-positioner"
					sideOffset={6}
				>
					<BaseCombobox.Popup
						className="combobox-popup"
						data-colorset="white"
					>
						<BaseCombobox.Empty className="combobox-empty">Niets gevonden</BaseCombobox.Empty>
						<BaseCombobox.List className="combobox-list">
							{(option: ComboboxOption) => (
								<BaseCombobox.Item
									key={option.value}
									value={option}
									disabled={option.disabled}
									className="combobox-option"
								>
									<BaseCombobox.ItemIndicator
										className="combobox-option-indicator"
										keepMounted
									>
										<span
											className="combobox-check"
											aria-hidden="true"
										/>
									</BaseCombobox.ItemIndicator>
									<span className="combobox-option-label">{option.label}</span>
								</BaseCombobox.Item>
							)}
						</BaseCombobox.List>
					</BaseCombobox.Popup>
				</BaseCombobox.Positioner>
			</BaseCombobox.Portal>
		</BaseCombobox.Root>
	);
};

export default Combobox;
