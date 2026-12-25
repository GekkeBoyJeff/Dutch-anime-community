import InlineError from '@/materials/components/InlineError/InlineError';
import ListItem from '@/materials/components/ListItem/ListItem';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

/**
 * SearchChoice is a search with what it found as choices under it, to choose one of: a member in a dialog, or the
 * convention of a con. The field, a row to make something that is not there yet, an error with a retry when the search
 * failed, a line when it found nothing, and the choices. Its parts stack among the rest of what it sits in, so the
 * space there lies between them.
 */
const SearchChoice = ({
	label,
	placeholder,
	query,
	items,
	value,
	controlPosition,
	action,
	status,
	noneText,
	failedText = '',
	onQueryChange,
	onValueChange,
	onRetry,
}) => (
	<>
		<Field label={label}>
			<TextInput
				type="search"
				icon="search"
				placeholder={placeholder}
				value={query}
				onValueChange={onQueryChange}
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
				controlPosition={controlPosition}
				ariaLabel={label}
				items={items}
				value={value ?? ''}
				onValueChange={onValueChange}
			/>
		)}
	</>
);

export default SearchChoice;
