// The pages of the site in "Inhoud › Pagina's": the list with each page's step, one page as its editor opens it, adding a
// page and removing one; and in the page editor, saving a draft as it is typed (edit access to "Inhoud", RLS) and the
// steps after it: "Ter goedkeuring" (send_page_for_approval(), edit access to "Inhoud"), going live, approving and
// sending back (approve_page_version() and return_page_version(), only the web developer). Everyone with access to
// "Inhoud" reads the pages; only the web developer adds and removes them (RLS).

import type { SupabaseClient } from '@supabase/supabase-js';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { useAutosave } from '@/data/useAutosave';
import { useSave } from '@/data/useSave';
import { getFirstName } from '@/lib/getFirstName';
import { notify } from '@/lib/notify';
import { SITE_PAGES_URL } from '@/lib/urls/buildContentUrls';
import { loadContentPeople, loadWebDeveloperName } from '@/modules/content/data/contentPeople';
import { findSiteLinks } from '@/modules/content/lib/findSiteLinks';
import type { Database, Enums, Json, Tables, TablesInsert, TablesUpdate } from '@/types/database.types';
import type { IconName } from '@/types/shapeNames';

// Reads what one kind of block shows, once per page, with the build's client (signed out) or the preview's (signed in),
// and returns how to fill each block of that kind.
export type BlockLoader = (supabase: SupabaseClient<Database>) => Promise<FillBlock>;

// Fills one stored block with what was read: the props it gets on top of its stored props. undefined means there is
// nothing to show, and the site leaves the block out.
export type FillBlock = (props: PageBlock['props']) => Record<string, unknown> | undefined;

// One block of a page, as stored: which content block, its props, and whether it is hidden. The id keeps a block
// recognisable between versions. A hidden block stays in the editor but is not on the site.
export type PageBlock = {
	id: string;
	block: string;
	props: { [key: string]: Json | undefined };
	hidden?: boolean;
};

// A version of a page as it is compared and checked: its blocks, its settings, and its own menu bar and footer (none
// when it follows Home's).
export type PageContent = {
	blocks: PageBlock[];
	settings: PageSettings;
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
};

// The settings of the page itself (the gear in the editor), stored on the version and live on approval.
export type PageSettings = {
	title: string;
	path: string;
	description: string;
	shareImagePath: string;
	isVisible: boolean;
	// The address of the menu item that is current on this page ("Actief in het menu"); empty for none.
	activeMenuUrl: string;
};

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

// The menu bar and the footer a page has live, read with the page: Home's are the ones every page follows.
const LIVE_PARTS = 'live_version:page_versions!pages_live_version_id_fkey (navigation, footer)';

// The addresses the live menu bars and footers of these pages link to. A menu item or a footer link is a plain address,
// so it goes nowhere when the page behind it moves, goes off the site or is removed; the editor warns about that, and
// so does "Verwijderen" in the list of pages.
const getLiveSiteLinks = (pages: { live_version: { navigation: Json; footer: Json } | null }[]): string[] => (
	findSiteLinks(pages.flatMap((page) => [page.live_version?.navigation, page.live_version?.footer]))
);

