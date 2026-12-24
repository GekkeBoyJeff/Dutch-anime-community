import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { EventDraft } from '@/modules/events/data/eventDraft';

export type EventAddressFieldsProps = {
	// The event as it is filled in now.
	value: EventDraft;
	// Called with what changed.
	onChange: (change: Partial<EventDraft>) => void;
};

/**
 * EventAddressFields ask whether the exact address shows only after signing up, and that address. The plan form and the
 * steps of a con both ask for it.
 */
const EventAddressFields = ({
	value,
	onChange,
}: EventAddressFieldsProps) => (
	<>
		<Switch
			label="Het adres pas na aanmelden"
			description="Wie nog niet is aangemeld, ziet alleen de plek"
			checked={value.hasPrivateAddress}
			onCheckedChange={(hasPrivateAddress) => onChange({ hasPrivateAddress })}
		/>
		{value.hasPrivateAddress && (
			<Field
				label="Adres"
				description="Alleen voor wie een plek heeft, en voor het event-team."
			>
				<TextInput
					maxLength={200}
					value={value.address}
					onChange={(change) => onChange({ address: change.target.value })}
				/>
			</Field>
		)}
	</>
);

export default EventAddressFields;
