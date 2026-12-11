// BanDialog is the dialog that bans a member, from their dossier: from the button "Ban", or by itself, filled in, after
// a second red warn.

import { useState } from 'react';

import type { NewBan } from '@/data/members/bans';
import type { DossierMember, DossierTicket } from '@/data/members/dossier';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import TicketReference from '@/materials/dashboard/members/TicketReference/TicketReference';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type BanDialogProps = {
	// The member who is banned, by name in the title.
	member: DossierMember;
	// The reason it opens with: "Tweede rode warn" when it opens by itself after a second red warn. Defaults to empty,
	// as from the button "Ban".
	reason?: string;
	// The ticket the ban is about, shown at the top: the one the dossier was opened from. Defaults to none.
	ticket?: DossierTicket;
	// Turns "Bannen" off while the ban is saved.
	isPending: boolean;
	// Closes the dialog without a ban.
	onClose: () => void;
	// Bans the member: the reason, the ticket, and whether Amelia bans them in Discord too.
	onConfirm: (ban: NewBan) => void;
};

// A ban has no end date and needs no second yes.
const BanDialog = ({
	member,
	reason: startReason = '',
	ticket,
	isPending,
	onClose,
	onConfirm,
}: BanDialogProps) => {
	const [reason, setReason] = useState(startReason);
	const [isAlsoInDiscord, setIsAlsoInDiscord] = useState(true);

	const handleConfirm = () => onConfirm({
		member,
		reason: reason.trim(),
		ticket,
		isAlsoInDiscord,
	});

	return (
		<Modal
			open
			onClose={onClose}
			title={`${member.name} bannen`}
			text="De ban geldt meteen."
			variant="danger"
			confirmLabel="Bannen"
			isConfirmDisabled={reason.trim() === '' || isPending}
			onConfirm={handleConfirm}
		>
			{ticket && <TicketReference ticket={ticket} />}

			<Field label="Reden">
				<TextInput
					size="small"
					maxLength={200}
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>

			<Switch
				label="Ook bannen in Discord"
				description="Amelia doet het en stuurt een DM met de reden"
				checked={isAlsoInDiscord}
				onCheckedChange={setIsAlsoInDiscord}
			/>

			<Alert
				variant="info"
				value={`Een ban heeft geen einddatum. Wil ${member.name} terug, dan vraagt die dat aan op de unban-server.`}
			/>
		</Modal>
	);
};

export default BanDialog;
