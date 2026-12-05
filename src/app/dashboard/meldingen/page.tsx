'use client';

// 'use client' makes this page also run in the browser: it loads your notifications there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getSupabase } from '@/lib/supabase';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';

import { loadNotifications } from '../loadNotifications';

// "Meldingen", at /dashboard/meldingen/: your notifications as a page of their own, where the bell on a phone leads (a
// tablet and a computer open them in a panel beside the menu, in layout.tsx). Which kinds you get as a push is set in
// "Jij › Meldingen".

const NotificationsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	// The notifications, undefined while they load.
	const [items, setItems] = useState<NotificationListItem[]>();
	const [hasFailed, setHasFailed] = useState(false);

	const showNotifications = useCallback(() => {
		loadNotifications().then(setItems).catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showNotifications();
	}, [showNotifications]);

	const handleRetry = () => {
		setHasFailed(false);
		showNotifications();
	};

	// Opening a notification counts as reading it. RLS lets a member change only their own, and only read_at.
	const handleItemOpen = async (id: number) => {
		const { error } = await getSupabase()
			.from('notifications')
			.update({ read_at: new Date().toISOString() })
			.eq('id', id)
			.is('read_at', null);

		if (error) {
			notify({
				type: 'error',
				title: 'Deze melding staat nog op ongelezen.',
			});
		}
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title="Meldingen"
			/>

			{hasFailed && (
				<InlineError
					text="Je meldingen zijn niet geladen."
					onRetry={handleRetry}
				/>
			)}

			{items && (
				<NotificationList
					items={items}
					onItemOpen={handleItemOpen}
				/>
			)}
		</>
	);
};

export default NotificationsPage;
