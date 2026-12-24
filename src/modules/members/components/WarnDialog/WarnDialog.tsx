import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { DossierMember } from '@/modules/members/data/dossier';
import { RED_WARNS_FOR_A_BAN, type Standing } from '@/modules/members/lib/getStanding';
import { isDiscordMessageUrl } from '@/modules/members/lib/isDiscordMessageUrl';
import type { Enums } from '@/types/database.types';

// A warn as the dialog sends it: who gets it, its colour, the reason, and the link to the message in Discord it is
// about, or none.
export type NewWarn = {
	member: DossierMember;
	colour: Enums<'warn_colour'>;
	reason: string;
	messageUrl?: string;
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

// The mute for a red in #regels, by how many reds count already: first a day, then a week. The third red is a ban.
const RED_MUTES = ['een dag', 'een week'];

/**
 * WarnDialog is the dialog "Warn geven", from a dossier: yellow or red, the reason, and the message in Discord it is
 * about when there is one.
 *
 * It says ahead when two yellows will become a red, when a red is a ban, and which mute to give in Discord.
 */
const WarnDialog = ({
	member,
	standing,
	isPending,
	onClose,
	onConfirm,
}: WarnDialogProps) => {
	const [colour, setColour] = useState<Enums<'warn_colour'>>('yellow');
	const [reason, setReason] = useState('');
	const [messageUrl, setMessageUrl] = useState('');
	const isMessageUrlWrong = messageUrl.trim() !== '' && !isDiscordMessageUrl(messageUrl.trim());
	const isBecomingRed = colour === 'yellow' && standing.yellow > 0;
	const isRed = colour === 'red' || isBecomingRed;
	// A yellow is an hour's mute; the red that is a ban has none.
	const mute = isRed ? RED_MUTES[standing.red] : 'een uur';
	// The database proposes a ban only for a member who is not banned already.
	const isBan = isRed && standing.red + 1 >= RED_WARNS_FOR_A_BAN && !standing.isBanned;
	const twoYearsAhead = new Date();

	twoYearsAhead.setFullYear(twoYearsAhead.getFullYear() + 2);

	const handleConfirm = () => onConfirm({
		member,
		colour,
		reason: reason.trim(),
		messageUrl: messageUrl.trim() || undefined,
	});

	return (
		<Modal
			open
			onClose={onClose}
			title={`Warn geven aan ${member.name}`}
			confirmLabel={colour === 'yellow' ? 'Gele warn geven' : 'Rode warn geven'}
			isConfirmDisabled={reason.trim() === '' || isMessageUrlWrong}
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
					maxLength={200}
					placeholder="Bijvoorbeeld: Spoilers zonder spoilertag"
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>

			<Field
				label="Bericht in Discord"
				error="Plak de link van een bericht in Discord."
				isInvalid={isMessageUrlWrong}
			>
				<TextInput
					type="url"
					placeholder="https://discord.com/channels/…"
					value={messageUrl}
					onChange={(change) => setMessageUrl(change.target.value)}
				/>
			</Field>

			{isBecomingRed && (
				<Alert
					tone="warning"
					text={`${member.name} heeft al een gele warn. Samen worden ze één rode, die telt tot ${formatDate(twoYearsAhead, 'monthWithYear')}.`}
				/>
			)}

			{isBan && (
				<Alert
					tone="warning"
					text={`${member.name} heeft al ${standing.red} rode warns. Een derde rode is een ban: daarna opent het venster om te bannen.`}
				/>
			)}

			<Hint
				icon="discord"
				text={mute ? `Amelia stuurt een DM met de reden. De mute van ${mute} geef je zelf in Discord.` : 'Amelia stuurt een DM met de reden.'}
			/>
		</Modal>
	);
};

export default WarnDialog;
