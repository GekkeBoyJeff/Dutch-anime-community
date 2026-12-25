import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The longest name the database keeps (members_display_name_check).
const MAX_LENGTH = 50;

/**
 * CardNameField is the field of the name on your member card, under "Jij › Gegevens" and in "Kaart afmaken".
 */
const CardNameField = ({
	// The name above the field: "Weergavenaam" among other details, "Naam" where it is the only question.
	label,
	// The name as it is typed.
	value,
	// The member's name on Discord, in the empty field: their card shows it then.
	discordName,
	// A line under the field.
	description,
	// What is wrong, in red in the place of the description.
	error,
	// Called with the name as it is typed.
	onValueChange,
}) => (
	<Field
		label={label}
		description={description}
		error={error}
		isInvalid={error !== undefined}
	>
		<TextInput
			value={value}
			maxLength={MAX_LENGTH}
			placeholder={discordName}
			onValueChange={onValueChange}
		/>
	</Field>
);

export default CardNameField;
