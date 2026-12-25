import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import { useRevokeWarn } from '@/modules/members/data/dossier';

/**
 * RevokeWarnDialog is the dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").
 *
 * A reason is required. The dialog revokes the warn itself (useRevokeWarn) and closes once that is done.
 */
const RevokeWarnDialog = ({
	// The warn to revoke; its colour and reason show in the dialog.
	warn,
	// Closes the dialog: keeping the warn, or once it is revoked.
	onClose,
}) => {
	const revokeWarn = useRevokeWarn();
	const [reason, setReason] = useState('');

	const handleConfirm = () => revokeWarn.mutateAsync({
		warnId: warn.id,
		reason: reason.trim(),
	}, { onSuccess: onClose });

	return (
		<Modal
			open
			onClose={onClose}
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
