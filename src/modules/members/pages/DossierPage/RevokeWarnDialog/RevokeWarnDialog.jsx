import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { DossierWarn } from '@/modules/members/data/dossier';
import { useRevokeWarn } from '@/modules/members/data/dossier';

export type RevokeWarnDialogProps = {
	// The warn to revoke; its colour and reason show in the dialog.
	warn: DossierWarn;
	// Closes the dialog: keeping the warn, or once it is revoked.
	onClose: () => void;
};

/**
 * RevokeWarnDialog is the dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").
 *
 * A reason is required. The dialog revokes the warn itself (useRevokeWarn) and closes once that is done.
 */
const RevokeWarnDialog = ({
	warn,
	onClose,
}: RevokeWarnDialogProps) => {
	const revokeWarn = useRevokeWarn();
	// While the warn is being revoked the dialog stays open: closed and opened again, a second press would send
	// "Intrekken" a second time.
	const handleClose = () => {
		if (!revokeWarn.isPending) {
			onClose();
		}
	};
	const [reason, setReason] = useState('');

	const handleConfirm = () => revokeWarn.mutate({
		warnId: warn.id,
		reason: reason.trim(),
	}, { onSuccess: onClose });

	return (
		<Modal
			open
			onClose={handleClose}
			title="Warn intrekken?"
			text={`${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${warn.reason}. Deze warn telt dan niet meer mee.`}
			variant="danger"
			confirmLabel="Intrekken"
			isConfirmDisabled={reason.trim() === ''}
			isConfirmPending={revokeWarn.isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Waarom">
				<TextArea
					rows={3}
					maxLength={200}
					value={reason}
					onValueChange={setReason}
				/>
			</Field>
		</Modal>
	);
};

export default RevokeWarnDialog;
