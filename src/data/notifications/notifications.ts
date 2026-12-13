// The signed-in member's notifications: the bell's panel (NotificationsPanel) and the "Meldingen" page
// (NotificationsPage) both show them and mark them read, so they share one query and its cache: what one loaded, the
// other shows at once. A member has no bell: the event a notification is about reads it when it opens. The other
// modules write notifications from the database; RLS lets a member read only their own, and change only their read_at.

import { queryOptions } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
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

// The unread ones, newest first, shaped as rows for NotificationList. A notification goes once it is read: it leaves
// the list, and the nightly clean-up deletes it (migration remove_old_personal_data).
const loadNotifications = async (): Promise<NotificationListItem[]> => {
	const { data } = await getSupabase()
		.from('notifications')
		.select('id, kind, title, body, href, created_at')
		.is('read_at', null)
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
			url: row.href ?? undefined,
		};
	});
};

export const notificationsQuery = () => queryOptions({
	queryKey: ['notifications'],
	queryFn: loadNotifications,
});

// Which of the member's unread notifications a save marks read: those with these ids, or those that lead to this
// address. Without either, all of them.
type NotificationFilter = {
	ids?: number[];
	href?: string;
};

// Marks the unread notifications that match the filter read. Without a filter on the member: RLS already keeps it to
// their own.
const markRead = ({ ids, href }: NotificationFilter) => {
	let unread = getSupabase()
		.from('notifications')
		.update({ read_at: new Date().toISOString() })
		.is('read_at', null);

	if (ids) {
		unread = unread.in('id', ids);
	}

	if (href) {
		unread = unread.eq('href', href);
	}

	return unread.throwOnError();
};

// Marks one notification read when it is opened, or all of them ("Alles gelezen") with undefined; they leave the list
// at once.
export const useMarkNotificationsRead = () => useSave({
	save: (id?: number) => markRead({ ids: id === undefined ? undefined : [id] }),
	failure: (_error, id) => (id === undefined
		? 'Je meldingen staan nog op ongelezen. Probeer het opnieuw.'
		: 'Deze melding staat nog op ongelezen.'),
	refresh: [notificationsQuery().queryKey],
});

// Marks read the notifications that lead to one event's page, when a member opens that event: a member has no bell, so
// the dot on "Evenementen" stays until then (src/data/menuCounts.ts). The database writes that page into a
// notification as its link (private.event_page_url()), the address buildEventPageUrl() builds.
export const useMarkEventNotificationsRead = () => useSave({
	save: (eventId: number) => markRead({ href: buildEventPageUrl(eventId) }),
	refresh: [notificationsQuery().queryKey],
});

// A notification without a link cannot be opened, so being shown counts as reading it: once a list shows one, it is
// marked read. The list does not load again, so it stays on screen now and is gone the next time. Pass the items only
// while they are on screen: the bell's panel keeps them in the cache while it is closed.
export const useMarkShownNotificationsRead = (items: NotificationListItem[] | undefined) => {
	const markShown = useSave({
		save: (ids: number[]) => markRead({ ids }),
		refresh: [],
	});
	const shownIds = (items ?? []).filter((item) => !item.url).map((item) => item.id);
	const shownKey = shownIds.join(',');
	const markShownNow = useEffectEvent(() => markShown.mutate(shownIds));

	// Shown is something outside React (the screen) that the database is kept in step with, which is what an effect is
	// for. Marking twice (React's strict mode in development) changes nothing.
	useEffect(() => {
		if (shownKey !== '') {
			markShownNow();
		}
	}, [shownKey]);
};
