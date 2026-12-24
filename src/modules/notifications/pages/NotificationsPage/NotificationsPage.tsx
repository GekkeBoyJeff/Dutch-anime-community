'use client';

import { useQuery } from '@tanstack/react-query';

import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import NotificationList from '@/modules/notifications/components/NotificationList/NotificationList';
import { notificationsQuery, useMarkNotificationsRead, useMarkShownNotificationsRead } from '@/modules/notifications/data/notifications';

/**
 * NotificationsPage is "Meldingen", at /dashboard/meldingen/: your notifications as a page of their own, where the bell
 * on a phone and a tablet leads (a computer opens them in NotificationsPanel, beside the menu). Which kinds you get as
 * a push is set in "Jij › Meldingen".
 */
const NotificationsPage = () => {
	const notifications = useQuery(notificationsQuery());
	const markRead = useMarkNotificationsRead();
	useMarkShownNotificationsRead(notifications.data);

	return (
		<DashboardPage
			title="Meldingen"
			query={notifications}
			failedText="Je meldingen zijn niet geladen."
		>
			{(items) => (
				<NotificationList
					items={items}
					// Opening a notification counts as reading it.
					onItemOpen={(id) => markRead.mutate(id)}
				/>
			)}
		</DashboardPage>
	);
};

export default NotificationsPage;
