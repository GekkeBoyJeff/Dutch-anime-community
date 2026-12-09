'use client';

// 'use client' makes this dialog also run in the browser: it keeps the typed message in state.

import { useState } from 'react';

import { countEventList } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

// The dialog that deletes an event, from its ⋯ menu on "Overzicht" and "Concepten" and from the bottom of its form.
// Everyone on its list (with a spot or waiting) gets a notification that it does not go ahead, with an optional
// message. This dialog only asks; the page deletes the event (useDeleteEvent).

type DeleteEventDialogProps = {
	// The event to delete; the dialog is open while there is one. Defaults to none: closed.
	event?: LoadedEvent;
	// Whether the event is being deleted: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog closes without deleting.
	onClose: () => void;
	// Called with the message for the list (none when it was left empty) once it is confirmed; the page deletes the
	// event.
	onConfirm: (message?: string) => void;
};

// "De 3 aanmeldingen krijgen een melding": who on the event's list hears that it is deleted, in this dialog and in the
// form's "Evenement verwijderen".
export const formatWhoIsTold = (listCount: number): string => (listCount === 1
	? 'De aanmelding krijgt een melding'
	: `De ${listCount} aanmeldingen krijgen een melding`);

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

const DeleteEventDialog = ({
	event,
	isPending,
	onClose,
	onConfirm,
}: DeleteEventDialogProps) => {
	const [message, setMessage] = useState('');
	const eventId = event?.event.id;
	const [messageEventId, setMessageEventId] = useState(eventId);
	const listCount = event ? countEventList(event) : 0;

	// The message belongs to one event: another event, or none once the dialog closes, starts empty. Setting state
	// during the render, when the event changed, is React's way to follow a new value without an extra effect.
	if (eventId !== messageEventId) {
		setMessageEventId(eventId);
		setMessage('');
	}

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const facts = event ? [DATE_FORMAT.format(event.startsAt), event.event.place].filter(Boolean).join(' · ') : '';
	const whoIsTold = `${formatWhoIsTold(listCount)} dat het niet doorgaat.`;

	return (
		<Modal
			open={event !== undefined}
			onOpenChange={handleOpenChange}
			title={`${event?.event.name ?? ''} verwijderen?`}
			text={facts.charAt(0).toUpperCase() + facts.slice(1)}
			variant="danger"
			confirmLabel="Verwijderen"
			isConfirmDisabled={isPending}
			onConfirm={() => onConfirm(message.trim() || undefined)}
		>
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
		</Modal>
	);
};

export default DeleteEventDialog;
