'use client';

// 'use client' makes this component also run in the browser: the basic Field it is built on keeps its state there.

import { classNames } from '@/lib/classNames';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A field you type in, in the page editor: the basic Field with a TextInput or a TextArea, with how many characters it
// holds against the most it may ("25 / 60") on the right of its name, so the count never needs a line of its own. Too
// long, or empty where it must be filled in, it turns red and says why at once; "Ter goedkeuring" then stops on it. The
// fields of a block and the settings of the page both use it, so every count stands in the same place.

type TypedFieldProps = {
	// The name above the field.
	label: string;
	// The most characters it may hold. Defaults to none: no limit and no count.
	max?: number;
	// The line under the field that helps to fill it in. Defaults to none.
	hint?: string;
	// A few lines instead of one. Defaults to false.
	isMultiline?: boolean;
	// It must be filled in now (the description of a photo that is set); empty, it says requiredMessage. Defaults to
	// false.
	isRequired?: boolean;
	// What it says when it is required and empty. Defaults to "Vul dit in.".
	requiredMessage?: string;
	// The text in the field.
	value: string;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the text as it is typed.
	onChange: (value: string) => void;
};

const TypedField = ({
	label,
	max,
	hint,
	isMultiline = false,
	isRequired = false,
	requiredMessage = 'Vul dit in.',
	value,
	disabled,
	onChange,
}: TypedFieldProps) => {
	const isTooLong = max !== undefined && value.length > max;
	let error: string | undefined;

	if (isTooLong) {
		error = `Te lang: ${value.length} tekens, hooguit ${max}.`;
	} else if (isRequired && !value.trim()) {
		error = requiredMessage;
	}

	return (
		<div className="typed-field">
			<Field
				label={label}
				description={hint}
				error={error}
				isInvalid={error !== undefined}
			>
				{isMultiline && (
					<TextArea
						size="compact"
						rows={3}
						value={value}
						disabled={disabled}
						onChange={(change) => onChange(change.target.value)}
					/>
				)}
				{!isMultiline && (
					<TextInput
						size="compact"
						value={value}
						disabled={disabled}
						onChange={(change) => onChange(change.target.value)}
					/>
				)}
			</Field>
			{/* A screen reader hears the limit from the error once the text is too long; the count itself only helps the
			    eye, so it is left out for it. */}
			{max !== undefined && (
				<span
					className={classNames('typed-field-count', isTooLong && 'is-over')}
					aria-hidden="true"
				>
					{`${value.length} / ${max}`}
				</span>
			)}
		</div>
	);
};

export default TypedField;
