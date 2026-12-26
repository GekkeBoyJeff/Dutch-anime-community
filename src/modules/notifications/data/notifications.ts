// The signed-in member's notifications: the bell's panel (NotificationsPanel) and the "Meldingen" page
// (NotificationsPage) both show them and mark them read, so they share one query and its cache: what one loaded, the
// other shows at once. A member has no bell: the event a notification is about reads it when it opens, and a push
// without a link opens "Meldingen" (src/sw.js). The other modules write notifications from the database, and so does
// "Melding versturen" below, through send_announcement(); RLS lets a member read only their own, and change only their
// read_at.

import { queryOptions } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { countDaysAgo, formatWhen } from '@/lib/formatDates';
import { formatPeople } from '@/lib/formatPeople';
import { NOTIFICATION_KINDS } from '@/modules/notifications/lib/notificationKinds';
import type { Enums } from '@/types/database.types';
import type { IconName } from '@/types/shapeNames';

// One unread notification as a row of NotificationList, under the bell and on "Meldingen". loadNotifications makes it
// from a row of the table notifications.
export type NotificationListItem = {
	// Unique in the list.
	id: number;
	// What happened ("Je declaratie is betaald").
	title: string;
	// One line under it with the details ("Treinkaartje · € 18,40").
	text?: string;
	// The icon in the small square before it, after what the notification is about.
	icon?: IconName;
	// When it came, as the list writes it ("10 min", "Gisteren", "17 nov").
	when: string;
	// It came today: it stands under "Vandaag", the others under "Eerder".
	isToday: boolean;
	// Where it leads, in the dashboard or on the site. Without it, pressing the row only marks it as read.
	url?: string;
};

// How many of the newest notifications the list shows.
const NOTIFICATION_LIMIT = 50;

// The unread ones, newest first, shaped as rows for NotificationList. A notification goes once it is read: it leaves
// the list, and the nightly clean-up deletes it, as it deletes every notification 30 days after it came, read or not
// (migration remove_old_notifications).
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
			// A kind newer than this code (its migration runs before the new site is copied, and a tab may stay open on
			// the old one) shows without an icon instead of failing the whole list.
			icon: NOTIFICATION_KINDS[row.kind]?.icon as IconName | undefined,
			when: formatWhen(row.created_at, 'ago'),
			isToday,
			url: row.href ?? undefined,
		};
	});
};

export const notificationsQuery = () => queryOptions({
	queryKey: ['notifications'],
	queryFn: loadNotifications,
});

// Which of the member's unread notifications a save marks read: those with these ids, or those about this event.
// Without either, all of them.
type NotificationFilter = {
	ids?: number[];
	eventId?: number;
};

// Marks the unread notifications that match the filter read. Without a filter on the member: RLS already keeps it to
// their own.
const markRead = ({ ids, eventId }: NotificationFilter) => {
	let unread = getSupabase()
		.from('notifications')
		.update({ read_at: new Date().toISOString() })
		.is('read_at', null);

	if (ids) {
		unread = unread.in('id', ids);
	}

	if (eventId !== undefined) {
		unread = unread.eq('event_id', eventId);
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

// Marks read the notifications about one event (notifications.event_id), when a member opens that event: a member has
// no bell, so the dot on "Evenementen" stays until then (src/modules/dashboard/data/menuCounts.ts).
export const useMarkEventNotificationsRead = () => useSave({
	save: (eventId: number) => markRead({ eventId }),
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

// Who a notification from "Melding versturen" goes to: the members of these ranks and of these internal roles, in the
// Discord server and with an account. "Iedereen" is all seven ranks.
export type AnnouncementAudience = {
	ranks: Enums<'member_rank'>[];
	internalRoles: Enums<'internal_role'>[];
};

// A notification from "Melding versturen", and who it goes to.
export type Announcement = AnnouncementAudience & {
	// The title, as a push and the bell show it.
	title: string;
	// The text under it.
	text: string;
	// The page a tap opens, a path of this site ('/regels/'); '' for none, and then a tap opens "Meldingen".
	url: string;
};

// How many members a notification to this audience reaches, for the dialog before it is sent. The database answers the
// Oyabun alone, and counts with the rule the send uses, so the number is the number of members the send reaches. Loaded
// by the click on "Versturen", so the dialog does not change while it is open.
export const loadAnnouncementReach = async ({ ranks, internalRoles }: AnnouncementAudience): Promise<number> => {
	const { data } = await getSupabase()
		.rpc('count_announcement_audience', {
			ranks,
			internal_roles: internalRoles,
		}, { get: true })
		.throwOnError();

	return data;
};

// Sends a notification from "Melding versturen", and says in a toast how many members it reached. The database checks
// again who sends it (the Oyabun alone), the words and the link, and writes it to each member, as a push for whoever
// has its kind switched on; the sender's own list loads again, as they may be among them.
export const useSendAnnouncement = () => useSave({
	save: async ({ title, text, url, ranks, internalRoles }: Announcement) => {
		const { data } = await getSupabase()
			.rpc('send_announcement', {
				title,
				body: text,
				href: url,
				ranks,
				internal_roles: internalRoles,
			})
			.throwOnError();

		return data;
	},
	success: (_announcement, reached) => `Verstuurd naar ${formatPeople(reached)}.`,
	failure: 'De melding is niet verstuurd. Probeer het opnieuw.',
	refresh: [notificationsQuery().queryKey],
});
