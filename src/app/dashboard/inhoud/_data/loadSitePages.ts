// What: loads every page of the site with its open or live version (its step, who changed it last, and when), the
// names of those people, the web developer's first name, and the links of the menu bars and footers, as a query.
// Why: "Inhoud › Pagina's" lists the pages with their step; a page waiting for approval says for whom, and
// "Verwijderen" warns when a menu bar or footer links to the page.
// Use: const pages = useQuery(sitePagesQuery());

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Database } from '@/types/database.types';

import { loadContentPeople, loadWebDeveloperName } from './loadContentPeople';
import type { ContentPerson } from './loadContentPeople';
import { loadSiteLinks } from './loadSiteLinks';

type VersionStatus = Database['public']['Enums']['page_version_status'];

// One page as the list shows it.
export type PageListRow = {
	id: number;
	path: string;
	title: string;
	icon: IconName;
	// The open version's step (a draft, waiting, sent back), or live when nothing is open.
	status: VersionStatus | 'none';
	editedAt?: string;
	editedBy?: number;
};

// Everything the list shows.
type SitePages = {
	pages: PageListRow[];
	people: Map<number, ContentPerson>;
	webDeveloperName: string;
	// The addresses the menu bar and the footer link to as they are live, for "Verwijderen".
	siteLinks: string[];
};

// The steps a version can be in while it is not live yet.
const OPEN_STATUSES: VersionStatus[] = ['draft', 'waiting', 'returned'];

const loadSitePages = async (): Promise<SitePages> => {
	const supabase = getSupabase();
	const [pagesResult, versionsResult, webDeveloperName, siteLinks] = await Promise.all([
		supabase.from('pages').select('id, path, title, icon, live_version_id').order('created_at').order('id'),
		supabase
			.from('page_versions')
			.select('id, page_id, status, edited_by, edited_at')
			.in('status', [...OPEN_STATUSES, 'live']),
		loadWebDeveloperName(),
		loadSiteLinks(),
	]);

	if (pagesResult.error) {
		throw pagesResult.error;
	}

	if (versionsResult.error) {
		throw versionsResult.error;
	}

	const pages = pagesResult.data.map((page): PageListRow => {
		const versions = versionsResult.data.filter((version) => version.page_id === page.id);
		const listedVersion = versions.find((version) => version.status !== 'live') ?? versions[0];

		return {
			id: page.id,
			path: page.path,
			title: page.title,
			icon: page.icon as IconName,
			status: listedVersion?.status ?? 'none',
			editedAt: listedVersion?.edited_at,
			editedBy: listedVersion?.edited_by ?? undefined,
		};
	});

	return {
		pages,
		people: await loadContentPeople(pages.map((page) => page.editedBy ?? null)),
		webDeveloperName,
		siteLinks,
	};
};

// The pages under the key ['content', 'pages'], so adding or removing a page loads them again.
export const sitePagesQuery = () => queryOptions({
	queryKey: ['content', 'pages'],
	queryFn: loadSitePages,
});
