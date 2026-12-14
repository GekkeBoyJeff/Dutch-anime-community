'use client';

// Combobox is a field for choosing one option from a long list, such as a province: typing in it narrows the list
// under it to the options whose label holds what was typed. It looks like a text field with a search icon, with Select's
// list under it; a list short enough to scan without typing is a Select.

// 'use client' makes this component also run in the browser: Base UI's combobox keeps what was typed and whether the
// list is open with React hooks, which Next.js allows only there.
import { Combobox as BaseCombobox } from '@base-ui/react/combobox';

import Icon from '@/materials/basics/Icon/Icon';
import type { SelectOption } from '@/materials/forms/Select/Select';

export type ComboboxProps = {
	// The options, in the order the list shows them. Base UI shows and searches each one's label, or its value when it
	// has none; an option's icon is not shown.
	items: SelectOption[];
	// The value of the chosen option, or null while nothing is chosen.
	value: string | null;
	// Called with the new value when the choice changes, and with null when the field is cleared.
	onValueChange: (value: string | null) => void;
	// Text in the field while nothing is typed or chosen, such as "Zoek je provincie". Defaults to none.
	placeholder?: string;
	// Accessible name for the field; use this or aria-labelledby. The field needs one of the two.
	ariaLabel?: string;
	// The id of a visible heading that names the field, such as the question it answers; use this or ariaLabel.
	'aria-labelledby'?: string;
};

const Combobox = ({
	items,
	value,
	onValueChange,
	placeholder,
	ariaLabel,
	'aria-labelledby': ariaLabelledBy,
}: ComboboxProps) => {
	const chosen = items.find((option) => option.value === value) ?? null;

	const handleValueChange = (option: SelectOption | null) => {
		onValueChange(option?.value ?? null);
	};

	// The field is drawn here, not through TextInput: TextInput's input is a Field control of its own, and a second one
	// inside Base UI's combobox input would hand the typed text, instead of the chosen option, to a Field and a form.
	return (
		<BaseCombobox.Root
			items={items}
			value={chosen}
			onValueChange={handleValueChange}
		>
			<BaseCombobox.InputGroup className="combobox">
				<Icon name="search" />
				<BaseCombobox.Input
					className="combobox-input"
					placeholder={placeholder}
					aria-label={ariaLabel}
					aria-labelledby={ariaLabelledBy}
				/>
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
						<BaseCombobox.List>
							{(option: SelectOption) => (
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
									<span className="combobox-option-label">{option.label ?? option.value}</span>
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
