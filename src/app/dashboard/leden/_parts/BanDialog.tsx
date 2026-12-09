'use client';

// 'use client' makes this dialog also run in the browser: it keeps the reason being typed in state.

import { useState } from 'react';

import { formatWhen } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Icon from '@/materials/basics/Icon/Icon';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { DossierMember, DossierTicket } from '../lid/_data/loadDossier';
import type { NewBan } from '../lid/_data/useBanMember';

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
	// Whether the ban is being given: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog closes without a ban.
	onClose: () => void;
	// Called with the ban once it is confirmed; the page bans (useBanMember).
	onConfirm: (ban: NewBan) => void;
};

// A ban has no end date and needs no second yes. With "Ook bannen in Discord" on, Amelia bans them there too and sends
// a DM with the reason (through the queue in the database).
const BanDialog = ({
	member,
	reason: startReason = '',
	ticket,
	isPending,
	onClose,
	onConfirm,
}: BanDialogProps) => {
	const [reason, setReason] = useState(startReason);
	const [isAlsoInDiscord, setIsAlsoInDiscord] = useState(true);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = () => onConfirm({
		member,
		reason: reason.trim(),
		ticket,
		isAlsoInDiscord,
	});

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title={`${member.name} bannen`}
			text="De ban geldt meteen."
			variant="danger"
			confirmLabel="Bannen"
			isConfirmDisabled={reason.trim() === '' || isPending}
			onConfirm={handleConfirm}
			className="dossier-dialog"
		>
			{ticket && (
				<div className="dossier-dialog-ticket">
					<span
						className="dossier-dialog-ticket-icon"
						aria-hidden="true"
					>
						<Icon name="file" />
					</span>
					<span className="dossier-dialog-ticket-text">
						<span className="dossier-dialog-ticket-name">{`Bij ${ticket.number}`}</span>
						<span className="dossier-dialog-ticket-sub">{`${ticket.subject} · ${formatWhen(ticket.closedAt, 'day').toLowerCase()}`}</span>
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
		</Modal>
	);
};

export default BanDialog;
