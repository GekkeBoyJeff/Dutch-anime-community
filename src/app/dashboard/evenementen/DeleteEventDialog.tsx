'use client';

// 'use client' makes this dialog also run in the browser: it keeps the typed message in state and deletes from there.

import { useState } from 'react';

import { getImagePaths } from '@/lib/imageWidths.mjs';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

// The dialog that deletes an event, from its ⋯ menu on "Overzicht" and "Concepten" and from the bottom of its form.
// Everyone on its list (with a spot or waiting) gets a notification that it does not go ahead, with an optional
// message.

type DeleteEventDialogProps = {
	// The event to delete; the dialog is open while there is one. Defaults to none: closed.
	event?: LoadedEvent;
	// Called when the dialog closes without deleting.
	onClose: () => void;
	// Called after the event is gone.
	onDeleted: () => void;
};

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

const DeleteEventDialog = ({
	event,
	onClose,
	onDeleted,
}: DeleteEventDialogProps) => {
	const [message, setMessage] = useState('');
	const listCount = event ? event.signedUp + event.offered + event.waiting : 0;

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			setMessage('');
			onClose();
		}
	};

	// The database tells the list and deletes the event in one step (delete_event), so nobody is told about an event
	// that stays. The photo is removed from Storage after that.
	const handleConfirm = async () => {
		if (!event) {
			return;
		}

		const supabase = getSupabase();
		const { error } = await supabase.rpc('delete_event', {
			target_event: event.event.id,
			message: message.trim() || undefined,
		});

		if (error) {
			notify({
				title: 'Verwijderen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		if (event.event.photo_path) {
			// The photo goes with its widths.
			await supabase.storage.from('event-photos').remove(getImagePaths(event.event.photo_path));
		}

		const told = listCount === 1 ? 'De aanmelding kreeg een melding.' : `De ${listCount} aanmeldingen kregen een melding.`;

		notify({ title: listCount > 0 ? `${event.event.name} is verwijderd. ${told}` : `${event.event.name} is verwijderd.` });
		setMessage('');
		onDeleted();
	};

	const facts = event ? [DATE_FORMAT.format(event.startsAt), event.event.place].filter(Boolean).join(' · ') : '';
	const whoIsTold = listCount === 1
		? 'De aanmelding krijgt een melding dat het niet doorgaat.'
		: `De ${listCount} aanmeldingen krijgen een melding dat het niet doorgaat.`;

	return (
		<Modal
			open={event !== undefined}
			onOpenChange={handleOpenChange}
			title={`${event?.event.name ?? ''} verwijderen?`}
			text={facts.charAt(0).toUpperCase() + facts.slice(1)}
			variant="danger"
			confirmLabel="Verwijderen"
			onConfirm={handleConfirm}
			content={(
				<>
					<Alert
						variant="error"
						value={listCount > 0
							? `${whoIsTold} Het verdwijnt van de site en uit de agenda. Dit kan niet terug.`
							: 'Het verdwijnt van de site en uit de agenda. Dit kan niet terug.'}
					/>
					{listCount > 0 && (
						<Field label="Bericht erbij (niet verplicht)">
							<TextArea
								size="small"
								rows={3}
								value={message}
								onChange={(change) => setMessage(change.target.value)}
							/>
						</Field>
					)}
				</>
			)}
		/>
	);
};

export default DeleteEventDialog;
