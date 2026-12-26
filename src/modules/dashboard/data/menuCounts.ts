// The counts beside the pages in the menu and in the tabs of a module: how much waits there. Events still being
// planned, declarations not handled yet, in the inbox the forms not read yet and the mail conversations with a mail not
// read yet, and the mailboxes that mail-sync cannot sign in to. The bans that stand are not counted: that number only
// grows and asks nothing of anyone. A member, who has no bell, gets one count of their own, shown as a red dot on
// "Evenementen": their notifications about an event that they have not opened yet. Only pages in the viewer's menu
// are counted, and each is a count without rows, so RLS still decides what is counted.

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient, QueryKey, UseQueryResult } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { ViewerMap } from '@/data/viewer';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { DRAFT_EVENTS_URL, EVENTS_URL } from '@/lib/urls/buildEventUrls';
import { FORMS_URL, MAIL_URL, MAILBOXES_URL } from '@/lib/urls/buildMessageUrls';
import { CLAIMS_URL } from '@/lib/urls/buildMoneyUrls';

// The count of one page.
type MenuCount = {
	url: string;
	count: number;
	// Whether the menu shows a red dot on the page's module: 'instead' of the number beside the page, or 'also', with
	// that number. Left out: the number alone.
	dot?: 'instead' | 'also';
};

// What one page counts: the key of the data it counts (that page's own, or the notifications), and a count without
// rows.
type MenuCountSource = {
	url: string;
	queryKey: string[];
	countRows: () => PromiseLike<{ count: number | null }>;
	// Shows the count as a red dot on the module that holds the page. 'instead': without the number beside the page;
	// only a viewer without the bell gets these: a member, who hears of news this way. 'also': with that number, for a
	// count of what nobody has opened yet: the pages of a module are out of sight while another module is open, or
	// behind the menu's tab on a phone or tablet. Left out: the number alone.
	dot?: 'instead' | 'also';
};

// The counts as the menu takes them: the numbers by the address of their page, and the addresses of the pages whose
// module gets a dot.
export type MenuCounts = {
	numbers: Record<string, number>;
	dots: string[];
};

// The last part of every count's key, so a count has a key of its own beside the data it counts.
const MENU_COUNT = 'menu-count';

// How often the counts load again while the dashboard is open and its tab is in view, so what someone else changed (a
// new mail, a new declaration) shows within a minute.
const REFRESH_EVERY = MILLISECONDS_PER_MINUTE;

const SOURCES: MenuCountSource[] = [
	{
		url: DRAFT_EVENTS_URL,
		queryKey: ['events', 'list'],
		countRows: () => getSupabase().from('events').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'concept').or(`starts_at.is.null,starts_at.gte.${new Date().toISOString()}`).throwOnError(),
	},
	{
		url: CLAIMS_URL,
		queryKey: ['money', 'claims'],
		countRows: () => getSupabase().from('expense_claims').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'open').throwOnError(),
	},
	// Forms still in the inbox (not archived) that are not opened yet.
	{
		url: FORMS_URL,
		queryKey: ['messages', 'forms'],
		countRows: () => getSupabase().from('form_messages').select('id', {
			count: 'exact',
			head: true,
		}).is('read_at', null).is('archived_at', null).throwOnError(),
		dot: 'also',
	},
	// Conversations still in the inbox (not archived) with a mail that came in and is not opened yet; not those of a
	// form, which "Formulieren" counts as its form.
	{
		url: MAIL_URL,
		queryKey: ['messages', 'mail'],
		countRows: () => getSupabase().from('mail_conversations').select('id, mail_messages!inner (id)', {
			count: 'exact',
			head: true,
		}).is('archived_at', null).is('form_message_id', null).eq('mail_messages.direction', 'in').is('mail_messages.read_at', null).throwOnError(),
		dot: 'also',
	},
	// Mailboxes that mail-sync skips for now because signing in failed: paused_until lies ahead, as isMailboxPaused reads
	// it for "Mailboxen", which says "lukt niet".
	{
		url: MAILBOXES_URL,
		queryKey: ['messages', 'mailboxes'],
		countRows: () => getSupabase().from('mailboxes').select('id', {
			count: 'exact',
			head: true,
		}).gt('paused_until', new Date().toISOString()).throwOnError(),
	},
	// A member's notifications about an event that are not read yet: the push opened the event, or it came while they
	// were away. Opening that event reads them (useMarkEventNotificationsRead), which refreshes ['notifications']. The
	// inner join counts only those whose event (notifications.event_id) RLS still lets the member see, so a deleted or
	// unpublished event leaves no dot that nothing can take away. The event pages are details of "Overzicht", so the dot
	// goes on "Evenementen".
	{
		url: EVENTS_URL,
		queryKey: ['notifications', 'events'],
		countRows: () => getSupabase().from('notifications').select('id, events!inner (id)', {
			count: 'exact',
			head: true,
		}).is('read_at', null).throwOnError(),
		dot: 'instead',
	},
];

// One query per page in the viewer's menu that counts something, for the layout's useQueries; one shown as a dot
// instead of a number (dot: 'instead') only for a viewer without the bell. Each count's key starts with the key of the
// data it counts (['messages', 'mail', …]), so a save that refreshes that data refreshes its count too: a mail you open
// leaves the count at once. Besides that it loads again every minute, not while the tab is in the background. A count
// that fails is left out.
export const menuCountQueries = (map: ViewerMap) => {
	const menuModules = map.modules.filter((module) => module.access !== 'none');
	const inMenu = new Set(menuModules.flatMap((module) => module.pages).map((page) => page.url));
	const counted = SOURCES.filter(
		(source) => inMenu.has(source.url) && (source.dot !== 'instead' || !map.hasNotificationList),
	);

	return counted.map((source) => queryOptions({
		queryKey: [...source.queryKey, MENU_COUNT],
		refetchInterval: REFRESH_EVERY,
		queryFn: async (): Promise<MenuCount> => {
			const { count } = await source.countRows();

			return {
				url: source.url,
				count: count ?? 0,
				dot: source.dot,
			};
		},
	}));
};

// Moves the count of one page in the cache at once, before the save that changes what it counts is answered, so its
// number and dot in the menu go with the list on screen; the save loads the count again after the answer. Never below
// 0, which the menu does not show. A count that has not loaded stays as it is.
// queryKey: the key of the data the count counts (['messages', 'mail']).
// by: what to add: -1 for one read, 1 to put it back after a save that failed.
export const changeMenuCount = (queryClient: QueryClient, queryKey: QueryKey, by: number) => queryClient.setQueryData<MenuCount>(
	[...queryKey, MENU_COUNT],
	(menuCount) => menuCount && {
		...menuCount,
		count: Math.max(menuCount.count + by, 0),
	},
);

// The counts as the menu takes them. A count that is still loading, failed or is 0 is left out, so no number or dot
// shows for its page. Outside the layout, so useQueries keeps the same object while no count changes.
export const getMenuCounts = (results: UseQueryResult<MenuCount>[]): MenuCounts => {
	const counts: MenuCounts = {
		numbers: {},
		dots: [],
	};

	for (const result of results) {
		if (!result.data || result.data.count === 0) {
			continue;
		}

		if (result.data.dot) {
			counts.dots.push(result.data.url);
		}

		if (result.data.dot !== 'instead') {
			counts.numbers[result.data.url] = result.data.count;
		}
	}

	return counts;
};
