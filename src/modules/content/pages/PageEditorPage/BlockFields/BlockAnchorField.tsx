import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { findAnchorProblem } from '@/modules/content/lib/pageProblems';

type BlockAnchorFieldProps = {
	// The anchor field as the block's editor file describes it: its label, hint and whether it may be empty.
	field: BlockField & { kind: 'anchor' };
	// The anchor as typed, or empty for none.
	value: string;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new anchor, or undefined when the field is emptied.
	onChange: (value: string | undefined) => void;
};

/**
 * The anchor of a block or a part (see BlockAnchorField): a short name, checked as it is typed, as "Ter goedkeuring"
 * does.
 */
const BlockAnchorField = ({
	field,
	value,
	disabled,
	onChange,
}: BlockAnchorFieldProps) => {
	const error = findAnchorProblem(value, field.isRequired);

	return (
		<Field
			label={field.label}
			description={field.hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<TextInput
				size="compact"
				value={value}
				disabled={disabled}
				onChange={(change) => onChange(change.target.value === '' ? undefined : change.target.value)}
			/>
		</Field>
	);
};

export default BlockAnchorField;
