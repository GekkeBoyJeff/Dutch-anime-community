// RejectClaimDialog is "Declaratie afkeuren": why, and a word to the member, who gets both as a push. This dialog only
// asks; the page rejects the claim (useRejectClaim), and the database refuses a claim of your own.

import { useState } from 'react';

import type { MoneyClaim } from '@/data/money/claims';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/members/getFirstName';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';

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
	// Shows a spinner on the confirm button while the claim is rejected.
	isPending: boolean;
	// Closes the dialog and keeps the claim as it is.
	onClose: () => void;
	// Rejects the claim, with the reason and the word to the member.
	onConfirm: (rejection: ClaimRejection) => void;
};

// The usual reasons, so the member sees at a glance what is wrong.
const REASONS = [
	'De bon is niet leesbaar',
	'Het bedrag klopt niet met de bon',
	'Dit is niet voor DAC',
	'Dit is al betaald',
	'Anders',
];

const RejectClaimDialog = ({
	claim,
	isPending,
	onClose,
	onConfirm,
}: RejectClaimDialogProps) => {
	const [reason, setReason] = useState(REASONS[0] ?? 'Anders');
	const [message, setMessage] = useState('');
	const firstName = getFirstName(claim.claimantName);

	const handleConfirm = () => onConfirm({
		claimId: claim.id,
		claimantName: claim.claimantName,
		reason,
		message: message.trim() || undefined,
	});

	return (
		<Modal
			open
			onClose={onClose}
			title="Declaratie afkeuren"
			text={`${claim.description} · ${formatEuros(claim.amount_cents)} · ${claim.claimantName} · ${claim.eventName}`}
			confirmLabel="Afkeuren"
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Waarom">
				<Select
					size="small"
					items={REASONS.map((option) => ({ value: option }))}
					value={reason}
					onValueChange={(value) => setReason(value ?? 'Anders')}
				/>
			</Field>
			<Field label={`Bericht aan ${firstName}`}>
				<TextArea
					size="small"
					rows={3}
					maxLength={1000}
					placeholder="Kun je een scherpere foto sturen? Dan keur ik hem meteen goed."
					value={message}
					onChange={(change) => setMessage(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default RejectClaimDialog;
