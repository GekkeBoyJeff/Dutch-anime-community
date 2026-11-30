// What: loads the signed-in member's newest notifications, shaped as rows for NotificationList.
// Why: the bell's panel (layout.tsx) and the phone's "Meldingen" page both show this list, so they load it the same
// way. The other modules write notifications from the database; RLS lets a member read only their own.
// Use: loadNotifications().then(setNotifications);

import { countDaysAgo, formatWhen } from '@/lib/formatWhen';
import { getSupabase } from '@/lib/supabase';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';
import type { Database } from '@/types/database.types';

type NotificationKind = Database['public']['Enums']['notification_kind'];

// The icon before a notification, after what it is about.
const KIND_ICONS: Record<NotificationKind, IconName> = {
	events: 'calendar',
	reminders: 'clock',
	waitlist: 'users',
	surveys: 'list',
	moderation: 'flag',
	expense_claims: 'euro',
	internal_roles: 'shield',
	content: 'file',
};

// How many of the newest notifications the list shows.
const NOTIFICATION_LIMIT = 50;

const MILLISECONDS_PER_MINUTE = 60 * 1000;

// When a notification came: "Nu", "10 min" or "3 uur" today, else "Gisteren" or "17 nov".
const formatAgo = (createdAt: string, now: Date): string => {
	const moment = new Date(createdAt);

	if (countDaysAgo(moment, now) !== 0) {
		return formatWhen(createdAt, false);
	}

	const minutes = Math.floor((now.getTime() - moment.getTime()) / MILLISECONDS_PER_MINUTE);

	if (minutes < 1) {
		return 'Nu';
	}

	if (minutes < 60) {
		return `${minutes} min`;
	}

	return `${Math.floor(minutes / 60)} uur`;
};

// Newest first; isNew is a notification the member has not read yet.
export const loadNotifications = async (): Promise<NotificationListItem[]> => {
	const { data, error } = await getSupabase()
		.from('notifications')
		.select('id, kind, title, body, href, created_at, read_at')
		.order('created_at', { ascending: false })
		.limit(NOTIFICATION_LIMIT);

	if (error) {
		throw error;
	}

	const now = new Date();

	return data.map((row) => ({
		id: row.id,
		title: row.title,
		text: row.body ?? undefined,
		icon: KIND_ICONS[row.kind],
		when: formatAgo(row.created_at, now),
		isToday: countDaysAgo(new Date(row.created_at), now) === 0,
		isNew: row.read_at === null,
		url: row.href ?? undefined,
	}));
};
