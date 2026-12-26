import { formatPeople } from '@/lib/formatPeople';
import FactList from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import { useSendAnnouncement } from '@/modules/notifications/data/notifications';
import { NOTIFICATION_KINDS } from '@/modules/notifications/lib/notificationKinds';

/**
 * SendAnnouncementDialog is the question before "Melding versturen" sends: how many members it reaches, the notification
 * as "Meldingen" will show it, and what a tap opens. A sent notification cannot be taken back, so it says so. Nobody can
 * know how many have a device that gets the push, so it gives no number for that. It sends the notification itself.
 */
const SendAnnouncementDialog = ({
	// The notification as it is sent (Announcement in notifications.ts).
	announcement,
	// The chosen roles in words ("Lid en Penningmeester"). Defaults to none: it goes to everyone.
	roleNames,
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
			<ul>
				<ListItem
					mark={{
						icon: NOTIFICATION_KINDS.announcements.icon,
						tone: 'muted',
					}}
					title={announcement.title}
					sub={announcement.text}
					value="Nu"
				/>
			</ul>
			<FactList
				variant="label-column"
				items={[
					{
						label: 'Bereikt',
						value: roleNames ? `${formatPeople(reach)}: ${roleNames}` : `${formatPeople(reach)} in de Discord-server`,
					},
					{
						label: 'Tik opent',
						value: announcement.url || 'Meldingen, waar de hele tekst staat',
					},
				]}
			/>
		</Modal>
	);
};

export default SendAnnouncementDialog;
