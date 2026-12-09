'use client';

// 'use client' makes this dialog also run in the browser: it keeps the reason being typed in state.

import { useState } from 'react';

import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { DossierWarn } from '../lid/_data/loadDossier';

// The dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").

type RevokeWarnDialogProps = {
	// The warn to revoke.
	warn: DossierWarn;
	// Whether the warn is being revoked: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog closes without revoking.
	onClose: () => void;
	// Called with the reason once it is confirmed; the page revokes the warn (useRevokeWarn).
	onConfirm: (reason: string) => void;
};

// A reason is required; it goes into the log. A red that two yellows became gives the older yellow back (revoke_warn()
// in the database).
const RevokeWarnDialog = ({
	warn,
	isPending,
	onClose,
	onConfirm,
}: RevokeWarnDialogProps) => {
	const [reason, setReason] = useState('');

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title="Warn intrekken?"
			text={`${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${warn.reason}. Deze warn telt dan niet meer mee.`}
			variant="danger"
			confirmLabel="Intrekken"
			isConfirmDisabled={reason.trim() === '' || isPending}
			onConfirm={() => onConfirm(reason.trim())}
		>
			<Field label="Waarom">
				<TextArea
					size="small"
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
