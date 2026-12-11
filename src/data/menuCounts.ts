// The counts beside the pages in the menu and in the tabs of a module: how much waits there. Events still being
// planned, declarations not handled yet, this week's tickets, the bans that stand, and in the inbox the forms not read
// yet and the mail conversations with a mail not read yet. Only pages in the viewer's menu are counted, and each is a
// count without rows, so RLS still decides what is counted.

import { queryOptions } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { ViewerMap } from '@/lib/dashboardModules';
import { DRAFT_EVENTS_URL } from '@/lib/events/buildEventUrls';
import { getStartOfWeek } from '@/lib/getStartOfWeek';
import { BANS_URL, TICKETS_URL } from '@/lib/members/buildMemberUrls';
import { FORMS_URL, MAIL_URL } from '@/lib/messages/buildMessageUrls';
import { CLAIMS_URL } from '@/lib/money/buildMoneyUrls';

// The count beside one page.
type MenuCount = {
	url: string;
	count: number;
};

// What one page counts: the key of that page's own data, and a count without rows.
type MenuCountSource = {
	url: string;
	queryKey: string[];
	countRows: () => PromiseLike<{ count: number | null }>;
};

// The last part of every count's key, so a count has a key of its own beside the data of the page it counts for.
const MENU_COUNT = 'menu-count';

// How often the counts load again while the dashboard is open and its tab is in view, so what someone else changed (a
// new mail, a new declaration) shows within a minute.
const REFRESH_EVERY = 60 * 1000;

const SOURCES: MenuCountSource[] = [
	{
		url: DRAFT_EVENTS_URL,
		queryKey: ['events', 'list'],
		countRows: () => getSupabase().from('events').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'concept').gte('starts_at', new Date().toISOString()).throwOnError(),
	},
	{
		url: CLAIMS_URL,
		queryKey: ['money', 'claims'],
		countRows: () => getSupabase().from('expense_claims').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'open').throwOnError(),
	},
	{
		url: TICKETS_URL,
		queryKey: ['members', 'tickets'],
		countRows: () => getSupabase().from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('closed_at', getStartOfWeek(new Date()).toISOString()).throwOnError(),
	},
	{
		url: BANS_URL,
		queryKey: ['members', 'bans'],
		countRows: () => getSupabase().from('bans').select('id', {
			count: 'exact',
			head: true,
		}).is('lifted_at', null).throwOnError(),
	},
	// Forms still in the inbox (not archived) that are not opened yet.
	{
		url: FORMS_URL,
		queryKey: ['messages', 'forms'],
		countRows: () => getSupabase().from('form_messages').select('id', {
			count: 'exact',
			head: true,
		}).is('read_at', null).is('archived_at', null).throwOnError(),
	},
	// Conversations still in the inbox (not archived) with a mail that came in and is not opened yet.
	{
		url: MAIL_URL,
		queryKey: ['messages', 'mail'],
		countRows: () => getSupabase().from('mail_conversations').select('id, mail_messages!inner (id)', {
			count: 'exact',
			head: true,
		}).is('archived_at', null).eq('mail_messages.direction', 'in').is('mail_messages.read_at', null).throwOnError(),
	},
];

// One query per page in the viewer's menu that counts something, for the layout's useQueries. Each count's key starts
// with the key of the page it counts for (['messages', 'mail', …]), so a save that refreshes that page refreshes its
// count too: a mail you open leaves the count at once. Besides that it loads again every minute, not while the tab is in
// the background. A count that fails is left out.
export const menuCountQueries = (map: ViewerMap) => {
	const inMenu = new Set(map.modules.flatMap((module) => module.pages).map((page) => page.url));
	const counted = SOURCES.filter((source) => inMenu.has(source.url));

	return counted.map((source) => queryOptions({
		queryKey: [...source.queryKey, MENU_COUNT],
		refetchInterval: REFRESH_EVERY,
		queryFn: async (): Promise<MenuCount> => {
			const { count } = await source.countRows();

			return {
				url: source.url,
				count: count ?? 0,
			};
		},
	}));
};

// The counts by the address of their page, as the menu takes them. A count that is still loading, failed or is 0 is
// left out, so no number shows beside that page. Outside the layout, so useQueries keeps the same object while no
// count changes.
export const getCountsByUrl = (results: UseQueryResult<MenuCount>[]): Record<string, number> => {
	const counts: Record<string, number> = {};

	for (const result of results) {
		if (result.data && result.data.count > 0) {
			counts[result.data.url] = result.data.count;
		}
	}

	return counts;
};
