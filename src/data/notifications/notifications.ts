// The signed-in member's notifications: the bell's panel (NotificationsPanel) and the phone's "Meldingen" page
// (NotificationsPage) both show them and mark them read, so they share one query and its cache: what one loaded, the
// other shows at once. The other modules write notifications from the database; RLS lets a member read only their own,
// and change only their read_at.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { countDaysAgo, formatWhen } from '@/lib/formatDates';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';
import type { Enums } from '@/types/database.types';

// The icon before a notification, after what it is about.
const KIND_ICONS: Record<Enums<'notification_kind'>, IconName> = {
	events: 'calendar',
	reminders: 'clock',
	waitlist: 'users',
	surveys: 'list',
	moderation: 'flag',
	expense_claims: 'euro',
	internal_roles: 'shield',
	content: 'file',
	mail: 'mail',
};

// How many of the newest notifications the list shows.
const NOTIFICATION_LIMIT = 50;

const MILLISECONDS_PER_MINUTE = 60 * 1000;

// When a notification of today came: "Nu", "10 min" or "3 uur".
const formatAgo = (createdAt: string, now: Date): string => {
	const minutes = Math.floor((now.getTime() - new Date(createdAt).getTime()) / MILLISECONDS_PER_MINUTE);

	if (minutes < 1) {
		return 'Nu';
	}

	if (minutes < 60) {
		return `${minutes} min`;
	}

	return `${Math.floor(minutes / 60)} uur`;
};

// Newest first, shaped as rows for NotificationList; isNew is a notification the member has not read yet.
const loadNotifications = async (): Promise<NotificationListItem[]> => {
	const { data } = await getSupabase()
		.from('notifications')
		.select('id, kind, title, body, href, created_at, read_at')
		.order('created_at', { ascending: false })
		.limit(NOTIFICATION_LIMIT)
		.throwOnError();
	const now = new Date();

	return data.map((row) => {
		const isToday = countDaysAgo(row.created_at, now) === 0;

		return {
			id: row.id,
			title: row.title,
			text: row.body ?? undefined,
			icon: KIND_ICONS[row.kind],
			when: isToday ? formatAgo(row.created_at, now) : formatWhen(row.created_at, 'day'),
			isToday,
			isNew: row.read_at === null,
			url: row.href ?? undefined,
		};
	});
};

export const notificationsQuery = () => queryOptions({
	queryKey: ['notifications'],
	queryFn: loadNotifications,
});

// Marks one notification read when it is opened, or all of them ("Alles gelezen") with undefined. Without a filter on
// the member: RLS already keeps it to their own.
export const useMarkNotificationsRead = () => useSave({
	save: (id?: number) => {
		const unread = getSupabase()
			.from('notifications')
			.update({ read_at: new Date().toISOString() })
			.is('read_at', null);

		return (id === undefined ? unread : unread.eq('id', id)).throwOnError();
	},
	failure: (_error, id) => (id === undefined
		? 'Je meldingen staan nog op ongelezen. Probeer het opnieuw.'
		: 'Deze melding staat nog op ongelezen.'),
	refresh: [notificationsQuery().queryKey],
});
