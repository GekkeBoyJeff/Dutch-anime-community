// The addresses on the site that menu bars and footers link to. A menu item or a footer link is a plain address, so it
// goes nowhere when the page behind it moves, goes off the site or is removed; the editor warns about that, and so does
// "Verwijderen" in the list of pages.

import { getSupabase } from '@/data/supabase';

// Every address on this site that the props link to (every `url` in them), without its #part or ?part and without a
// slash at the end, once each. A web address (https://…) is not on the site and stays out.
export const findSiteLinks = (props: unknown[]): string[] => {
	const links = new Set<string>();

	const collect = (value: unknown, key?: string) => {
		if (Array.isArray(value)) {
			for (const item of value) {
				collect(item);
			}

			return;
		}

		if (value !== null && typeof value === 'object') {
			for (const [childKey, child] of Object.entries(value)) {
				collect(child, childKey);
			}

			return;
		}

		// '//' starts an address on another site, as https:// does.
		if (key === 'url' && typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
			const [address = '/'] = value.split(/[?#]/);

			links.add(address.replace(/(.)\/+$/, '$1'));
		}
	};

	for (const value of props) {
		collect(value);
	}

	return [...links];
};

// Loads the addresses every menu bar and footer links to as they are live: Home's, and those of pages with their own.
export const loadSiteLinks = async (): Promise<string[]> => {
	const { data } = await getSupabase()
		.from('pages')
		.select('live_version:page_versions!pages_live_version_id_fkey (navigation, footer)')
		.not('live_version_id', 'is', null)
		.throwOnError();

	const parts = data.flatMap((page) => [page.live_version?.navigation, page.live_version?.footer]);

	return findSiteLinks(parts);
};
