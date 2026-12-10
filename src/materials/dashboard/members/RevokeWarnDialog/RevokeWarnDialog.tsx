import { useState } from 'react';

import type { DossierWarn } from '@/data/members/dossier';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';


// The dialog that revokes a warn that was wrong, from the history of a dossier ("Intrekken").

type RevokeWarnDialogProps = {
	warn: DossierWarn;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (reason: string) => void;
};

// A reason is required.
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
