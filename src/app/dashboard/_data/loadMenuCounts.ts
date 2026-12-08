// What: the count beside a page in the menu and in the tabs of a module: how much waits there. Events still being
// planned, declarations not handled yet, this week's tickets, the bans that stand, the forms not handled yet and the
// mail not read yet. A count that fails is left out.
// Why: the layout shows them on every page. Only pages in the viewer's menu are counted, and each is a count without
// rows, so RLS still decides what is counted.
// Use: loadMenuCounts(readyMap).then(setCounts);

import type { ViewerMap } from '@/lib/dashboardModules';
import { getStartOfWeek } from '@/lib/getStartOfWeek';
import { getSupabase } from '@/lib/supabase';


export const loadMenuCounts = async (map: ViewerMap): Promise<Record<string, number>> => {
	const supabase = getSupabase();
	const inMenu = new Set(map.modules.flatMap((module) => module.pages).map((page) => page.url));
	const queries: Record<string, PromiseLike<{ count: number | null; error: unknown }>> = {
		'/dashboard/evenementen/concepten/': supabase.from('events').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'concept').gte('starts_at', new Date().toISOString()),
		'/dashboard/geld/declaraties/': supabase.from('expense_claims').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'open'),
		'/dashboard/leden/tickets/': supabase.from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('closed_at', getStartOfWeek(new Date()).toISOString()),
		'/dashboard/leden/bans/': supabase.from('bans').select('id', {
			count: 'exact',
			head: true,
		}).is('lifted_at', null),
		'/dashboard/berichten/': supabase.from('form_messages').select('id', {
			count: 'exact',
			head: true,
		}).is('handled_at', null),
		// Mail that came in, is not opened yet and is still in the inbox (not archived).
		'/dashboard/berichten/mail/': supabase.from('mail_messages').select('id', {
			count: 'exact',
			head: true,
		}).eq('direction', 'in').is('read_at', null).is('archived_at', null),
	};
	const urls = Object.keys(queries).filter((url) => inMenu.has(url));
	const results = await Promise.all(urls.map((url) => queries[url]));
	const counts: Record<string, number> = {};

	urls.forEach((url, index) => {
		const result = results[index];

		if (result && !result.error && result.count) {
			counts[url] = result.count;
		}
	});

	return counts;
};
