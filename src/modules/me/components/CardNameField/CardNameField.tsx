// CardNameField is the field of the name on your member card, under "Jij › Gegevens" and in "Kaart afmaken".

import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type CardNameFieldProps = {
	// The name above the field: "Weergavenaam" among other details, "Naam" where it is the only question.
	label: string;
	// The name as it is typed.
	value: string;
	// The member's name on Discord, in the empty field: their card shows it then.
	discordName: string;
	// A line under the field. Defaults to none.
	description?: string;
	// What is wrong, in red in the place of the description. Defaults to none.
	error?: string;
	// Called with the name as it is typed.
	onValueChange: (value: string) => void;
};

// The longest name the database keeps (members_display_name_check).
const MAX_LENGTH = 50;

const CardNameField = ({
	label,
	value,
	discordName,
	description,
	error,
	onValueChange,
}: CardNameFieldProps) => (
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
			onChange={(change) => onValueChange(change.target.value)}
		/>
	</Field>
);

export default CardNameField;
