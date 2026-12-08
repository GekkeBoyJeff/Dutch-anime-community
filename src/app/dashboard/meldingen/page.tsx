'use client';

// 'use client' makes this page also run in the browser: it loads your notifications there, with your session.

import { useQuery } from '@tanstack/react-query';

import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';

import { notificationsQuery } from '../_data/loadNotifications';
import { useMarkNotificationsRead } from '../_data/useMarkNotificationsRead';

// "Meldingen", at /dashboard/meldingen/: your notifications as a page of their own, where the bell on a phone leads (a
// tablet and a computer open them in a panel beside the menu, in layout.tsx). Which kinds you get as a push is set in
// "Jij › Meldingen".

const NotificationsPage = () => {
	const notifications = useQuery(notificationsQuery());
	const markRead = useMarkNotificationsRead();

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
