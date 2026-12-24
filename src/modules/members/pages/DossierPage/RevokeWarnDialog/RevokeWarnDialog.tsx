import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { DossierWarn } from '@/modules/members/data/dossier';

export type RevokeWarnDialogProps = {
	// The warn to revoke; its colour and reason show in the dialog.
	warn: DossierWarn;
	// Shows a spinner on "Intrekken" while the warn is revoked.
	isPending: boolean;
	// Closes the dialog and keeps the warn.
	onClose: () => void;
	// Revokes the warn with the reason typed.
	onConfirm: (reason: string) => void;
};

/**
 * RevokeWarnDialog is the dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").
 *
 * A reason is required.
 */
const RevokeWarnDialog = ({
	warn,
	isPending,
	onClose,
	onConfirm,
}: RevokeWarnDialogProps) => {
	const [reason, setReason] = useState('');

	return (
		<Modal
			open
			onClose={onClose}
			title="Warn intrekken?"
			text={`${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${warn.reason}. Deze warn telt dan niet meer mee.`}
			variant="danger"
			confirmLabel="Intrekken"
			isConfirmDisabled={reason.trim() === ''}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(reason.trim())}
		>
			<Field label="Waarom">
				<TextArea
					rows={3}
					maxLength={200}
					value={reason}
					onChange={(change) => setReason(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default RevokeWarnDialog;
