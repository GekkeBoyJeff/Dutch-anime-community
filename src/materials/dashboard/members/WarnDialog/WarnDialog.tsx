// WarnDialog is the dialog "Warn geven", from a dossier: yellow or red, and the reason.

import { useState } from 'react';

import type { DossierMember } from '@/data/members/dossier';
import { formatDate } from '@/lib/formatDates';
import type { Standing } from '@/lib/members/getStanding';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

// A warn as the dialog sends it: who gets it, its colour and the reason.
export type NewWarn = {
	member: DossierMember;
	colour: Enums<'warn_colour'>;
	reason: string;
};

export type WarnDialogProps = {
	// The member who gets the warn, by name in the title and the texts.
	member: DossierMember;
	// Where they stand now, for the line about what this warn adds up to.
	standing: Standing;
	// Shows a spinner on the confirm button while the warn is saved.
	isPending: boolean;
	// Closes the dialog without a warn.
	onClose: () => void;
	// Gives the warn: its colour and the reason.
	onConfirm: (warn: NewWarn) => void;
};

// It says ahead when two yellows will become a red.
const WarnDialog = ({
	member,
	standing,
	isPending,
	onClose,
	onConfirm,
}: WarnDialogProps) => {
	const [colour, setColour] = useState<Enums<'warn_colour'>>('yellow');
	const [reason, setReason] = useState('');
	const isBecomingRed = colour === 'yellow' && standing.yellow > 0;
	const twoYearsAhead = new Date();

	twoYearsAhead.setFullYear(twoYearsAhead.getFullYear() + 2);

	const handleConfirm = () => onConfirm({
		member,
		colour,
		reason: reason.trim(),
	});

	return (
		<Modal
			open
			onClose={onClose}
			title={`Warn geven aan ${member.name}`}
			text={`De warn telt meteen. ${member.name} krijgt een push en ziet de warn onder Jij.`}
			confirmLabel={colour === 'yellow' ? 'Gele warn geven' : 'Rode warn geven'}
			isConfirmDisabled={reason.trim() === ''}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<RadioGroup
				variant="card"
				columns={2}
				ariaLabel="Kleur van de warn"
				value={colour}
				onValueChange={(value) => setColour(value === 'red' ? 'red' : 'yellow')}
				items={[
					{
						value: 'yellow',
						label: 'Geel',
						description: 'Telt 1 jaar',
						icon: 'flag',
					},
					{
						value: 'red',
						label: 'Rood',
						description: 'Telt 2 jaar',
						icon: 'flag',
					},
				]}
			/>

			<Field label="Reden">
				<TextInput
					size="small"
					maxLength={200}
					placeholder="Bijvoorbeeld: Spoilers zonder spoilertag"
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>

			{isBecomingRed && (
				<Alert
					variant="warning"
					value={`${member.name} heeft al een gele warn. Samen worden ze één rode, die telt tot ${formatDate(twoYearsAhead, 'monthWithYear')}.`}
				/>
			)}

			{(colour === 'red' || isBecomingRed) && standing.red > 0 && (
				<Alert
					variant="warning"
					value={`${member.name} heeft al een rode warn. Een tweede rode is een ban: daarna opent het venster om te bannen.`}
				/>
			)}

			<Hint
				icon="discord"
				text="Amelia stuurt een DM met de reden."
			/>
		</Modal>
	);
};

export default WarnDialog;
