// MemberSearch is a search for one member with the members it found as choices under it: the field, the choices, an
// error with a retry when the search failed, or "Niemand gevonden." when it found nobody. Its parts stack among the rest
// of the dialog it sits in, so the dialog's own space lies between them.

import InlineError from '@/materials/components/InlineError/InlineError';
import Field from '@/materials/forms/Field/Field';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// How the last search went.
export type MemberSearchStatus = 'none' | 'failed';

export type MemberSearchProps = {
	// The field's label, also the name of the choices for a screen reader ("Met wie").
	label: string;
	// The grey text in the empty field.
	placeholder: string;
	// What was typed.
	query: string;
	// The members found, each a choice with its name and a line under it.
	items: RadioGroupOption[];
	// The value of the chosen member. Defaults to none.
	value?: string;
	// 'none' says nobody was found; 'failed' shows an error with a retry. Defaults to nothing to say.
	status?: MemberSearchStatus;
	// Called with what was typed.
	onQueryChange: (query: string) => void;
	// Called with the value of the chosen member.
	onValueChange: (value: string) => void;
	// Called by the retry after a failed search.
	onRetry: () => void;
};

const MemberSearch = ({
	label,
	placeholder,
	query,
	items,
	value,
	status,
	onQueryChange,
	onValueChange,
	onRetry,
}: MemberSearchProps) => (
	<>
		<Field label={label}>
			<TextInput
				type="search"
				size="small"
				icon="search"
				placeholder={placeholder}
				value={query}
				onChange={(change) => onQueryChange(change.target.value)}
			/>
		</Field>
		{status === 'failed' && (
			<InlineError
				text="De leden zijn niet geladen."
				onRetry={onRetry}
			/>
		)}
		{items.length > 0 && (
			<RadioGroup
				variant="card"
				ariaLabel={label}
				items={items}
				value={value ?? ''}
				onValueChange={onValueChange}
			/>
		)}
		{status === 'none' && <p className="body is-small">Niemand gevonden.</p>}
	</>
);

export default MemberSearch;
