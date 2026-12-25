import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { findAnchorProblem } from '@/modules/content/lib/pageProblems';

/**
 * The anchor of a block or a part (see BlockAnchorField): a short name, checked as it is typed, as "Ter goedkeuring"
 * does.
 */
const BlockAnchorField = ({
	// The anchor field as the block's editor file describes it: its label, hint and whether it may be empty.
	field,
	// The anchor as typed, or empty for none.
	value,
	// Whether the field is locked, for someone who may only read.
	disabled,
	// Called with the new anchor, or undefined when the field is emptied.
	onValueChange,
}) => {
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
				onValueChange={(anchor) => onValueChange(anchor === '' ? undefined : anchor)}
			/>
		</Field>
	);
};

export default BlockAnchorField;
