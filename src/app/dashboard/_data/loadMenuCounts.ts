// What: the counts beside the pages in the menu and in the tabs of a module, as queries: how much waits there. Events
// still being planned, declarations not handled yet, this week's tickets, the bans that stand, and in the inbox the
// forms not read yet and the mail conversations with a mail not read yet. A count that fails is left out.
// Why: the layout shows them on every page. Each count's key starts with the key of the page it counts for
// (['messages', 'mail', …]), so a save that refreshes that page refreshes its count too: a mail you open leaves the
// count at once. Only pages in the viewer's menu are counted, and each is a count without rows, so RLS still decides
// what is counted.
// Use: const counts = useQueries({ queries: menuCountQueries(map), combine: getCountsByUrl });

import { queryOptions } from '@tanstack/react-query';
import type { Query, UseQueryResult } from '@tanstack/react-query';

import type { ViewerMap } from '@/lib/dashboardModules';
import { getStartOfWeek } from '@/lib/getStartOfWeek';
import { getSupabase } from '@/lib/supabase';

// The count beside one page.
type MenuCount = {
	url: string;
	count: number;
};

// What one page counts: the key of that page's own data, and a count without rows.
type MenuCountSource = {
	url: string;
	queryKey: string[];
	countRows: () => PromiseLike<{ count: number | null; error: unknown }>;
};

// The last part of every count's key, so the layout finds them all to load them again on another page.
const MENU_COUNT = 'menu-count';

const SOURCES: MenuCountSource[] = [
	{
		url: '/dashboard/evenementen/concepten/',
		queryKey: ['events', 'list'],
		countRows: () => getSupabase().from('events').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'concept').gte('starts_at', new Date().toISOString()),
	},
	{
		url: '/dashboard/geld/declaraties/',
		queryKey: ['money', 'claims'],
		countRows: () => getSupabase().from('expense_claims').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'open'),
	},
	{
		url: '/dashboard/leden/tickets/',
		queryKey: ['members', 'tickets'],
		countRows: () => getSupabase().from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('closed_at', getStartOfWeek(new Date()).toISOString()),
	},
	{
		url: '/dashboard/leden/bans/',
		queryKey: ['members', 'bans'],
		countRows: () => getSupabase().from('bans').select('id', {
			count: 'exact',
			head: true,
		}).is('lifted_at', null),
	},
	// Forms still in the inbox (not archived) that are not opened yet.
	{
		url: '/dashboard/berichten/',
		queryKey: ['messages', 'forms'],
		countRows: () => getSupabase().from('form_messages').select('id', {
			count: 'exact',
			head: true,
		}).is('read_at', null).is('archived_at', null),
	},
	// Conversations still in the inbox (not archived) with a mail that came in and is not opened yet.
	{
		url: '/dashboard/berichten/mail/',
		queryKey: ['messages', 'mail'],
		countRows: () => getSupabase().from('mail_conversations').select('id, mail_messages!inner (id)', {
			count: 'exact',
			head: true,
		}).is('archived_at', null).eq('mail_messages.direction', 'in').is('mail_messages.read_at', null),
	},
];

export const menuCountQueries = (map: ViewerMap) => {
	const inMenu = new Set(map.modules.flatMap((module) => module.pages).map((page) => page.url));
	const counted = SOURCES.filter((source) => inMenu.has(source.url));

	return counted.map((source) => queryOptions({
		queryKey: [...source.queryKey, MENU_COUNT],
		queryFn: async (): Promise<MenuCount> => {
			const { count, error } = await source.countRows();

			if (error) {
				throw error;
			}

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

// Whether a query in the cache is one of these counts.
export const isMenuCountQuery = (query: Query): boolean => query.queryKey.at(-1) === MENU_COUNT;
