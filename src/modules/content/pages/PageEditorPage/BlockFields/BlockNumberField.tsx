import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { findNumberProblem } from '@/modules/content/lib/pageProblems';

type BlockNumberFieldProps = {
	// The number field as the block's editor file describes it: its label, hint, min, max and step.
	field: BlockField & { kind: 'number' };
	// The stored value; anything but a number shows as an empty field.
	value: unknown;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new number, or undefined when the field is emptied.
	onChange: (value: number | undefined) => void;
};

/**
 * A number between the field's min and max in the basic NumberField, typed the Dutch way ("7,50"). An amount in euros
 * shows as one, without the − and + buttons. A number out of range, or with a comma where a whole number is asked,
 * says so at once (findNumberProblem).
 */
const BlockNumberField = ({
	field,
	value,
	disabled,
	onChange,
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
				step={field.step}
				isMoney={field.isEuros}
				disabled={disabled}
				onValueChange={(number) => onChange(number ?? undefined)}
			/>
		</Field>
	);
};

export default BlockNumberField;
