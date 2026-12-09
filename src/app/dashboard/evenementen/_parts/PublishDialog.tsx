'use client';

// 'use client' makes this dialog also run in the browser: it opens and closes on a click of the page that holds it.

import ListItem from '@/materials/basics/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';

// The question before an event goes live, from its page and from its form: where the event will appear (the agenda,
// and a notification for whoever has those switched on). Nothing is posted in Discord, so it says to share the link
// yourself.

type PublishDialogProps = {
	// The name of the event, in the question ("Samen naar de bios publiceren?").
	name: string;
	// Whether the dialog is open.
	open: boolean;
	// Whether the event is being published: "Publiceren" is off then.
	isPending: boolean;
	// Called when the dialog opens or closes.
	onOpenChange: (open: boolean) => void;
	// Called when "Publiceren" is pressed; the page publishes the event and closes the dialog.
	onConfirm: () => void;
};

const PublishDialog = ({
	name,
	open,
	isPending,
	onOpenChange,
	onConfirm,
}: PublishDialogProps) => {
	return (
		<Modal
			open={open}
			onOpenChange={onOpenChange}
			title={`${name} publiceren?`}
			text="Er komt niets vanzelf in Discord. Wil je het daar delen, kopieer dan de link."
			confirmLabel="Publiceren"
			isConfirmDisabled={isPending}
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

export default PublishDialog;