const loadSitePages = async () => {
	const supabase = getSupabase();
	const [pagesResult, versionsResult, webDeveloperName] = await Promise.all([
		supabase.from('pages').select(`id, path, title, icon, live_version_id, ${LIVE_PARTS}`).order('created_at').order('id').throwOnError(),
		supabase
			.from('page_versions')
			.select('id, page_id, status, edited_by, edited_at')
			.in('status', [...OPEN_STATUSES, 'live'])
			.throwOnError(),
		loadWebDeveloperName(),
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
		siteLinks: getLiveSiteLinks(pagesResult.data),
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

// A version of the page that was live, newest first.
export type LivePageVersion = {
	id: number;
	blocks: PageBlock[];
	// When it went live, and the first name of who approved it.
	decidedAt: string;
	approverName: string;
	// The settings of the page in that version, which "Terugzetten" puts back with the blocks.
	settings: PageSettings;
	// The page's own menu bar and footer in that version, put back too. Defaults to none: it followed Home.
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
};

// The page as it is live, its open version (a draft, waiting, or sent back), the versions that were live, and the
// names and other pages the editor needs.
export type LoadedPage = {
	row: Tables<'pages'>;
	liveBlocks: PageBlock[];
	// The page's own menu bar and footer as they are live; none: it follows Home.
	liveNavigation?: PageBlock['props'];
	liveFooter?: PageBlock['props'];
	// Home's menu bar and footer as they are live: what a page without its own shows, and what "Eigen menubalk" copies.
	homeNavigation: PageBlock['props'];
	homeFooter: PageBlock['props'];
	liveVersions: LivePageVersion[];
	open?: Tables<'page_versions'>;
	// The first name of who sent the open version, or changed it last before it was sent, or "iemand": "Wat <naam>
	// veranderde", "Terugsturen naar <naam>" and the toasts after approving or sending back.
	senderName: string;
	// The first name of who changed the open version last, or "iemand", for "Versies" while it has changes.
	draftAuthorName: string;
	// The first name of who sent the open version back, or "iemand", for the line above the blocks.
	returnedByName: string;
	// The web developer's first name, for the texts that say who checks a change.
	webDeveloperName: string;
	// The addresses of the other records, which this page cannot take.
	takenPaths: string[];
	// The addresses of the pages that are on the site (visible and approved), for the links of the menu and footer.
	sitePaths: string[];
	// The addresses the menu bar and the footer link to as they are live.
	siteLinks: string[];
};

// The settings of a page or a version, as the editor keeps them.
export const getPageSettings = (row: Tables<'pages'> | Tables<'page_versions'>): PageSettings => ({
	title: row.title,
	path: row.path,
	description: row.description ?? '',
	shareImagePath: row.share_image_path ?? '',
	isVisible: row.is_visible,
	activeMenuUrl: row.active_menu_url ?? '',
});

// The menu bar or footer stored on a version: the props of Navigation or Footer (JSON), or none when it follows Home.
export const toPartProps = (stored: Tables<'page_versions'>['navigation'] | undefined): PageBlock['props'] | undefined => (
	stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : undefined
);

// The first name of a person, for "Concept van <naam>", "Wat <naam> veranderde", or "iemand" when they are not known.
const getFirstNameOrSomeone = (person?: Person): string => (person ? getFirstName(person.name) : 'iemand');

// Every page is read once, with its live menu bar and footer: for the page itself, Home's menu bar and footer, the
// addresses the others have, and where the live menu bars and footers link to.
const loadSitePage = async (pageId: number): Promise<LoadedPage | null> => {
	const supabase = getSupabase();
	const [pagesResult, versionsResult, webDeveloperName] = await Promise.all([
		supabase.from('pages').select(`*, ${LIVE_PARTS}`).throwOnError(),
		supabase.from('page_versions').select('*').eq('page_id', pageId).order('id', { ascending: false }).throwOnError(),
		loadWebDeveloperName(),
	]);
	const found = pagesResult.data.find((other) => other.id === pageId);

	if (!found) {
		return null;
	}

	// The page's own live menu bar and footer come with its live version below, so its row is the page without them.
	const { live_version: _liveParts, ...row } = found;
	const home = pagesResult.data.find((other) => other.path === '/');

	const versions = versionsResult.data;
	const open = versions.find((version) => OPEN_STATUSES.includes(version.status));
	const wereLive = versions.filter((version) => version.status === 'live' || version.status === 'replaced');
	const people = await loadContentPeople([
		open?.edited_by ?? null,
		open?.sent_by ?? null,
		open?.decided_by ?? null,
		...wereLive.map((version) => version.decided_by),
	]);
	const liveVersions = wereLive
		.toSorted((first, second) => (second.decided_at ?? '').localeCompare(first.decided_at ?? ''))
		.map((version) => ({
			id: version.id,
			blocks: version.blocks as PageBlock[],
			decidedAt: version.decided_at ?? version.edited_at,
			approverName: getFirstNameOrSomeone(version.decided_by ? people.get(version.decided_by) : undefined),
			settings: getPageSettings(version),
			navigation: toPartProps(version.navigation),
			footer: toPartProps(version.footer),
		}));
	const live = versions.find((version) => version.id === row.live_version_id);
	const senderId = open?.sent_by ?? open?.edited_by;
	const otherRecords = pagesResult.data.filter((other) => other.id !== pageId);
	const pagesOnSite = pagesResult.data.filter((other) => other.is_visible && other.live_version_id !== null);

	return {
		row,
		liveBlocks: (live?.blocks ?? []) as PageBlock[],
		liveNavigation: toPartProps(live?.navigation),
		liveFooter: toPartProps(live?.footer),
		// The database keeps both on Home's every version, so they are there as soon as Home is live.
		homeNavigation: toPartProps(home?.live_version?.navigation) ?? {},
		homeFooter: toPartProps(home?.live_version?.footer) ?? {},
		liveVersions,
		open,
		senderName: getFirstNameOrSomeone(senderId ? people.get(senderId) : undefined),
		draftAuthorName: getFirstNameOrSomeone(open?.edited_by ? people.get(open.edited_by) : undefined),
		returnedByName: getFirstNameOrSomeone(open?.decided_by ? people.get(open.decided_by) : undefined),
		webDeveloperName,
		takenPaths: otherRecords.map((other) => other.path),
		sitePaths: pagesOnSite.map((other) => other.path),
		siteLinks: getLiveSiteLinks(pagesResult.data),
	};
};

// One page as its editor opens it: the page as it is live, its open version, the versions that were live, the names of
// the people on them, the other pages and the links of the menu and footer; null when it does not exist. The editor makes its draft
// from it, so it loads once per opening and again only when the editor asks after a step (staleTime 'static': never by
// itself, on focus or through a refresh), and is forgotten as soon as the editor closes (gcTime 0).
export const sitePageQuery = (pageId: number) => queryOptions({
	queryKey: ['content', 'pages', pageId],
	queryFn: () => loadSitePage(pageId),
	staleTime: 'static',
	gcTime: 0,
});

// The page editor's draft, saved by usePageDraftAutosave: the first save makes a new version of the page, every later
// one changes that version. Each gives back the version's id and when it was saved.
const insertPageDraft = (row: TablesInsert<'page_versions'>) => getSupabase()
	.from('page_versions')
	.insert(row)
	.select('id, edited_at')
	.single()
	.throwOnError();

// Every save after the first: the same version, changed.
const updatePageDraft = (versionId: number, row: TablesUpdate<'page_versions'>) => getSupabase()
	.from('page_versions')
	.update(row)
	.eq('id', versionId)
	.select('id, edited_at')
	.single()
	.throwOnError();

// The open version as it is saved: its id (none before the first save) and when it was saved. A step after it (sending,
// publishing, approving, sending back) acts on this version, and approving sends the time as what the web developer
// looked at.
export type SavedPageDraft = {
	versionId?: number;
	savedAt?: string;
};

// What the editor starts from: the open version holds what the page has now, also when it follows Home (null); without
// one, the live page.
export const getOpenedDraft = (page: LoadedPage): PageContent => ({
	blocks: (page.open?.blocks ?? page.liveBlocks) as PageBlock[],
	settings: getPageSettings(page.open ?? page.row),
	navigation: page.open ? toPartProps(page.open.navigation) : page.liveNavigation,
	footer: page.open ? toPartProps(page.open.footer) : page.liveFooter,
});

// The page editor's draft, saved as it is typed (useAutosave). A failed save shows as a line in the editor. A step
// after it (sending, publishing, approving, sending back) calls flushSave first, which gives the version as it is
// saved; after a step the editor starts over with reset.
export const usePageDraftAutosave = (page: LoadedPage, draft: PageContent, ownMemberId: number) => {
	const queryClient = useQueryClient();
	const [openVersionId, setOpenVersionId] = useState(page.open?.id);
	const [savedAt, setSavedAt] = useState(page.open?.edited_at);
	// Whether the viewer changed the open version last: the web developer publishes only a change of their own without
	// sending it (someone else's draft is theirs to send).
	const [isDraftMine, setIsDraftMine] = useState(page.open?.edited_by === ownMemberId);
	// The id of the open version, in a ref: a save that is already waiting in line reads the id the save before it made.
	const openIdRef = useRef(page.open?.id);
	// When the open version was last saved, in a ref: approving right after a save of the web developer's own sends that
	// moment as what they looked at.
	const savedAtRef = useRef(page.open?.edited_at);

	const autosave = useAutosave(draft, async (toSave) => {
		const versionId = openIdRef.current;
		const row = {
			blocks: toSave.blocks,
			title: toSave.settings.title,
			path: toSave.settings.path,
			description: toSave.settings.description || null,
			share_image_path: toSave.settings.shareImagePath || null,
			is_visible: toSave.settings.isVisible,
			active_menu_url: toSave.settings.activeMenuUrl || null,
			navigation: toSave.navigation ?? null,
			footer: toSave.footer ?? null,
		};
		const { data } = versionId === undefined
			? await insertPageDraft({
				page_id: page.row.id,
				...row,
			})
			: await updatePageDraft(versionId, row);

		openIdRef.current = data.id;
		setOpenVersionId(data.id);
		setSavedAt(data.edited_at);
		savedAtRef.current = data.edited_at;
		setIsDraftMine(true);
		// "Inhoud › Pagina's" shows the step, the time and who changed a page last.
		queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });
	});

	// Saves what still waits, waits until every save is done, and gives the open version as it is saved then.
	const flushSave = async (): Promise<SavedPageDraft> => {
		await autosave.flush();

		return {
			versionId: openIdRef.current,
			savedAt: savedAtRef.current,
		};
	};

	// After a step the page has loaded again: the saves start over from it and from the draft made from it.
	const reset = (loaded: LoadedPage, loadedDraft: PageContent) => {
		autosave.markSaved(loadedDraft);
		openIdRef.current = loaded.open?.id;
		setOpenVersionId(loaded.open?.id);
		setSavedAt(loaded.open?.edited_at);
		savedAtRef.current = loaded.open?.edited_at;
		setIsDraftMine(loaded.open?.edited_by === ownMemberId);
	};

	return {
		openVersionId,
		savedAt,
		hasSaveFailed: autosave.hasSaveFailed,
		isDraftMine,
		flushSave,
		reset,
	};
};

// "Ter goedkeuring": the draft waits for the web developer, with an optional word for them; the database sends every
// other web developer a notification.
const sendPageForApproval = (versionId: number, message?: string) => getSupabase().rpc('send_page_for_approval', {
	target_version: versionId,
	message,
});

// The version goes live ("Publiceren", or "Goedkeuren en publiceren" for a version someone sent): the database notifies
// who sent it and asks for a new build of the site. Approving passes seenAt, the moment the web developer looked at it,
// so a version changed after that is refused instead of going live unseen.
const approvePageVersion = (versionId: number, seenAt?: string) => getSupabase().rpc('approve_page_version', {
	target_version: versionId,
	seen_at: seenAt,
});

// "Terugsturen": the web developer sends the version back to who sent it, with a word on why; the database notifies
// them.
const returnPageVersion = (versionId: number, message: string) => getSupabase().rpc('return_page_version', {
	target_version: versionId,
	message,
});

type PageStepsOptions = {
	// The page as it loaded, for its title once it is approved, and the names of the web developer, who gets a
	// notification of what is sent, and of who sent the version, who gets one of what is approved or sent back.
	page: LoadedPage;
	// The page's title as it is in the editor, for its title once the web developer published it.
	pageTitle: string;
	// The word that goes with "Ter goedkeuring" or "Terugsturen", as typed.
	message: string;
	// Saves what still waits and gives the version as it is saved (usePageDraftAutosave).
	flushSave: () => Promise<SavedPageDraft>;
	// Loads the page again, and starts the editor over from it.
	reloadPage: () => Promise<void>;
	// Called once the database has answered, before the toast: with true when the step went through.
	onAnswer: (hasWorked: boolean) => void;
};

// The steps after editing: "Ter goedkeuring", "Publiceren" (the web developer's own change), "Goedkeuren en publiceren"
// and "Terugsturen". Each saves what still waits first, then calls its function of the database, says how it went, and
// loads the page again or goes to the list.
export const usePageSteps = ({
	page,
	pageTitle,
	message,
	flushSave,
	reloadPage,
	onAnswer,
}: PageStepsOptions) => {
	const router = useRouter();
	const queryClient = useQueryClient();

	// Sends, publishes, approves or sends back the version as it is saved, then shows the result.
	const runStep = async (step: (saved: SavedPageDraft) => PromiseLike<{ error: { code?: string } | null }>, done: string, isLeaving: boolean) => {
		const saved = await flushSave();
		const { error } = await step(saved);

		onAnswer(!error);

		if (error) {
			notify({
				title: error.code === 'PT409'
					? 'Er is net iets veranderd. Kijk het opnieuw na.'
					: 'Dat ging niet. Probeer het nog eens.',
				type: 'error',
			});
			reloadPage();

			return;
		}

		notify({ title: done });
		// "Inhoud › Pagina's" shows the step of the page, and its title and address once it is live.
		queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });

		if (isLeaving) {
			router.push(SITE_PAGES_URL);

			return;
		}

		reloadPage();
	};

	const send = () => runStep(
		({ versionId }) => sendPageForApproval(versionId ?? 0, message.trim() || undefined),
		`Verstuurd. ${page.webDeveloperName} krijgt een melding.`,
		false,
	);

	const publish = () => runStep(
		({ versionId }) => approvePageVersion(versionId ?? 0),
		`${pageTitle} staat live.`,
		false,
	);

	const approve = () => runStep(
		// What the web developer looked at, their own last change included: a version changed after that by someone else is
		// refused instead of going live unseen.
		({ versionId, savedAt }) => approvePageVersion(versionId ?? 0, savedAt),
		`${page.row.title} staat live. ${page.senderName} krijgt een melding.`,
		true,
	);

	const sendBack = () => runStep(
		({ versionId }) => returnPageVersion(versionId ?? 0, message.trim()),
		`Teruggestuurd. ${page.senderName} krijgt een melding.`,
		true,
	);

	return {
		send,
		publish,
		approve,
		sendBack,
	};
};
