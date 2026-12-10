// The bell's panel beside the menu: the member's notifications, "Alles gelezen" while some are new, and the way to
// what they get in "Jij › Meldingen". It loads them once it opens; what was loaded before, here or on "Meldingen", shows
// at once. The dashboard's layout holds it, on a tablet and a computer; a phone opens "Meldingen" as a page.

import { Dialog } from '@base-ui/react/dialog';
import { useQuery } from '@tanstack/react-query';

import { notificationsQuery, useMarkNotificationsRead } from '@/data/notifications/notifications';
import { OWN_PAGE_URLS } from '@/lib/dashboardModules';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import InlineError from '@/materials/components/InlineError/InlineError';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';

type NotificationsPanelProps = {
	// Whether the panel is open.
	open: boolean;
	// Called with the new state when the panel opens or closes.
	onOpenChange: (open: boolean) => void;
};

const NotificationsPanel = ({
	open,
	onOpenChange,
}: NotificationsPanelProps) => {
	const notifications = useQuery({
		...notificationsQuery(),
		enabled: open,
	});
	const markRead = useMarkNotificationsRead();
	const items = notifications.data;
	const hasUnread = items?.some((item) => item.isNew) ?? false;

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
					className="dashboard-shell-notifications"
					data-colorset="white"
				>
					<div className="dashboard-shell-notifications-head">
						<Title
							value="Meldingen"
							size={4}
							element={Dialog.Title}
						/>
						{hasUnread && (
							<Interactive
								value="Alles gelezen"
								onClick={() => markRead.mutate(undefined)}
							/>
						)}
					</div>
					{items === undefined && notifications.isError && (
						<InlineError
							text="Je meldingen zijn niet geladen."
							onRetry={() => notifications.refetch()}
						/>
					)}
					{items && (
						<NotificationList
							items={items}
							onItemOpen={handleItemOpen}
						/>
					)}
					<Interactive
						url={OWN_PAGE_URLS.notifications}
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
