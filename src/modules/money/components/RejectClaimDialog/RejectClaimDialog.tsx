import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/getFirstName';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { MoneyClaim } from '@/modules/money/data/claims';
import { useRejectClaim } from '@/modules/money/data/claims';

// A claim to reject: which one, who claimed it (for the toast), why, and the word to the member.
export type ClaimRejection = {
	claimId: number;
	claimantName: string;
	reason: string;
	// What the member reads beside the reason, when there is one.
	message?: string;
};

export type RejectClaimDialogProps = {
	// The claim to reject.
	claim: MoneyClaim;
	// Closes the dialog: without rejecting, or once the claim is rejected.
	onClose: () => void;
};

// The usual reasons, so the member sees at a glance what is wrong.
const REASONS = [
	'De bon is niet leesbaar',
	'Het bedrag klopt niet met de bon',
	'Dit is niet voor DAC',
	'Dit is al betaald',
	'Anders',
];

/**
 * RejectClaimDialog is "Declaratie afkeuren": why, and a word to the member, who gets both as a push. The dialog rejects
 * the claim itself (useRejectClaim) and closes once that is done; the database refuses a claim of your own.
 */
const RejectClaimDialog = ({
	claim,
	onClose,
}: RejectClaimDialogProps) => {
	const rejectClaim = useRejectClaim();
	// While its own save runs the dialog stays open: closed and opened again it would hold the values from before that
	// save, and saving those would undo it.
	const handleClose = () => {
		if (!rejectClaim.isPending) {
			onClose();
		}
	};
	const [reason, setReason] = useState(REASONS[0] ?? 'Anders');
	const [message, setMessage] = useState('');
	const firstName = getFirstName(claim.claimantName);

	const handleConfirm = () => rejectClaim.mutate({
		claimId: claim.id,
		claimantName: claim.claimantName,
		reason,
		message: message.trim() || undefined,
	}, { onSuccess: onClose });

	return (
		<Modal
			open
			onClose={handleClose}
			title="Declaratie afkeuren"
			text={`${claim.description} · ${formatEuros(claim.amount_cents)} · ${claim.claimantName} · ${claim.eventName}`}
			confirmLabel="Afkeuren"
			isConfirmPending={rejectClaim.isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Waarom">
				<Select
					items={REASONS.map((option) => ({ value: option }))}
					value={reason}
					onValueChange={(value) => setReason(value ?? 'Anders')}
				/>
			</Field>
			<Field label={`Bericht aan ${firstName}`}>
				<TextArea
					rows={3}
					maxLength={1000}
					placeholder="Kun je een scherpere foto sturen? Dan keur ik hem meteen goed."
					value={message}
					onValueChange={setMessage}
				/>
			</Field>
		</Modal>
	);
};

export default RejectClaimDialog;
