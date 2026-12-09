'use client';

// 'use client' makes this dialog also run in the browser: it keeps the chosen reason and the message in state.

import { useState } from 'react';

import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/loadMoney';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { MoneyClaim } from '../_data/loadClaims';
import type { ClaimRejection } from '../_data/useRejectClaim';

// "Declaratie afkeuren": why, and a word to the member, who gets both as a push. This dialog only asks; the page
// rejects the claim (useRejectClaim), and the database refuses a claim of your own.

type RejectDialogProps = {
	// The claim to reject.
	claim: MoneyClaim;
	// Whether the claim is being rejected: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog is closed without rejecting.
	onClose: () => void;
	// Called with the reason and the word to the member once it is confirmed; the page rejects the claim.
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

const RejectDialog = ({
	claim,
	isPending,
	onClose,
	onConfirm,
}: RejectDialogProps) => {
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
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title="Declaratie afkeuren"
			text={`${claim.description} · ${formatEuros(claim.amount_cents)} · ${claim.claimantName} · ${claim.eventName}`}
			confirmLabel="Afkeuren"
			isConfirmDisabled={isPending}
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

export default RejectDialog;
