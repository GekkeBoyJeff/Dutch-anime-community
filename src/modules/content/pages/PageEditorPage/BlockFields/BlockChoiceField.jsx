import Field from '@/materials/forms/Field/Field';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { getTextValue } from '@/modules/content/lib/blockValues';

type BlockChoiceFieldProps = {
	// The choice field as the block's editor file describes it: its label, choices and default.
	field: BlockField & { kind: 'choice' };
	// The stored choice; not set means the field's default.
	value: unknown;
	// Whether the choices are locked, for someone who may only read.
	disabled: boolean;
	// Called with the chosen value, or undefined for an option without one ("Geen").
	onValueChange: (value: string | undefined) => void;
};

/**
 * A choice out of a few: the dashboard's SegmentedControl, in which every option is a wide button to press, going on to
 * a second line where the panel is too narrow; with isDropdown a Select under the field's name instead. Not set means
 * its default; an option without a value ("Geen") takes the prop away.
 */
const BlockChoiceField = ({
	field,
	value,
	disabled,
	onValueChange,
}: BlockChoiceFieldProps) => {
	const chosen = getTextValue(value) || field.defaultValue || '';

	if (field.isDropdown) {
		return (
			<Field label={field.label}>
				<Select
					size="compact"
					items={field.items}
					value={chosen}
					disabled={disabled}
					onValueChange={(choice) => onValueChange(choice || undefined)}
				/>
			</Field>
		);
	}

	return (
		<SegmentedControl
			size="compact"
			ariaLabel={field.label}
			items={field.items.map((option) => ({
				value: option.value,
				label: option.label,
			}))}
			value={chosen}
			disabled={disabled}
			onValueChange={(choice) => onValueChange(choice || undefined)}
		/>
	);
};

export default BlockChoiceField;
