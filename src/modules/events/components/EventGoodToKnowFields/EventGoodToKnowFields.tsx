import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { EventDraft } from '@/modules/events/data/eventDraft';
import { EVENT_AGES } from '@/modules/events/data/eventDraft';

// "Leeftijd": the ages to pick, then "Ouder" to type one in.
const AGE_CHOICES = [
	...EVENT_AGES.map((age) => ({
		value: String(age),
		label: `${age}+`,
	})),
	{
		value: 'other',
		label: 'Ouder',
	},
];

// The age typed in under "Ouder" starts one year above the oldest age to pick.
const OTHER_AGE_MIN = Math.max(...EVENT_AGES) + 1;

export type EventGoodToKnowFieldsProps = {
	// The event as it is filled in now.
	value: EventDraft;
	// Called with what changed.
	onChange: (change: Partial<EventDraft>) => void;
};

/**
 * EventGoodToKnowFields are what visitors read under "Goed om te weten": what they bring, and from which age they may
 * come. An event is for everyone (16+) unless an older age is picked, or typed in under "Ouder". The plan form and the
 * steps of a con both ask for them.
 */
const EventGoodToKnowFields = ({
	value,
	onChange,
}: EventGoodToKnowFieldsProps) => {
	const handleAgeChange = (age: string) => {
		if (age !== 'other') {
			onChange({
				isOtherAge: false,
				minimumAge: Number(age),
			});
			return;
		}

		// Pressing "Ouder" again keeps the age typed in.
		if (!value.isOtherAge) {
			onChange({
				isOtherAge: true,
				minimumAge: OTHER_AGE_MIN,
			});
		}
	};

	return (
		<>
			<Field
				label="Meenemen"
				description="Wat bezoekers zelf meenemen."
			>
				<TextInput
					maxLength={200}
					placeholder="Een spel als je wilt; er zijn er genoeg"
					value={value.bringAlong}
					onChange={(change) => onChange({ bringAlong: change.target.value })}
				/>
			</Field>
			<Field
				label="Leeftijd"
				description="Iedereen bij DAC is 16+. Een hogere leeftijd staat op de eventpagina."
			>
				<SegmentedControl
					items={AGE_CHOICES}
					value={value.isOtherAge ? 'other' : String(value.minimumAge)}
					ariaLabel="Leeftijd"
					onValueChange={handleAgeChange}
				/>
			</Field>
			{value.isOtherAge && (
				<Field label="Vanaf welke leeftijd">
					<NumberField
						min={OTHER_AGE_MIN}
						max={99}
						value={value.minimumAge}
						onValueChange={(minimumAge) => onChange({ minimumAge })}
					/>
				</Field>
			)}
		</>
	);
};

export default EventGoodToKnowFields;
