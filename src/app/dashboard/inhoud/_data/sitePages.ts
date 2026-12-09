// The pages of the site in "Inhoud › Pagina's": the list with each page's step, adding a page and removing one. Everyone
// with access to "Inhoud" reads the pages; only the web developer adds and removes them (RLS).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { Enums } from '@/types/database.types';

import { useSave } from '../../_data/useSave';

import { loadContentPeople, loadWebDeveloperName } from './contentPeople';
import { loadSiteLinks } from './siteLinks';

// One page as the list shows it.
export type PageListRow = {
	id: number;
	path: string;
	title: string;
	icon: IconName;
	// The open version's step (a draft, waiting, sent back), or live when nothing is open.
	status: Enums<'page_version_status'> | 'none';
	editedAt?: string;
	editedBy?: number;
};

// The steps a version can be in while it is not live yet.
const OPEN_STATUSES: Enums<'page_version_status'>[] = ['draft', 'waiting', 'returned'];

const loadSitePages = async () => {
	const supabase = getSupabase();
	const [pagesResult, versionsResult, webDeveloperName, siteLinks] = await Promise.all([
		supabase.from('pages').select('id, path, title, icon, live_version_id').order('created_at').order('id').throwOnError(),
		supabase
			.from('page_versions')
			.select('id, page_id, status, edited_by, edited_at')
			.in('status', [...OPEN_STATUSES, 'live'])
			.throwOnError(),
		loadWebDeveloperName(),
		loadSiteLinks(),
	]);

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

// Every page with its open or live version (its step, who changed it last, and when), the names of those people, the
// web developer's first name for "Wacht op …", and the addresses the menu bars and footers link to as they are live,
// so "Verwijderen" warns when one links to the page.
export const sitePagesQuery = () => queryOptions({
	queryKey: ['content', 'pages'],
	queryFn: loadSitePages,
});

// What the dialog sends: the title, and the address it tidied.
type NewSitePage = {
	title: string;
	path: string;
};

const addSitePage = async (page: NewSitePage): Promise<number> => {
	const { data } = await getSupabase()
		.from('pages')
		.insert(page)
		.select('id')
		.single()
		.throwOnError();

	return data.id;
};

// Adds a page with a title and an address: "Nieuwe pagina". It returns the page's id, so the page opens it in the
// editor. What went wrong shows under the address in the dialog, so there is no toast here.
export const useAddSitePage = () => useSave({
	save: addSitePage,
	refresh: [sitePagesQuery().queryKey],
});

const removeSitePage = async (page: PageListRow): Promise<void> => {
	await getSupabase().from('pages').delete().eq('id', page.id).throwOnError();
};

// Removes a page from the site: "Verwijderen" in the ⋯ of a page.
export const useRemoveSitePage = () => useSave({
	save: removeSitePage,
	success: (page) => `${page.title} is verwijderd.`,
	failure: 'De pagina is niet verwijderd.',
	refresh: [sitePagesQuery().queryKey],
});
