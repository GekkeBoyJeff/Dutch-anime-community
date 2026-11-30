'use client';

// 'use client' makes this dialog also run in the browser: it keeps the reason being typed in state.

import { useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { DossierWarn } from './loadDossier';

// The dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").

type RevokeDialogProps = {
	// The warn to revoke.
	warn: DossierWarn;
	// Called when the dialog closes without revoking.
	onClose: () => void;
	// Called after the warn is revoked.
	onRevoked: () => void;
};

// A reason is required; it goes into the log. A red that two yellows became gives the older yellow back (revoke_warn()
// in the database).
const RevokeDialog = ({
	warn,
	onClose,
	onRevoked,
}: RevokeDialogProps) => {
	const [reason, setReason] = useState('');
	const [isSaving, setIsSaving] = useState(false);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = async () => {
		setIsSaving(true);

		const { error } = await getSupabase().rpc('revoke_warn', {
			target_warn: warn.id,
			reason: reason.trim(),
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'Intrekken lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: 'Warn ingetrokken.' });
		onRevoked();
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title="Warn intrekken?"
			text={`${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${warn.reason}. Deze warn telt dan niet meer mee.`}
			variant="danger"
			confirmLabel="Intrekken"
			isConfirmDisabled={reason.trim() === '' || isSaving}
			onConfirm={handleConfirm}
			content={(
				<Field label="Waarom">
					<TextArea
						size="small"
						rows={3}
						maxLength={200}
						value={reason}
						onChange={(change) => setReason(change.target.value)}
					/>
				</Field>
			)}
		/>
	);
};

export default RevokeDialog;
