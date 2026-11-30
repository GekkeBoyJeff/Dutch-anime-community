'use client';

// 'use client' makes this dialog also run in the browser: it keeps the reason being typed in state.

import { useState } from 'react';

import { formatWhen } from '@/lib/formatWhen';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Icon from '@/materials/basics/Icon/Icon';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { DossierMember, DossierTicket } from './loadDossier';

// The dialog that bans a member, from their dossier: from the button "Ban", or by itself, filled in, after a second
// red warn.

type BanDialogProps = {
	// The member to ban.
	member: DossierMember;
	// The reason it opens with: "Tweede rode warn" when it opens by itself after a second red warn. Defaults to empty,
	// as from the button "Ban".
	reason?: string;
	// The ticket it is about. Defaults to none.
	ticket?: DossierTicket;
	// Called when the dialog closes without a ban.
	onClose: () => void;
	// Called after the ban.
	onBanned: () => void;
};

// A ban has no end date and needs no second yes. With "Ook bannen in Discord" on, Amelia bans them there too and sends
// a DM with the reason (through the queue in the database).
const BanDialog = ({
	member,
	reason: startReason = '',
	ticket,
	onClose,
	onBanned,
}: BanDialogProps) => {
	const [reason, setReason] = useState(startReason);
	const [isAlsoInDiscord, setIsAlsoInDiscord] = useState(true);
	const [isSaving, setIsSaving] = useState(false);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = async () => {
		setIsSaving(true);

		const { error } = await getSupabase().rpc('ban_member', {
			target_member: member.id,
			reason: reason.trim(),
			target_ticket: ticket?.id,
			also_in_discord: isAlsoInDiscord,
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'Bannen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({
			title: isAlsoInDiscord
				? `Ban gegeven. Amelia bant ${member.name} in Discord en stuurt een DM.`
				: 'Ban gegeven.',
		});
		onBanned();
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title={`${member.name} bannen`}
			text="De ban geldt meteen."
			variant="danger"
			confirmLabel="Bannen"
			isConfirmDisabled={reason.trim() === '' || isSaving}
			onConfirm={handleConfirm}
			content={(
				<div className="leden-dialog">
					{ticket && (
						<div className="leden-dialog-ticket">
							<span
								className="leden-ticket-icon"
								aria-hidden="true"
							>
								<Icon name="file" />
							</span>
							<span className="leden-person-text">
								<span className="leden-person-name">{`Bij ${ticket.number}`}</span>
								<span className="leden-person-sub">{`${ticket.subject} · ${formatWhen(ticket.closedAt, false).toLowerCase()}`}</span>
							</span>
						</div>
					)}

					<Field label="Reden">
						<TextInput
							size="small"
							maxLength={200}
							value={reason}
							onChange={(change) => setReason(change.target.value)}
						/>
					</Field>

					<Switch
						label="Ook bannen in Discord"
						description="Amelia doet het en stuurt een DM met de reden"
						checked={isAlsoInDiscord}
						onCheckedChange={setIsAlsoInDiscord}
					/>

					<Alert
						variant="info"
						value={`Een ban heeft geen einddatum. Wil ${member.name} terug, dan vraagt die dat aan op de unban-server.`}
					/>
				</div>
			)}
		/>
	);
};

export default BanDialog;
