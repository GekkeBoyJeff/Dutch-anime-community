import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import ProgrammePartFields from '@/modules/events/components/ProgrammePartFields/ProgrammePartFields';
import type { ProgrammePartValue } from '@/modules/events/components/ProgrammePartFields/ProgrammePartFields';
import type { ConEditionDay } from '@/modules/events/data/conEdition';
import { toProgrammePartValue, useSaveProgrammeItem } from '@/modules/events/data/programme';
import { formatDayTitle } from '@/modules/events/lib/formatDayTitle';
import type { Tables } from '@/types/database.types';

// A part nobody filled in yet.
const EMPTY_PART: ProgrammePartValue = {
	startsAt: '',
	endsAt: '',
	title: '',
	place: '',
	isStaffOnly: false,
};

// What a part without a day says in the list and in the form: it is on every day of the con.
export const EVERY_DAY = 'Elke dag';

export type ProgrammeItemDialogProps = {
	// The event the programme belongs to.
	eventId: number;
	// The part to change. Defaults to none: a new part.
	item?: Tables<'programme_items'>;
	// The days of a con to choose from. Empty for another event, whose parts have no day.
	days: ConEditionDay[];
	// The names of the hosts, by member id.
	hostNames: Map<number, string>;
	// The line under the title. Defaults to where the part shows.
	text?: string;
	// Called when the dialog closes, also once the part is saved.
	onClose: () => void;
};

/**
 * ProgrammeItemDialog is "Onderdeel toevoegen" and "Onderdeel aanpassen": one part of an event's programme, for a con
 * with the day it is on. The "Programma" tab opens it for every part, and Start on a con day for a part of today that
 * gets another time. It saves the part itself.
 *
 * Drawn only while it is open, so it starts from the part as it is now.
 */
const ProgrammeItemDialog = ({
	eventId,
	item,
	days,
	hostNames,
	text = 'Het staat op de pagina van het evenement, op volgorde van tijd.',
	onClose,
}: ProgrammeItemDialogProps) => {
	const saveItem = useSaveProgrammeItem();
	const [part, setPart] = useState(() => (item ? toProgrammePartValue(item, hostNames) : EMPTY_PART));
	// The day of a con it is on; empty for a part that is on every day, and for another event.
	const [day, setDay] = useState(item ? item.day ?? '' : days[0]?.day ?? '');

	const handleSave = () => saveItem.mutate({
		id: item?.id,
		eventId,
		day: day || null,
		value: part,
	}, { onSuccess: onClose });

	return (
		<Modal
			open
			onClose={onClose}
			title={item ? 'Onderdeel aanpassen' : 'Onderdeel toevoegen'}
			text={text}
			confirmLabel={item ? 'Opslaan' : 'Toevoegen'}
			isConfirmPending={saveItem.isPending}
			isConfirmDisabled={!part.startsAt || !part.title.trim()}
			onConfirm={handleSave}
		>
			{days.length > 0 && (
				<Field label="Dag">
					<Select
						items={[
							...days.map((item) => ({
								value: item.day,
								label: formatDayTitle(item),
							})),
							{
								value: '',
								label: EVERY_DAY,
							},
						]}
						value={day}
						onValueChange={(chosen) => setDay(chosen ?? '')}
					/>
				</Field>
			)}
			<ProgrammePartFields
				value={part}
				day={day || undefined}
				canBeStaffOnly={days.length > 0}
				onValueChange={setPart}
			/>
		</Modal>
	);
};

export default ProgrammeItemDialog;
