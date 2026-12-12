// DeleteEventDialog is the dialog that deletes an event, from its ⋯ menu on "Overzicht" and "Concepten" and from the
// bottom of its form. Everyone on its list (with a spot or waiting) gets a notification that it does not go ahead, with
// an optional message. This dialog only asks; the page deletes the event (useDeleteEvent).

import { useState } from 'react';

import { countEventList } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import { formatDate } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

export type DeleteEventDialogProps = {
	// The event to delete; the dialog is open while there is one. Defaults to none: closed.
	event?: LoadedEvent;
	// Whether the event is being deleted: the button in the dialog shows a spinner then.
	isPending: boolean;
	// Called when the dialog closes without deleting.
	onClose: () => void;
	// Called with the message for the list (none when it was left empty) once it is confirmed; the page deletes the
	// event.
	onConfirm: (message?: string) => void;
};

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

	const facts = event ? [formatDate(event.startsAt, 'weekdayShortDay'), event.event.place].filter(Boolean).join(' · ') : '';
	const whoIsTold = listCount === 1
		? 'De aanmelding krijgt een melding dat het niet doorgaat.'
		: `De ${listCount} aanmeldingen krijgen een melding dat het niet doorgaat.`;

	return (
		<Modal
			open={event !== undefined}
			onClose={onClose}
			title={`${event?.event.name ?? ''} verwijderen?`}
			text={facts.charAt(0).toUpperCase() + facts.slice(1)}
			variant="danger"
			confirmLabel="Verwijderen"
			isConfirmPending={isPending}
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
