import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

export type CardAboutFieldProps = {
	// The words as they are typed.
	value: string;
	// A line under the field that says where the words show. Defaults to none: what stands around the field says it.
	description?: string;
	// Called with the words as they are typed.
	onValueChange: (value: string) => void;
};

// The most characters the database keeps (members_about_check), which also fit on the back of the card.
const MAX_LENGTH = 280;

/**
 * CardAboutField is the field of the few words someone in the team writes about themselves, for the back of their card
 * on Het team, under "Jij › Gegevens" and in "Kaart afmaken".
 */
const CardAboutField = ({
	value,
	description,
	onValueChange,
}: CardAboutFieldProps) => (
	<Field
		label="Over jou"
		description={description}
		count={{
			value: value.length,
			max: MAX_LENGTH,
		}}
	>
		<TextArea
			value={value}
			maxLength={MAX_LENGTH}
			rows={3}
			placeholder="Wie ben je, wat doe je bij DAC, waar kunnen ze je over aanspreken?"
			onChange={(change) => onValueChange(change.target.value)}
		/>
	</Field>
);

export default CardAboutField;
