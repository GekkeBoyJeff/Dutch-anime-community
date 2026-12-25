import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import { findNumberProblem } from '@/modules/content/lib/pageProblems';

/**
 * A whole number between the field's min and max in the basic NumberField. A number out of range, or with a comma, says
 * so at once (findNumberProblem).
 */
const BlockNumberField = ({
	// The number field as the block's editor file describes it: its label, hint, min and max.
	field,
	// The stored value; anything but a number shows as an empty field.
	value,
	// Whether the field is locked, for someone who may only read.
	disabled,
	// Called with the new number, or undefined when the field is emptied.
	onValueChange,
}) => {
	const error = findNumberProblem(field, value);

	return (
		<Field
			label={field.label}
			description={field.hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<NumberField
				size="compact"
				value={typeof value === 'number' ? value : null}
				min={field.min}
				max={field.max}
				disabled={disabled}
				onValueChange={(number) => onValueChange(number ?? undefined)}
			/>
		</Field>
	);
};

export default BlockNumberField;
