// SearchChoice is a search with what it found as choices under it, to choose one of: a member in a dialog, or the
// convention of a con. The field, a row to make something that is not there yet, an error with a retry when the search
// failed, a line when it found nothing, and the choices. Its parts stack among the rest of what it sits in, so the space
// there lies between them.

import InlineError from '@/materials/components/InlineError/InlineError';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { ListItemProps } from '@/materials/components/ListItem/ListItem';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { RadioGroupOption, RadioGroupProps } from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// How the last search went.
export type SearchChoiceStatus = 'none' | 'failed';

export type SearchChoiceProps = {
	// The field's label, also the name of the choices for a screen reader ("Met wie").
	label: string;
	// The grey text in the empty field.
	placeholder: string;
	// What was typed.
	query: string;
	// What was found, each a choice with its name and a line under it.
	items: RadioGroupOption[];
	// The value of the chosen one. Defaults to none.
	value?: string;
	// Where the dot of a choice stands (see RadioGroup). Defaults to RadioGroup's own.
	dotPosition?: RadioGroupProps['dotPosition'];
	// A row above the choices that makes what is not there yet ("Nieuwe conventie"). Defaults to none.
	action?: ListItemProps;
	// 'none' says nothing was found; 'failed' shows an error with a retry. Defaults to nothing to say.
	status?: SearchChoiceStatus;
	// What it says when nothing was found ("Niemand gevonden.").
	noneText: string;
	// What it says when the search failed ("De leden zijn niet geladen."). Defaults to none: a list that was loaded
	// before cannot fail here.
	failedText?: string;
	// Called with what was typed.
	onQueryChange: (query: string) => void;
	// Called with the value of the chosen one.
	onValueChange: (value: string) => void;
	// Called by the retry after a failed search. Defaults to none.
	onRetry?: () => void;
};

const SearchChoice = ({
	label,
	placeholder,
	query,
	items,
	value,
	dotPosition,
	action,
	status,
	noneText,
	failedText = '',
	onQueryChange,
	onValueChange,
	onRetry,
}: SearchChoiceProps) => (
	<>
		<Field label={label}>
			<TextInput
				type="search"
				icon="search"
				placeholder={placeholder}
				value={query}
				onChange={(change) => onQueryChange(change.target.value)}
			/>
		</Field>
		{action && (
			<ul>
				<ListItem {...action} />
			</ul>
		)}
		{status === 'failed' && (
			<InlineError
				text={failedText}
				onRetry={onRetry}
			/>
		)}
		{status === 'none' && <p className="body is-small">{noneText}</p>}
		{items.length > 0 && (
			<RadioGroup
				variant="card"
				dotPosition={dotPosition}
				ariaLabel={label}
				items={items}
				value={value ?? ''}
				onValueChange={onValueChange}
			/>
		)}
	</>
);

export default SearchChoice;
