import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { EventDraft } from '@/modules/events/data/eventDraft';

export type EventDescriptionFieldsProps = {
	// The event as it is filled in now.
	value: EventDraft;
	// Called with what changed.
	onChange: (change: Partial<EventDraft>) => void;
};

/**
 * EventDescriptionFields are the two texts of an event: the short description for lists and the description for its
 * page. The plan form and the steps of a con both ask for them.
 */
const EventDescriptionFields = ({
	value,
	onChange,
}: EventDescriptionFieldsProps) => (
	<>
		<Field
			label="Korte beschrijving"
			description="In de agenda, in lijsten en op Start. Hooguit 120 tekens."
		>
			<TextInput
				maxLength={120}
				value={value.shortDescription}
				onChange={(change) => onChange({ shortDescription: change.target.value })}
			/>
		</Field>
		<Field
			label="Beschrijving"
			description="Op de eventpagina."
		>
			<TextArea
				rows={4}
				maxLength={4000}
				value={value.description}
				onChange={(change) => onChange({ description: change.target.value })}
			/>
		</Field>
	</>
);

export default EventDescriptionFields;
