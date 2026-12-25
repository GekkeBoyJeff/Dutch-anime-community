import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { findNumberProblem } from '@/modules/content/lib/pageProblems';

type BlockNumberFieldProps = {
	// The number field as the block's editor file describes it: its label, hint, min and max.
	field: BlockField & { kind: 'number' };
	// The stored value; anything but a number shows as an empty field.
	value: unknown;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new number, or undefined when the field is emptied.
	onValueChange: (value: number | undefined) => void;
};

/**
 * A whole number between the field's min and max in the basic NumberField. A number out of range, or with a comma, says
 * so at once (findNumberProblem).
 */
const BlockNumberField = ({
	field,
	value,
	disabled,
	onValueChange,
}: BlockNumberFieldProps) => {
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
