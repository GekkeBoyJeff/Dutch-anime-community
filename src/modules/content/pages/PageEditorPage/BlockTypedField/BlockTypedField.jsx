import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

/**
 * BlockTypedField is a field you type in, in the page editor: the basic Field with a TextInput or a TextArea, with how
 * many characters it holds against the most it may ("25 / 60") on the right of its name. Too long, or empty where it
 * must be filled in, it turns red and says why at once, as "Ter goedkeuring" does; the fields of a block and the
 * settings of the page both use it, so every count stands in the same place.
 */
const BlockTypedField = ({
	// The name above the field.
	label,
	// The most characters it may hold. Defaults to none: no limit and no count.
	max,
	// The line under the field that helps to fill it in.
	hint,
	// A few lines instead of one. Defaults to false.
	isMultiline = false,
	// It must be filled in now (the description of a photo that is set); empty, it says requiredMessage. Defaults to
	// false.
	isRequired = false,
	// What it says when it is required and empty. Defaults to "Vul dit in.".
	requiredMessage = 'Vul dit in.',
	// The text in the field.
	value,
	// Whether the field is locked, for someone who may only read.
	disabled,
	// Called with the text as it is typed.
	onValueChange,
}) => {
	let error;

	if (max !== undefined && value.length > max) {
		error = `Te lang: ${value.length} tekens, hooguit ${max}.`;
	} else if (isRequired && !value.trim()) {
		error = requiredMessage;
	}

	return (
		<Field
			label={label}
			description={hint}
			count={max === undefined
				? undefined
				: {
					value: value.length,
					max,
				}}
			error={error}
			isInvalid={error !== undefined}
		>
			{isMultiline && (
				<TextArea
					size="compact"
					rows={3}
					value={value}
					disabled={disabled}
					onValueChange={onValueChange}
				/>
			)}
			{!isMultiline && (
				<TextInput
					size="compact"
					value={value}
					disabled={disabled}
					onValueChange={onValueChange}
				/>
			)}
		</Field>
	);
};

export default BlockTypedField;
