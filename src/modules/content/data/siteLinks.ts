// The addresses on the site that the live menu bars and footers link to. A menu item or a footer link is a plain
// address, so it goes nowhere when the page behind it moves, goes off the site or is removed; the editor warns about
// that, and so does "Verwijderen" in the list of pages.

import { getSupabase } from '@/data/supabase';
import { findSiteLinks } from '@/modules/content/lib/findSiteLinks';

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
