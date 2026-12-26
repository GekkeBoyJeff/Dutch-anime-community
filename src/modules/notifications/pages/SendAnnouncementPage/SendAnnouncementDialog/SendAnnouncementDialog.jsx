import { formatPeople } from '@/lib/formatPeople';
import Modal from '@/materials/components/Modal/Modal';
import { useSendAnnouncement } from '@/modules/notifications/data/notifications';
import AnnouncementPreview from '@/modules/notifications/pages/SendAnnouncementPage/AnnouncementPreview/AnnouncementPreview';

/**
 * SendAnnouncementDialog is the question before "Melding versturen" sends: how many members it reaches, the notification
 * as "Meldingen" will show it, who it goes to and what a tap opens. A sent notification cannot be taken back, so it says
 * so. Nobody can know how many have a device that gets the push, so it gives no number for that. It sends the
 * notification itself.
 */
const SendAnnouncementDialog = ({
	// The notification as it is sent (Announcement in notifications.ts).
	announcement,
	// Who it goes to, in words ("Lid en Penningmeester", or the words of "Iedereen").
	recipients,
	// How many members it reaches.
	reach,
	// Closes the dialog without sending.
	onClose,
	// Called once it is sent, to empty the page.
	onSent,
}) => {
	const send = useSendAnnouncement();

	return (
		<Modal
			open
			onClose={onClose}
			title={`Naar ${formatPeople(reach)} versturen?`}
			text="Een verstuurde melding haal je niet terug."
			confirmLabel="Versturen"
			confirmIcon="send"
			cancelLabel="Terug"
			isConfirmDisabled={reach === 0}
			isConfirmPending={send.isPending}
			onConfirm={() => send.mutateAsync(announcement, { onSuccess: onSent })}
		>
			<AnnouncementPreview
				title={announcement.title}
				text={announcement.text}
				recipients={recipients}
				url={announcement.url}
			/>
		</Modal>
	);
};

export default SendAnnouncementDialog;
