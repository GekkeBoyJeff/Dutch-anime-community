import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { findAddressProblem } from '@/modules/content/lib/pageProblems';

// What an empty address field shows, so the hint under every address need not say it.
const ADDRESS_PLACEHOLDER = '/agenda of https://…';

/**
 * An address: a page of the site, a web page or an e-mail address, in the basic Field with a TextInput. What is wrong
 * with it shows at once (findAddressProblem): the database refuses anything but a safe address, because a javascript:
 * link would run code on the site, and the editor also wants a web address to be one.
 */
const BlockAddressField = ({
	// The name above the field.
	label,
	// The line under the field that helps to fill it in.
	hint,
	// It must be filled in now (the words of a link are there); empty, it says requiredMessage. Defaults to false.
	isRequired = false,
	// What it says when it is required and empty. Defaults to "Vul een adres in.".
	requiredMessage = 'Vul een adres in.',
	// The address in the field.
	value,
	// Whether the field is locked, for someone who may only read.
	disabled,
	// Called with the address as it is typed.
	onValueChange,
}) => {
	let error = findAddressProblem(value);

	if (!error && isRequired && !value) {
		error = requiredMessage;
	}

	return (
		<Field
			label={label}
			description={hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<TextInput
				size="compact"
				inputMode="url"
				placeholder={ADDRESS_PLACEHOLDER}
				value={value}
				disabled={disabled}
				onValueChange={onValueChange}
			/>
		</Field>
	);
};

export default BlockAddressField;
