import { useState } from 'react';

import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { DossierMember } from '@/modules/members/data/dossier';

// A ban as the dialog sends it.
export type NewBan = {
	member: DossierMember;
	reason: string;
	// Whether Amelia bans them in Discord too.
	isAlsoInDiscord: boolean;
};

export type BanDialogProps = {
	// The member who is banned, by name in the title.
	member: DossierMember;
	// The reason it opens with: "Derde rode warn" when it opens by itself after a third red warn. Defaults to empty,
	// as from the button "Ban".
	reason?: string;
	// Shows a spinner on "Bannen" while the ban is saved.
	isPending: boolean;
	// Closes the dialog without a ban.
	onClose: () => void;
	// Bans the member: the reason, and whether Amelia bans them in Discord too.
	onConfirm: (ban: NewBan) => void;
};

/**
 * BanDialog is the dialog that bans a member, from their dossier: from the button "Ban", or by itself, filled in, after
 * a third red warn. "Bannen" stays off until there is a reason.
 *
 * A ban has no end date and needs no second yes.
 */
const BanDialog = ({
	member,
	reason: startReason = '',
	isPending,
	onClose,
	onConfirm,
}: BanDialogProps) => {
	const [reason, setReason] = useState(startReason);
	const [isAlsoInDiscord, setIsAlsoInDiscord] = useState(true);

	const handleConfirm = () => onConfirm({
		member,
		reason: reason.trim(),
		isAlsoInDiscord,
	});

	return (
		<Modal
			open
			onClose={onClose}
			title={`${member.name} bannen`}
			variant="danger"
			confirmLabel="Bannen"
			isConfirmDisabled={reason.trim() === ''}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Reden">
				<TextInput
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
				tone="info"
				text={`Een ban heeft geen einddatum. Wil ${member.name} terug, dan vraagt die dat aan op de unban-server.`}
			/>
		</Modal>
	);
};

export default BanDialog;
