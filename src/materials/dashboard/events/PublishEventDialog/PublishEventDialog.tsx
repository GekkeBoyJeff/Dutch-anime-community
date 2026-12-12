// PublishEventDialog is the question before an event goes live, from its page and from its form: where the event will
// appear (the agenda, and a notification for whoever has those switched on). Nothing is posted in Discord, so it says
// to share the link yourself.

import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';

export type PublishEventDialogProps = {
	// The name of the event, in the question ("Samen naar de bios publiceren?").
	name: string;
	// Whether the dialog is open.
	open: boolean;
	// Whether the event is being published: "Publiceren" shows a spinner then.
	isPending: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called when "Publiceren" is pressed; the page publishes the event and closes the dialog.
	onConfirm: () => void;
};

const PublishEventDialog = ({
	name,
	open,
	isPending,
	onClose,
	onConfirm,
}: PublishEventDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`${name} publiceren?`}
			text="Er komt niets vanzelf in Discord. Wil je het daar delen, kopieer dan de link."
			confirmLabel="Publiceren"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		>
			<ul>
				<li>
					<ListItem
						title="Op de site, in de agenda"
						sub="Iedereen kan zich aanmelden"
						icon="calendar"
					/>
				</li>
				<li>
					<ListItem
						title="Een melding"
						sub="Voor wie meldingen voor evenementen aan heeft"
						icon="bell"
					/>
				</li>
			</ul>
		</Modal>
	);
};

export default PublishEventDialog;
