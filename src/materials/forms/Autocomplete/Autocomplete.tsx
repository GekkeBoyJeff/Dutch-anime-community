'use client';

// Autocomplete is a text field that suggests while you type: what was found stands in a list under it, each suggestion
// with a line that tells it from the others, and choosing one fills it in. What you type counts as well, so something
// the list does not know can be filled in too; where only a choice from the list counts, use Combobox. Whoever uses it
// does the searching and passes the suggestions.

// 'use client' makes this component also run in the browser: Base UI's autocomplete keeps the open list and the marked
// suggestion with React hooks, which Next.js allows only there.
import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import { useState } from 'react';

import Icon from '@/materials/basics/Icon/Icon';

// One suggestion.
export type AutocompleteOption = {
	// What choosing it fills in ("Frieren: Beyond Journey's End").
	value: string;
	// The line under it that tells it from the others ("Sousou no Frieren · serie · 2023"). Defaults to none.
	description?: string;
};

export type AutocompleteProps = {
	// The text in the field.
	value: string;
	// Called with the text as it is typed, and with a suggestion's text when one is chosen.
	onValueChange: (value: string) => void;
	// The suggestions for what is typed now, the best first.
	items: AutocompleteOption[];
	// The grey text in the empty field. Defaults to none.
	placeholder?: string;
	// The most characters the field takes. Defaults to no limit.
	maxLength?: number;
	// Called when the field gets the cursor, to load what the search needs only once someone uses it. Defaults to none.
	onFocus?: () => void;
};

// The list opens once something is found for what was typed, with the best suggestion marked, which Enter chooses; it
// closes with a choice, Escape or a press beside it. Inside a Field the label names it.
const Autocomplete = ({
	value,
	onValueChange,
	items,
	placeholder,
	maxLength,
	onFocus,
}: AutocompleteProps) => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<BaseAutocomplete.Root
			items={items}
			mode="none"
			autoHighlight
			value={value}
			onValueChange={onValueChange}
			open={isOpen && items.length > 0}
			onOpenChange={setIsOpen}
			itemToStringValue={(option: AutocompleteOption) => option.value}
		>
			<BaseAutocomplete.InputGroup className="autocomplete">
				<Icon name="search" />
				<BaseAutocomplete.Input
					className="autocomplete-input"
					placeholder={placeholder}
					maxLength={maxLength}
					onFocus={onFocus}
				/>
				<BaseAutocomplete.Clear
					className="autocomplete-clear"
					aria-label="Wissen"
				>
					<Icon name="close" />
				</BaseAutocomplete.Clear>
			</BaseAutocomplete.InputGroup>

			<BaseAutocomplete.Portal>
				<BaseAutocomplete.Positioner
					className="autocomplete-positioner"
					sideOffset={6}
				>
					<BaseAutocomplete.Popup
						className="autocomplete-popup"
						data-colorset="white"
					>
						<BaseAutocomplete.List>
							{(option: AutocompleteOption) => (
								<BaseAutocomplete.Item
									key={`${option.value} ${option.description}`}
									value={option}
									className="autocomplete-option"
								>
									<span className="autocomplete-option-label">{option.value}</span>
									{option.description && <span className="autocomplete-option-description">{option.description}</span>}
								</BaseAutocomplete.Item>
							)}
						</BaseAutocomplete.List>
					</BaseAutocomplete.Popup>
				</BaseAutocomplete.Positioner>
			</BaseAutocomplete.Portal>
		</BaseAutocomplete.Root>
	);
};

export default Autocomplete;
