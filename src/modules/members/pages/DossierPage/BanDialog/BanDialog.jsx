import { useState } from 'react';

import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { useBanMember } from '@/modules/members/data/bans';
import type { DossierMember } from '@/modules/members/data/dossier';

export type BanDialogProps = {
	// The member who is banned, by name in the title.
	member: DossierMember;
	// The reason it opens with: "Derde rode warn" when it opens by itself after a third red warn. Defaults to empty,
	// as from the button "Ban".
	reason?: string;
	// Closes the dialog: without a ban, or once the member is banned.
	onClose: () => void;
};

/**
 * BanDialog is the dialog that bans a member, from their dossier: from the button "Ban", or by itself, filled in, after
 * a third red warn. "Bannen" stays off until there is a reason.
 *
 * A ban has no end date and needs no second yes. The dialog bans the member itself (useBanMember) and closes once that
 * is done.
 */
const BanDialog = ({
	member,
	reason: startReason = '',
	onClose,
}: BanDialogProps) => {
	const banMember = useBanMember();
	// While the ban is being saved the dialog stays open: closed and opened again, a second press would send a second
	// ban.
	const handleClose = () => {
		if (!banMember.isPending) {
			onClose();
		}
	};
	const [reason, setReason] = useState(startReason);
	const [isAlsoInDiscord, setIsAlsoInDiscord] = useState(true);

	const handleConfirm = () => banMember.mutate({
		member,
		reason: reason.trim(),
		isAlsoInDiscord,
	}, { onSuccess: onClose });

	return (
		<Modal
			open
			onClose={handleClose}
			title={`${member.name} bannen`}
			variant="danger"
			confirmLabel="Bannen"
			isConfirmDisabled={reason.trim() === ''}
			isConfirmPending={banMember.isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Reden">
				<TextInput
					maxLength={200}
					value={reason}
					onValueChange={setReason}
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
