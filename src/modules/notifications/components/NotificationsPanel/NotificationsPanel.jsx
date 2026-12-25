import { Dialog } from '@base-ui/react/dialog';
import { useQuery } from '@tanstack/react-query';

import { NOTIFICATION_SETTINGS_URL } from '@/lib/urls/buildOwnUrls';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import NotificationList from '@/modules/notifications/components/NotificationList/NotificationList';
import { notificationsQuery, useMarkNotificationsRead, useMarkShownNotificationsRead } from '@/modules/notifications/data/notifications';

export type NotificationsPanelProps = {
	// Whether the panel is open.
	open: boolean;
	// Called with the new state when the panel opens or closes.
	onOpenChange: (open: boolean) => void;
};

/**
 * NotificationsPanel is the bell's panel beside the menu: the member's unread notifications, "Alles gelezen" while
 * there are some, and the way to what they get in "Jij › Meldingen". It loads them once it opens; what was loaded
 * before, here or on "Meldingen", shows at once. The dashboard's layout holds it, for the bell on a computer; a phone
 * and a tablet open "Meldingen" as a page.
 */
const NotificationsPanel = ({
	open,
	onOpenChange,
}: NotificationsPanelProps) => {
	const notifications = useQuery({
		...notificationsQuery(),
		enabled: open,
	});
	const markRead = useMarkNotificationsRead();
	useMarkShownNotificationsRead(open ? notifications.data : undefined);
	const hasItems = (notifications.data?.length ?? 0) > 0;

	// Opening a notification leads away, so the panel closes; it also counts as read.
	const handleItemOpen = (id: number) => {
		onOpenChange(false);
		markRead.mutate(id);
	};

	return (
		<Dialog.Root
			open={open}
			modal={false}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Popup
					className="notifications-panel"
					data-colorset="white"
				>
					<div className="notifications-panel-head">
						<Title
							value="Meldingen"
							size={4}
							element={Dialog.Title}
						/>
						{hasItems && (
							<Interactive
								value="Alles gelezen"
								onClick={() => markRead.mutate(undefined)}
							/>
						)}
					</div>
					<QueryContent
						query={notifications}
						failedText="Je meldingen zijn niet geladen."
					>
						{(items) => (
							<NotificationList
								items={items}
								onItemOpen={handleItemOpen}
							/>
						)}
					</QueryContent>
					<Interactive
						url={NOTIFICATION_SETTINGS_URL}
						onClick={() => onOpenChange(false)}
					>
						<Icon name="sliders" />
						Wat je krijgt, in Jij › Meldingen
					</Interactive>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default NotificationsPanel;
