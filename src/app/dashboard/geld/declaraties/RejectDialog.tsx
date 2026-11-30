'use client';

// 'use client' makes this dialog also run in the browser: it keeps the chosen reason and the message in state.

import { useState } from 'react';

import { EUROS, getFirstName } from '@/lib/loadMoney';
import type { ClaimRow } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';

// "Declaratie afkeuren": why, and a word to the member, who gets both as a push. reject_expense_claim() does it in the
// database, and refuses a claim of your own.

type RejectDialogProps = {
	// The claim to reject.
	claim: ClaimRow;
	// Who claimed it ("Name Surname").
	claimantName: string;
	// What it was for ("Dutch Comic Con winter", "Algemeen").
	eventName: string;
	// Called when the dialog is closed without rejecting.
	onClose: () => void;
	// Called after the claim is rejected.
	onRejected: () => void;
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
	claimantName,
	eventName,
	onClose,
	onRejected,
}: RejectDialogProps) => {
	const [reason, setReason] = useState(REASONS[0] ?? 'Anders');
	const [message, setMessage] = useState('');
	const firstName = getFirstName(claimantName);

	const handleReject = async () => {
		const { error } = await getSupabase().rpc('reject_expense_claim', {
			target_claim: claim.id,
			reason,
			message: message.trim() || undefined,
		});

		if (error) {
			notify({
				type: 'error',
				title: 'Niet afgekeurd. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Afgekeurd. ${firstName} krijgt een melding met de reden.` });
		onRejected();
	};

	return (
		<Modal
			open
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title="Declaratie afkeuren"
			text={`${claim.description} · ${EUROS.format(claim.amount_cents / 100)} · ${claimantName} · ${eventName}`}
			confirmLabel="Afkeuren"
			onConfirm={handleReject}
			className="money-form"
			content={(
				<>
					<Field label="Waarom">
						<Select
							size="small"
							options={REASONS.map((option) => ({ value: option }))}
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
				</>
			)}
		/>
	);
};

export default RejectDialog;
