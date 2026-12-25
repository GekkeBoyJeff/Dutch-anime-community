import { ICON_NAMES } from '@/materials/basics/Icon/icons';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';

// The value of "Geen" among the icons: every option of a Select needs a value, and this one takes the icon away.
const NO_ICON = 'none';

/**
 * An icon out of the design system's whole set: a list that shows every icon beside its name, with "Geen" first.
 */
const BlockIconField = ({
	// The icon field as the block's editor file describes it: its label and hint.
	field,
	// The name of the chosen icon, or empty for none.
	value,
	// Whether the list is locked, for someone who may only read.
	disabled,
	// Called with the chosen icon, or undefined for "Geen".
	onValueChange,
}) => {
	return (
		<Field
			label={field.label}
			description={field.hint}
		>
			<Select
				size="compact"
				items={[
					{
						value: NO_ICON,
						label: 'Geen',
					},
					...ICON_NAMES.map((name) => ({
						value: name,
						label: name,
						icon: name,
					})),
				]}
				value={value || NO_ICON}
				disabled={disabled}
				onValueChange={(choice) => onValueChange(choice && choice !== NO_ICON ? choice : undefined)}
			/>
		</Field>
	);
};

export default BlockIconField;
