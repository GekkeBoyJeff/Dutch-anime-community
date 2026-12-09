'use client';

// 'use client' makes this page also run in the browser: it loads and saves the page there, with the member's session.

import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { hasEditAccess } from '@/lib/dashboardModules';
import type { PageBlock, PageSettings } from '@/lib/pageVersion';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import type { Database } from '@/types/database.types';

import { loadContentPeople, loadContentViewer } from '../_data/loadContentPeople';
import type { ContentPerson, ContentViewer } from '../_data/loadContentPeople';
import { loadSiteLinks } from '../_data/loadSiteLinks';
import { sitePagesQuery } from '../_data/loadSitePages';
import { getSiteHost } from '../_parts/getSiteHost';
import type { ClickedContent, PressedKey, PreviewDevice } from '../_parts/SitePreview';
import SitePreview from '../_parts/SitePreview';

import type { PageChange, PageContent, PageProblem, PartId } from './_data/pageBlocks';
import { BLOCKS, findDeadSiteLinks, findLinkToMovedPage, findProblems, findVersionChanges, getBlockDefinition, getBlocksWithOwnParts, groupChanges, toPartBlock } from './_data/pageBlocks';
import AddBlockDialog from './_parts/AddBlockDialog';
import BlockContextMenu from './_parts/BlockContextMenu';
import BlockFields from './_parts/BlockFields';
import type { BlockDrop, BlockListPart } from './_parts/BlockList';
import BlockList from './_parts/BlockList';
import EditorBar from './_parts/EditorBar';
import { findClickedField } from './_parts/findClickedField';
import PageDiff from './_parts/PageDiff';
import PageSettingsPanel from './_parts/PageSettingsPanel';
import SendDialog from './_parts/SendDialog';
import { moveItem } from './_parts/useDragOrder';
import { useEditHistory } from './_parts/useEditHistory';
import type { LiveVersion } from './_parts/VersionList';
import VersionList from './_parts/VersionList';

import '../content.scss';
import './page-editor.scss';

// The page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on the left, the page
// in the middle as it will be on the site, and the fields of the chosen block on the right. Every change is saved as a
// draft, which goes live only after the web developer approves it.

type PageRow = Database['public']['Tables']['pages']['Row'];
type VersionRow = Database['public']['Tables']['page_versions']['Row'];

// The page as it is live, its open version (a draft, waiting, or sent back), the versions that were live, and the
// people and other pages the editor needs.
type LoadedPage = {
	row: PageRow;
	liveBlocks: PageBlock[];
	// The page's own menu bar and footer as they are live; none: it follows Home.
	liveNavigation?: PartProps;
	liveFooter?: PartProps;
	// Home's menu bar and footer as they are live: what a page without its own shows, and what "Eigen menubalk" copies.
	homeNavigation: PartProps;
	homeFooter: PartProps;
	liveVersions: LiveVersion[];
	open?: VersionRow;
	people: Map<number, ContentPerson>;
	viewer: ContentViewer;
	// The addresses of the other records, which this page cannot take.
	takenPaths: string[];
	// The addresses of the pages that are on the site (visible and approved), for the links of the menu and footer.
	sitePaths: string[];
	// The addresses the menu bar and the footer link to as they are live (loadSiteLinks.ts).
	siteLinks: string[];
};

// Whether the loaded page waits for the one who opened it: a version sent to the web developer, opened by them. They read
// what changed, can still change it, and approve it.
const isWaitingForViewer = (page: LoadedPage): boolean => page.open?.status === 'waiting' && page.viewer.isWebDeveloper;

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; page: LoadedPage };

// The props of a menu bar or a footer, as stored on a version (navigation, footer).
type PartProps = PageBlock['props'];

// What the editor changes: the blocks, the settings, and the page's own menu bar and footer (none: it follows Home). One
// value, so undo takes them all back.
type PageDraft = PageContent;

// The panel on the right: the fields of the chosen block, the page itself (the gear), its versions, or what the open
// version changes.
type Panel = 'block' | 'page' | 'versions' | 'changes';

// How long after the last change the draft is saved.
const SAVE_DELAY = 800;

// How many rows of blocks and fields the editor shows while the page loads.
const SKELETON_ROW_COUNT = 5;

// The keys of a block's actions as its menus show them: with symbols on a Mac, in words on other computers.
const MAC_SHORTCUTS = {
	duplicate: '⌘D',
	up: '⌥↑',
	down: '⌥↓',
	remove: '⌫',
};
const OTHER_SHORTCUTS = {
	duplicate: 'Ctrl+D',
	up: 'Alt+↑',
	down: 'Alt+↓',
	remove: 'Del',
};

const EMPTY_DRAFT: PageDraft = {
	blocks: [],
	settings: {
		title: '',
		path: '/',
		description: '',
		shareImagePath: '',
		isVisible: true,
		activeMenuUrl: '',
	},
};

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// The time of day a draft was saved last, for "Concept · opgeslagen 14:02".
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// The settings of a page or a version, as the editor keeps them.
const getPageSettings = (row: PageRow | VersionRow): PageSettings => ({
	title: row.title,
	path: row.path,
	description: row.description ?? '',
	shareImagePath: row.share_image_path ?? '',
	isVisible: row.is_visible,
	activeMenuUrl: row.active_menu_url ?? '',
});

// The menu bar or footer stored on a version: the props of Navigation or Footer (JSON), or none when it follows Home.
const toPartProps = (stored: Database['public']['Tables']['page_versions']['Row']['navigation'] | undefined): PartProps | undefined => (
	stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : undefined
);

// Whether an id is that of the menu bar or the footer rather than of a block.
const isPartId = (id?: string): id is PartId => id === 'navigation' || id === 'footer';

// The first name of a person, for "Concept van Sem", "Wat Sem veranderde".
const getFirstName = (person?: ContentPerson): string => person?.name.split(' ')[0] ?? 'iemand';

// Loads one page, every version of it, the people on them, the other pages and the links of the menu and footer.
const loadPage = async (pageId: number): Promise<LoadedPage | undefined> => {
	const supabase = getSupabase();
	const [pageResult, versionsResult, pagesResult, homeResult, viewer, siteLinks] = await Promise.all([
		supabase.from('pages').select('*').eq('id', pageId).maybeSingle(),
		supabase.from('page_versions').select('*').eq('page_id', pageId).order('id', { ascending: false }),
		supabase.from('pages').select('id, path, is_visible, live_version_id'),
		supabase.from('pages').select('live_version:page_versions!pages_live_version_id_fkey (navigation, footer)').eq('path', '/').single(),
		loadContentViewer(),
		loadSiteLinks(),
	]);

	for (const result of [pageResult, versionsResult, pagesResult, homeResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	if (!pageResult.data) {
		return undefined;
	}

	const versions = versionsResult.data ?? [];
	const open = versions.find((version) => ['draft', 'waiting', 'returned'].includes(version.status));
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
			approverName: getFirstName(version.decided_by ? people.get(version.decided_by) : undefined),
			settings: getPageSettings(version),
			navigation: toPartProps(version.navigation),
			footer: toPartProps(version.footer),
		}));
	const live = versions.find((version) => version.id === pageResult.data?.live_version_id);
	const otherRecords = (pagesResult.data ?? []).filter((other) => other.id !== pageId);
	const pagesOnSite = (pagesResult.data ?? []).filter((other) => other.is_visible && other.live_version_id !== null);

	return {
		row: pageResult.data,
		liveBlocks: (live?.blocks ?? []) as PageBlock[],
		liveNavigation: toPartProps(live?.navigation),
		liveFooter: toPartProps(live?.footer),
		// The database keeps both on Home's every version, so they are there as soon as Home is live.
		homeNavigation: toPartProps(homeResult.data?.live_version?.navigation) ?? {},
		homeFooter: toPartProps(homeResult.data?.live_version?.footer) ?? {},
		liveVersions,
		open,
		people,
		viewer,
		takenPaths: otherRecords.map((other) => other.path),
		sitePaths: pagesOnSite.map((other) => other.path),
		siteLinks,
	};
};

// The editors drag, add, hide and remove blocks on the left; the middle shows the page on a computer, a tablet or a
// phone; the right holds the fields of the chosen block, the page itself or its versions. On a phone the blocks are a
// list and the fields open in a sheet. Every change is saved as a draft (page_versions) while the page on the site stays
// as it was; the editors send it for approval and can keep editing while it waits. The web developer opens it in the same
// editor, reads what changed under "Wijzigingen", can still change it, and approves it or sends it back with a word.
const PageEditor = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const queryClient = useQueryClient();
	const { modules } = useDashboard();
	const pageId = Number(searchParams.get('id'));
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const history = useEditHistory<PageDraft>(EMPTY_DRAFT);
	const resetHistory = history.reset;
	const { blocks, settings, navigation, footer } = history.value;
	const [selectedId, setSelectedId] = useState<string>();
	const [panel, setPanel] = useState<Panel>('block');
	const [device, setDevice] = useState<PreviewDevice>('computer');
	// On a phone the fields of a block open in a sheet over the list.
	const [isSheetOpen, setIsSheetOpen] = useState(false);
	// The block under the pointer, in the list or in the page in the middle; both mark it.
	const [hoveredId, setHoveredId] = useState<string>();
	const [drop, setDrop] = useState<BlockDrop>();
	const [isAddOpen, setIsAddOpen] = useState(false);
	// Where "Blok toevoegen" puts the new block: its place in the list, and the words for the button ("onder Vragen").
	const [addPlace, setAddPlace] = useState<{ at: number; label?: string }>({ at: 0 });
	// The menu of a right-click: the block's place and the point in the window where it opens.
	const [contextMenu, setContextMenu] = useState<{ index: number; x: number; y: number }>();
	// The field the fields on the right bring into view and focus, after a click on its text or photo in the page.
	const [focusRequest, setFocusRequest] = useState<{ path: string; count: number }>();
	const [isSendOpen, setIsSendOpen] = useState(false);
	const [isReturnOpen, setIsReturnOpen] = useState(false);
	// Whether only the page shows: the blocks and the fields fade and their columns shrink to nothing, so the page has
	// the whole width. page-editor.scss writes the grid as 3 + 6 + 3 columns in both states, because a browser animates
	// columns only between lists of the same shape.
	const [isPageOnly, setIsPageOnly] = useState(false);
	// Below the desktop width the bar has no screen picker: the page shows as it does on the screen it is edited on.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	// On a phone the fields of a block cover the page, so the space above them shows that block alone.
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [message, setMessage] = useState('');
	const [openVersionId, setOpenVersionId] = useState<number>();
	const [savedAt, setSavedAt] = useState<string>();
	const [hasSaveFailed, setHasSaveFailed] = useState(false);
	// Whether the viewer changed the open version last: the web developer publishes only a change of their own without
	// sending it (someone else's draft is theirs to send).
	const [isDraftMine, setIsDraftMine] = useState(false);
	// The draft as it is in the database, to save only what changed since.
	const savedDraft = useRef(JSON.stringify(EMPTY_DRAFT));
	// Saves run one after the other, so a second save never inserts a second draft while the first is on its way.
	const saving = useRef<Promise<void>>(Promise.resolve());
	// The id of the open version, in a ref: a save that is already waiting in line reads the id the save before it made.
	const openIdRef = useRef<number>(undefined);
	// When the open version was last saved, in a ref: approving right after a save of the web developer's own sends that
	// moment as what they looked at.
	const savedAtRef = useRef<string>(undefined);

	const showPage = useCallback(() => {
		loadPage(pageId)
			.then((page) => {
				if (!page) {
					setState({ status: 'missing' });

					return;
				}

				// An open version holds what the page has now, also when it follows Home (null); without one, the live page.
				const openedDraft: PageDraft = {
					blocks: (page.open?.blocks ?? page.liveBlocks) as PageBlock[],
					settings: getPageSettings(page.open ?? page.row),
					navigation: page.open ? toPartProps(page.open.navigation) : page.liveNavigation,
					footer: page.open ? toPartProps(page.open.footer) : page.liveFooter,
				};

				savedDraft.current = JSON.stringify(openedDraft);
				openIdRef.current = page.open?.id;
				resetHistory(openedDraft);
				setOpenVersionId(page.open?.id);
				setSelectedId((current) => current ?? openedDraft.blocks[0]?.id);
				setSavedAt(page.open?.edited_at);
				savedAtRef.current = page.open?.edited_at;
				setIsDraftMine(page.open?.edited_by === page.viewer.memberId);
				// A version that waits for the web developer opens for them on what it changes.
				if (isWaitingForViewer(page)) {
					setPanel('changes');
				}
				setState({
					status: 'ready',
					page,
				});
			})
				.catch(() => setState({ status: 'failed' }));
	}, [pageId, resetHistory]);

	useEffect(() => {
		showPage();
	}, [showPage]);

	// Saves the draft: a new version the first time, then that version. useCallback keeps it the same function between
	// renders, so the effect below runs again only when the draft changed.
	const saveDraft = useCallback((toSave: PageDraft) => {
		saving.current = saving.current.then(async () => {
			const supabase = getSupabase();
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
			const result = versionId === undefined
				? await supabase.from('page_versions').insert({
					page_id: pageId,
					...row,
				}).select('id, edited_at').single()
				: await supabase.from('page_versions').update(row).eq('id', versionId).select('id, edited_at').single();

			if (result.error) {
				setHasSaveFailed(true);

				return;
			}

			savedDraft.current = JSON.stringify(toSave);
			openIdRef.current = result.data.id;
			setOpenVersionId(result.data.id);
			setSavedAt(result.data.edited_at);
			savedAtRef.current = result.data.edited_at;
			setIsDraftMine(true);
			setHasSaveFailed(false);
			// "Inhoud › Pagina's" shows the step, the time and who changed a page last.
			queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });
		});
	}, [pageId, queryClient]);

	// Saves a moment after the last change, and only what differs from what is saved (undo back to it saves again). It
	// waits for the draft only: a render for anything else (the pointer over a block) does not push the save back.
	useEffect(() => {
		if (state.status !== 'ready' || JSON.stringify(history.value) === savedDraft.current) {
			return undefined;
		}

		const toSave = history.value;
		const timer = setTimeout(() => saveDraft(toSave), SAVE_DELAY);

		return () => clearTimeout(timer);
	}, [history.value, state.status, saveDraft]);

	// Saves a change that is still waiting for its timer, and waits until every save is done.
	const flushSave = async () => {
		if (JSON.stringify(history.value) !== savedDraft.current) {
			saveDraft(history.value);
		}

		await saving.current;
	};

	// The actions on the blocks come before the returns for loading and errors below: the effect of the keys uses them,
	// and React needs every hook (such as that effect) to run on every render, so nothing may return before it.
	const selectedIndex = blocks.findIndex((block) => block.id === selectedId);
	const selected = blocks[selectedIndex];
	const isReview = state.status === 'ready' && isWaitingForViewer(state.page);
	const canEdit = hasEditAccess(modules, 'content');
	const canArrange = canEdit;
	// The page's own menu bar and footer as blocks, for their fields and the click on them in the page.
	const ownParts = [
		...(navigation ? [toPartBlock('navigation', navigation)] : []),
		...(footer ? [toPartBlock('footer', footer)] : []),
	];
	// While a dialog or a menu at the pointer is open, the keys leave the blocks alone.
	const isOverlayOpen = isAddOpen || isSendOpen || isReturnOpen || contextMenu !== undefined;

	// A change to the blocks, as one step for "Ongedaan maken"; typing in one field (group) is one step. It gets the
	// blocks as they are at that moment, so a toast's "Ongedaan maken" that runs after more changes keeps them.
	const changeBlocks = (update: (current: PageBlock[]) => PageBlock[], group?: string) => {
		history.change((draft) => ({
			...draft,
			blocks: update(draft.blocks),
		}), group);
	};

	// A change to the page's own menu bar or footer, or undefined to follow Home again, as one step for "Ongedaan maken".
	const changePart = (id: PartId, props: PartProps | undefined, group?: string) => {
		history.change((draft) => ({
			...draft,
			navigation: id === 'navigation' ? props : draft.navigation,
			footer: id === 'footer' ? props : draft.footer,
		}), group);
	};

	// Undo and redo. When the chosen block is not there afterwards (a copy taken back), the block above its place is
	// chosen instead, so there is always something to go on with.
	const keepChoiceIn = (result?: PageDraft) => {
		if (!result || selectedId === undefined || isPartId(selectedId) || result.blocks.some((block) => block.id === selectedId)) {
			return;
		}

		setSelectedId(result.blocks[Math.max(selectedIndex - 1, 0)]?.id);
	};

	const handleUndo = () => {
		keepChoiceIn(history.previousValue);
		history.undo();
	};

	const handleRedo = () => {
		keepChoiceIn(history.nextValue);
		history.redo();
	};

	// Shows the fields of a block.
	const selectBlock = (id: string) => {
		setSelectedId(id);
		setPanel('block');
	};

	// Lets go of the chosen block (a click beside the blocks in the page, or Escape) and shows the settings of the page
	// itself in its place, for someone who may change them.
	const deselectBlock = () => {
		setSelectedId(undefined);

		if (canEdit) {
			setPanel('page');
		}
	};

	// Shows the fields of a block, on a phone in the sheet over the list.
	const handleChooseBlock = (id: string) => {
		selectBlock(id);
		setIsSheetOpen(true);
	};

	// Opens "Blok toevoegen" for a place in the list.
	const openAdd = (place: { at: number; label?: string }) => {
		setAddPlace(place);
		setIsAddOpen(true);
	};

	// "Blok toevoegen" under the list: the new block goes under the chosen one, or at the end when none is chosen.
	const handleOpenAddUnderChosen = () => {
		const under = selected ?? blocks.at(-1);

		openAdd({
			at: selected ? selectedIndex + 1 : blocks.length,
			label: under ? `onder ${getBlockDefinition(under).label}` : undefined,
		});
	};

	const handleAdd = (blockName: string) => {
		const added: PageBlock = {
			id: crypto.randomUUID(),
			block: blockName,
			props: structuredClone(BLOCKS[blockName]?.startProps ?? {}) as PageBlock['props'],
		};

		changeBlocks((current) => current.toSpliced(Math.min(addPlace.at, current.length), 0, added));
		handleChooseBlock(added.id);
	};

	const handleDuplicate = (index: number) => {
		const original = blocks[index];

		if (!original) {
			return;
		}

		const copy: PageBlock = {
			...structuredClone(original),
			id: crypto.randomUUID(),
		};

		changeBlocks((current) => current.toSpliced(index + 1, 0, copy));
		handleChooseBlock(copy.id);
	};

	// Removing asks nothing first: the toast's "Ongedaan maken" puts the block back in its place.
	const handleRemove = (index: number) => {
		const removed = blocks[index];

		if (!removed) {
			return;
		}

		const next = blocks.toSpliced(index, 1);

		changeBlocks(() => next);
		setSelectedId(next[Math.min(index, next.length - 1)]?.id);
		notify({
			title: `${getBlockDefinition(removed).label} is weggehaald.`,
			onUndo: () => {
				changeBlocks((current) => current.toSpliced(Math.min(index, current.length), 0, removed));
				setSelectedId(removed.id);
			},
		});
	};

	const handleMoveBlock = (from: number, to: number) => {
		changeBlocks((current) => moveItem(current, from, to));
	};

	const toggleHidden = (index: number) => {
		changeBlocks((current) => current.map((block, place) => (place === index
			? {
				...block,
				hidden: !block.hidden,
			}
			: block)));
	};

	// The ⋯ menu of a block, in the list and above its fields, with the keys that do the same for the chosen block.
	const buildBlockMenuItems = (index: number): MenuItem[] => {
		const block = blocks[index];
		const shortcuts = /Mac|iPhone|iPad/.test(navigator.userAgent) ? MAC_SHORTCUTS : OTHER_SHORTCUTS;

		return [
			{
				label: 'Dupliceren',
				icon: 'copy',
				shortcut: shortcuts.duplicate,
				onClick: () => handleDuplicate(index),
			},
			{
				label: 'Omhoog',
				icon: 'arrow-up',
				shortcut: shortcuts.up,
				disabled: index === 0,
				onClick: () => handleMoveBlock(index, index - 1),
			},
			{
				label: 'Omlaag',
				icon: 'arrow-down',
				shortcut: shortcuts.down,
				disabled: index === blocks.length - 1,
				onClick: () => handleMoveBlock(index, index + 1),
			},
			{
				label: block?.hidden ? 'Weer tonen' : 'Verbergen',
				icon: block?.hidden ? 'eye' : 'eye-off',
				onClick: () => toggleHidden(index),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				shortcut: shortcuts.remove,
				onClick: () => handleRemove(index),
			},
		];
	};

	// The menu of a right-click on a block: adding a block above or under it, then the same as its ⋯ menu.
	const buildContextMenuItems = (index: number): MenuItem[] => {
		const block = blocks[index];
		const label = block ? getBlockDefinition(block).label : '';

		return [
			{
				label: 'Blok toevoegen erboven',
				icon: 'plus',
				onClick: () => openAdd({
					at: index,
					label: `boven ${label}`,
				}),
			},
			{
				label: 'Blok toevoegen eronder',
				icon: 'plus',
				onClick: () => openAdd({
					at: index + 1,
					label: `onder ${label}`,
				}),
			},
			...buildBlockMenuItems(index),
		];
	};

	// A right-click on a block, in the list or in the page, makes it the chosen block, so it is clear what the menu acts
	// on, and opens the menu at the pointer.
	const handleOpenContextMenu = (index: number, x: number, y: number) => {
		const block = blocks[index];

		if (!block) {
			return;
		}

		selectBlock(block.id);
		setContextMenu({
			index,
			x,
			y,
		});
	};

	const handleBlockMenu = (blockId: string, x: number, y: number) => {
		handleOpenContextMenu(blocks.findIndex((block) => block.id === blockId), x, y);
	};

	// A block dragged in the page and let go above another one (beforeId), or below the last.
	const handleBlockMove = (blockId: string, beforeId?: string) => {
		const from = blocks.findIndex((block) => block.id === blockId);
		const before = beforeId ? blocks.findIndex((block) => block.id === beforeId) : blocks.length;
		// Taking the block out first shifts every place below it up by one.
		const to = before > from ? before - 1 : before;

		if (from >= 0 && before >= 0 && to !== from) {
			handleMoveBlock(from, to);
		}
	};

	// A click on a block in the page chooses it; a click on a text or a photo of the chosen block brings its field into
	// view on the right and focuses it. Words that are in no field (they come from somewhere else) do nothing.
	const handleBlockClick = (blockId: string, clicked: ClickedContent) => {
		const block = [...blocks, ...ownParts].find((other) => other.id === blockId);

		// A menu bar or footer that follows Home has no fields here: it is chosen, which shows how to make it its own.
		if (!block) {
			if (isPartId(blockId)) {
				selectBlock(blockId);
			}

			return;
		}

		if (blockId !== selectedId || panel !== 'block') {
			selectBlock(blockId);

			return;
		}

		const path = findClickedField(block, clicked);

		if (path) {
			setFocusRequest((current) => ({
				path,
				count: (current?.count ?? 0) + 1,
			}));
		}
	};

	// The keys of the editor, shown in the menus: ⌘/Ctrl+D "Dupliceren", Delete or Backspace "Verwijderen", ⌥/Alt+↑ and ↓
	// "Omhoog" and "Omlaag", Escape lets go of the chosen block (and shows the page's settings), ⌘Z and ⇧⌘Z (or Ctrl+Y)
	// undo and redo. The same whether the focus is in the editor or in the page in the middle (the frame passes its keys
	// on). Returns whether the key did something, so the browser leaves out its own meaning of it (⌘D makes a bookmark).
	const handleKey = (pressed: PressedKey): boolean => {
		const key = pressed.key.toLowerCase();

		if (isOverlayOpen) {
			return false;
		}

		if (key === 'escape' && selectedId !== undefined) {
			deselectBlock();

			return true;
		}

		if (!canEdit) {
			return false;
		}

		if (pressed.isMod && (key === 'y' || (key === 'z' && pressed.shiftKey))) {
			handleRedo();

			return true;
		}

		if (pressed.isMod && key === 'z') {
			handleUndo();

			return true;
		}

		if (!canArrange || !selected) {
			return false;
		}

		if (pressed.isMod && key === 'd') {
			handleDuplicate(selectedIndex);

			return true;
		}

		if (key === 'delete' || key === 'backspace') {
			handleRemove(selectedIndex);

			return true;
		}

		if (pressed.altKey && key === 'arrowup' && selectedIndex > 0) {
			handleMoveBlock(selectedIndex, selectedIndex - 1);

			return true;
		}

		if (pressed.altKey && key === 'arrowdown' && selectedIndex < blocks.length - 1) {
			handleMoveBlock(selectedIndex, selectedIndex + 1);

			return true;
		}

		return false;
	};

	// The keys while the focus is in the editor, except in a field (there Backspace takes a letter away and ⌘Z takes back
	// typing) and in a dialog or a menu, which have keys of their own. A key that something else already handled (Escape
	// that stops a drag) is left alone. Subscribed again after every render, so it acts on the blocks as they are now.
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			const target = event.target instanceof Element ? event.target : null;
			const isInField = Boolean(target?.matches('input, textarea, select, [contenteditable="true"]'));
			const isInPopup = Boolean(target?.closest('[role="dialog"], [role="menu"]'));

			if (event.defaultPrevented || isInField || isInPopup) {
				return;
			}

			const isHandled = handleKey({
				key: event.key,
				isMod: event.metaKey || event.ctrlKey,
				altKey: event.altKey,
				shiftKey: event.shiftKey,
			});

			if (isHandled) {
				event.preventDefault();
			}
		};

		window.addEventListener('keydown', handleKeyDown);

		return () => window.removeEventListener('keydown', handleKeyDown);
	});

	// While the page loads, the editor shows its own shape (the bar, the blocks, the page and the fields) in pale blocks,
	// so nothing jumps when they arrive. A load that fails shows the error below with "Opnieuw".
	if (state.status === 'loading') {
		return (
			<div
				className="page-editor-screen is-loading"
				data-colorset="secondary"
				aria-busy="true"
			>
				<VisuallyHidden value="De pagina wordt geladen." />
				<div className="editor-bar">
					<Skeleton />
				</div>
				<Columns>
					<Column
						span={{
							default: 12,
							tablet: 4,
							desktop: 3,
						}}
						className="page-editor-left"
					>
						{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
							<Skeleton key={index} />
						))}
					</Column>
					<Column
						span={{
							default: 12,
							tablet: 8,
							desktop: 6,
						}}
						className="page-editor-middle"
					>
						<Skeleton />
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 3,
						}}
						className="page-editor-right"
					>
						{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
							<Skeleton key={index} />
						))}
					</Column>
				</Columns>
			</div>
		);
	}

	if (state.status !== 'ready') {
		return (
			<div
				className="page-editor-screen is-empty"
				data-colorset="secondary"
			>
				{state.status === 'failed' && (
					<InlineError
						text="De pagina is niet geladen."
						onRetry={showPage}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						text="Deze pagina bestaat niet (meer)."
					/>
				)}
			</div>
		);
	}

	const { page } = state;
	const { viewer } = page;
	const openStatus = page.open?.status;
	const isWaiting = openStatus === 'waiting';
	const liveSettings = getPageSettings(page.row);
	const isHome = page.row.path === '/';
	// The menu bar and the footer as the list, the preview and the fields show them: the page's own, or Home's.
	const navigationPart: BlockListPart = {
		block: toPartBlock('navigation', navigation ?? page.homeNavigation),
		isFollowingHome: navigation === undefined,
	};
	const footerPart: BlockListPart = {
		block: toPartBlock('footer', footer ?? page.homeFooter),
		isFollowingHome: footer === undefined,
	};
	const selectedPartId = isPartId(selectedId) ? selectedId : undefined;
	const selectedPart = [navigationPart, footerPart].find((part) => part.block.id === selectedPartId);
	// "Menubalk" or "Footer", for the words around a chosen part.
	const selectedPartLabel = selectedPart ? getBlockDefinition(selectedPart.block).label : '';
	// The items of the menu bar the page shows, for "Actief in het menu": those with a name and an address (an item that
	// was just added has neither yet).
	const navItems: NavLink[] = [];

	for (const item of (navigationPart.block.props.items ?? []) as { value?: string; url?: string }[]) {
		if (item.value && item.url) {
			navItems.push({
				value: item.value,
				url: item.url,
			});
		}
	}

	const previewDevice = isBelowDesktop ? 'screen' : device;
	// The block whose fields are open on a phone, shown alone above them while you type. Not the menu bar or the footer:
	// they are no block of their own.
	const blockPreview = isPhone && isSheetOpen && panel === 'block' ? selected : undefined;
	const changes = findVersionChanges({
		blocks: page.liveBlocks,
		settings: liveSettings,
		navigation: page.liveNavigation,
		footer: page.liveFooter,
	}, history.value);
	// The line under "Wijzigingen" in the menu: how many blocks (and the page's own settings) differ from the live page.
	const changedCount = groupChanges(changes).length;
	let changesLine = 'Niets veranderd';
	if (changedCount === 1) {
		changesLine = '1 ding anders dan live';
	} else if (changedCount > 1) {
		changesLine = `${changedCount} dingen anders dan live`;
	}
	const hasChanges = openVersionId !== undefined && changes.length > 0;
	const [latestLive] = page.liveVersions;
	const liveSince = latestLive ? `Live sinds ${DATE_FORMAT.format(new Date(latestLive.decidedAt))}` : undefined;
	// The rows in the left column that open a panel of the page itself. On a computer the gear opens "Pagina" and
	// "Versies", so only "Wijzigingen" shows there (page-editor.scss).
	const moreRows: { panel: Panel; icon: IconName; value: string; text: string }[] = [
		{
			panel: 'page',
			icon: 'settings',
			value: 'Pagina',
			text: 'Titel, adres, menu, delen',
		},
		{
			panel: 'versions',
			icon: 'history',
			value: 'Versies',
			text: liveSince ?? 'Nog nooit live',
		},
		{
			panel: 'changes',
			icon: 'edit',
			value: 'Wijzigingen',
			text: changesLine,
		},
	];
	const { takenPaths } = page;
	// The fields of the page's own menu bar and footer are checked like those of the blocks, and so are their links; a
	// page that menu bars or footers link to gets a note when it moves or goes off the site.
	const problems = [
		...findProblems(getBlocksWithOwnParts(history.value), settings, takenPaths),
		...findDeadSiteLinks(ownParts, page.sitePaths),
		...findLinkToMovedPage(liveSettings, settings, page.siteLinks),
	];
	const hovered = [...blocks, navigationPart.block, footerPart.block].find((block) => block.id === hoveredId);
	// The chosen block or part, for its name on the mark in the page.
	const marked = selected ?? selectedPart?.block;
	// What the page holds for the frame in the preview: its own menu bar and footer (none: Home's) and its current item.
	const previewFrame = {
		path: settings.path,
		navigation,
		footer,
		activeMenuUrl: settings.activeMenuUrl || undefined,
	};
	const previewSrc = `/voorbeeld/?pagina=${page.row.id}`;
	const devName = viewer.webDeveloperName;
	const senderId = page.open?.sent_by ?? page.open?.edited_by;
	const senderName = getFirstName(senderId ? page.people.get(senderId) : undefined);
	// Who last edited the version that is open, shown in "Versies" while it has changes.
	const editorId = page.open?.edited_by;
	const editor = editorId ? page.people.get(editorId) : undefined;
	let status = 'Live';
	let statusTone: TagTone | undefined = 'good';

	if (hasSaveFailed) {
		status = 'Niet opgeslagen';
		statusTone = 'red';
	} else if (isWaiting) {
		status = viewer.isWebDeveloper ? 'Wacht op jou' : `Wacht op ${devName}`;
		statusTone = 'yellow';
	} else if (openStatus === 'returned') {
		status = 'Teruggestuurd';
		statusTone = 'red';
	} else if (openVersionId !== undefined) {
		status = savedAt ? `Concept · opgeslagen ${TIME_FORMAT.format(new Date(savedAt))}` : 'Concept';
		statusTone = undefined;
	}

	// "Terugzetten": the blocks and settings of that version become the draft. The database allows it because they are
	// exactly those of a version that was approved before; the toast takes it back.
	const handleRestore = (version: LiveVersion) => {
		const before = history.value;

		history.change(() => ({
			blocks: structuredClone(version.blocks),
			settings: version.settings,
			navigation: structuredClone(version.navigation),
			footer: structuredClone(version.footer),
		}));
		setSelectedId(version.blocks[0]?.id);
		notify({
			title: `De versie van ${DATE_FORMAT.format(new Date(version.decidedAt))} is teruggezet.`,
			onUndo: () => history.change(() => before),
		});
	};

	// "Ga erheen" in "Nog niet klaar om te versturen": opens the block or the page that needs it.
	const handleGoTo = (problem: PageProblem) => {
		setIsSendOpen(false);

		if (problem.blockId) {
			handleChooseBlock(problem.blockId);

			return;
		}

		setPanel('page');
		setIsSheetOpen(true);
	};

	// Sends, publishes, approves or sends back through a function of the database, then shows the result.
	const runStep = async (step: () => PromiseLike<{ error: { code?: string } | null }>, done: string, isLeaving: boolean) => {
		await flushSave();

		const { error } = await step();

		setIsSendOpen(false);
		setIsReturnOpen(false);

		if (error) {
			notify({
				title: error.code === 'PT409'
					? 'Er is net iets veranderd. Kijk het opnieuw na.'
					: 'Dat ging niet. Probeer het nog eens.',
				type: 'error',
			});
			showPage();

			return;
		}

		notify({ title: done });
		// "Inhoud › Pagina's" shows the step of the page, and its title and address once it is live.
		queryClient.invalidateQueries({ queryKey: sitePagesQuery().queryKey });

		if (isLeaving) {
			router.push('/dashboard/inhoud/');

			return;
		}

		setMessage('');
		showPage();
	};

	const handleSend = () => runStep(
		() => getSupabase().rpc('send_page_for_approval', {
			target_version: openIdRef.current ?? 0,
			message: message.trim() || undefined,
		}),
		`Verstuurd. ${devName} krijgt een melding.`,
		false,
	);

	const handlePublish = () => runStep(
		() => getSupabase().rpc('approve_page_version', { target_version: openIdRef.current ?? 0 }),
		`${settings.title} staat live.`,
		false,
	);

	const handleApprove = () => runStep(
		() => getSupabase().rpc('approve_page_version', {
			target_version: openIdRef.current ?? 0,
			// What the web developer looked at, their own last change included: a version changed after that by someone
			// else is refused instead of going live unseen.
			seen_at: savedAtRef.current,
		}),
		`${page.row.title} staat live. ${senderName} krijgt een melding.`,
		true,
	);

	const handleReturn = () => runStep(
		() => getSupabase().rpc('return_page_version', {
			target_version: openIdRef.current ?? 0,
			message: message.trim(),
		}),
		`Teruggestuurd. ${senderName} krijgt een melding.`,
		true,
	);

	let actions: ButtonProps[] = [
		{
			value: 'Ter goedkeuring',
			icon: 'send',
			disabled: !hasChanges,
			onClick: () => setIsSendOpen(true),
		},
	];

	if (isReview) {
		actions = [
			{
				value: 'Terugsturen',
				variant: 'outline',
				onClick: () => {
					setMessage('');
					setIsReturnOpen(true);
				},
			},
			{
				value: 'Goedkeuren en publiceren',
				onClick: handleApprove,
			},
		];
	} else if (viewer.isWebDeveloper) {
		actions = [
			{
				value: 'Publiceren',
				disabled: !hasChanges || !isDraftMine,
				onClick: () => setIsSendOpen(true),
			},
		];
	}

	return (
		<div
			className={classNames('page-editor-screen', isSheetOpen && 'is-sheet-open', isPageOnly && 'is-page-only', blockPreview && 'is-block-preview')}
			data-colorset="secondary"
		>
			{isSheetOpen && (
				<div
					className="page-editor-backdrop"
					aria-hidden="true"
					onClick={() => setIsSheetOpen(false)}
				/>
			)}
			<EditorBar
				title={settings.title || page.row.title}
				status={status}
				statusTone={statusTone}
				device={device}
				onDeviceChange={setDevice}
				canUndo={history.canUndo}
				canRedo={history.canRedo}
				onUndo={canEdit ? handleUndo : undefined}
				onRedo={canEdit ? handleRedo : undefined}
				isSettingsOpen={panel === 'page'}
				onSettings={canEdit ? () => setPanel(panel === 'page' ? 'block' : 'page') : undefined}
				isPageOnly={isPageOnly}
				onPageOnlyChange={setIsPageOnly}
				actions={actions}
			/>

			<Columns>
				<Column
					span={{
						default: 12,
						tablet: 4,
						desktop: 3,
					}}
					className="page-editor-left"
				>
					{openStatus === 'returned' && page.open?.return_message && (
						<Hint
							icon="info"
							text={`${getFirstName(page.open.decided_by ? page.people.get(page.open.decided_by) : undefined)} stuurde het terug: “${page.open.return_message}”`}
						/>
					)}
					{hasSaveFailed && <InlineError text="Je laatste wijziging is niet opgeslagen. Probeer het nog eens." />}
					<BlockList
						items={blocks}
						selectedId={panel === 'block' ? selectedId : undefined}
						hoveredId={hoveredId}
						canArrange={canArrange}
						navigation={navigationPart}
						footer={footerPart}
						onSelect={handleChooseBlock}
						onHover={setHoveredId}
						onMove={handleMoveBlock}
						getMenuItems={buildBlockMenuItems}
						onMenu={handleOpenContextMenu}
						onAdd={handleOpenAddUnderChosen}
						onInsert={(at, placeLabel) => openAdd({
							at,
							label: placeLabel,
						})}
						onDropChange={setDrop}
					/>
					<nav
						className="page-editor-more"
						aria-label="De pagina zelf"
					>
						{moreRows.map((row) => (
							<Interactive
								key={row.panel}
								onClick={() => {
									setPanel(row.panel);
									setIsSheetOpen(true);
								}}
								className={`page-editor-more-row is-${row.panel}`}
							>
								<span className="block-icon is-light-grey">
									<Icon name={row.icon} />
								</span>
								<span className="editor-panel-title">
									<span className="body">{row.value}</span>
									<span className="body is-small">{row.text}</span>
								</span>
								<Icon name="chevron-right" />
							</Interactive>
						))}
					</nav>
				</Column>

				<Column
					span={{
						default: 12,
						tablet: 8,
						desktop: 6,
					}}
					className="page-editor-middle"
				>
					<SitePreview
						src={previewSrc}
						blocks={blockPreview ? [blockPreview] : blocks}
						frame={blockPreview ? undefined : previewFrame}
						selectedId={panel === 'block' ? selectedId : undefined}
						selectedLabel={marked ? getBlockDefinition(marked).label : undefined}
						hoveredId={hoveredId}
						hoveredLabel={hovered ? getBlockDefinition(hovered).label : undefined}
						dropIndex={drop?.gap}
						dropLabel={drop?.label}
						device={previewDevice}
						title={`Voorbeeld van ${settings.title}`}
						isInert={!isPageOnly}
						onBlockHover={setHoveredId}
						onBlockClick={blockPreview ? () => setIsSheetOpen(false) : handleBlockClick}
						onDeselect={blockPreview ? () => setIsSheetOpen(false) : deselectBlock}
						onBlockMenu={canArrange ? handleBlockMenu : undefined}
						onBlockMove={canArrange ? handleBlockMove : undefined}
						onKey={handleKey}
					/>
				</Column>

				<Column
					span={{
						default: 12,
						desktop: 3,
					}}
					className="page-editor-right"
				>
					{panel === 'page' && (
						<PageSettingsPanel
							settings={settings}
							canEdit={canEdit}
							takenPaths={takenPaths}
							navItems={navItems}
							liveSince={liveSince}
							onChange={(next, field) => history.change((draft) => ({
								...draft,
								settings: next,
							}), `page:${field}`)}
							onOpenVersions={() => setPanel('versions')}
						/>
					)}
					{panel === 'versions' && (
						<VersionList
							items={page.liveVersions}
							changes={changes}
							draftAuthor={hasChanges ? getFirstName(editor) : undefined}
							developerName={devName}
							canEdit={canEdit}
							onRestore={handleRestore}
						/>
					)}
					{panel === 'changes' && (
						<section
							className="page-changes"
							aria-label="Wijzigingen"
							data-colorset="white"
						>
							<header className="editor-panel-head">
								<span className="block-icon is-light-grey">
									<Icon name="edit" />
								</span>
								<span className="editor-panel-title">
									<span className="body editor-panel-name">{isReview ? `Wat ${senderName} veranderde` : 'Wijzigingen'}</span>
									<span className="body is-small">Tegenover de pagina die nu live staat</span>
								</span>
							</header>
							<div className="editor-panel-body">
								{isReview && page.open?.message && (
									<p className="body is-small page-changes-message">{`“${page.open.message}”`}</p>
								)}
								<PageDiff
									items={changes}
									onGoTo={selectBlock}
								/>
							</div>
						</section>
					)}
					{panel === 'block' && selected && (
						<BlockFields
							key={selected.id}
							block={selected}
							canEdit={canEdit}
							menuItems={canArrange ? buildBlockMenuItems(selectedIndex) : []}
							focusRequest={focusRequest}
							onChange={(props, fieldPath) => changeBlocks((current) => current.map((block) => (block.id === selected.id
								? {
									...block,
									props,
								}
								: block)), `${selected.id}:${fieldPath}`)}
						/>
					)}
					{panel === 'block' && selectedPartId && selectedPart && !selectedPart.isFollowingHome && (
						<BlockFields
							key={selectedPartId}
							block={selectedPart.block}
							canEdit={canEdit}
							// Home's are the ones every page follows, so only another page can let go of its own.
							menuItems={canEdit && !isHome
								? [{
									label: 'Weer Home volgen',
									icon: 'home',
									onClick: () => changePart(selectedPartId, undefined),
								}]
								: []}
							focusRequest={focusRequest}
							onChange={(props, fieldPath) => changePart(selectedPartId, props, `${selectedPartId}:${fieldPath}`)}
						/>
					)}
					{panel === 'block' && selectedPartId && selectedPart?.isFollowingHome && (
						<EmptyState
							icon="home"
							title={`${selectedPartLabel} van Home`}
							text={`Deze pagina volgt de ${selectedPartLabel.toLowerCase()} van Home. Verander je die op Home, dan verandert hij hier mee.`}
							action={canEdit
								? {
									value: `Eigen ${selectedPartLabel.toLowerCase()} voor deze pagina`,
									variant: 'outline',
									// A copy of Home's to change for this page alone.
									onClick: () => changePart(selectedPartId, structuredClone(selectedPart.block.props)),
								}
								: undefined}
						/>
					)}
					{panel === 'block' && !selected && !selectedPart && (
						<EmptyState
							icon="layers"
							text={blocks.length > 0 ? 'Kies een blok in de lijst of op de pagina.' : 'Nog geen blokken. Voeg er een toe.'}
						/>
					)}
					<div className="page-editor-sheet-done">
						<Button
							value="Klaar"
							isWide
							onClick={() => setIsSheetOpen(false)}
						/>
					</div>
				</Column>
			</Columns>

			<AddBlockDialog
				open={isAddOpen}
				placeLabel={addPlace.label}
				onAdd={handleAdd}
				onOpenChange={setIsAddOpen}
			/>

			{contextMenu && (
				<BlockContextMenu
					x={contextMenu.x}
					y={contextMenu.y}
					items={buildContextMenuItems(contextMenu.index)}
					onClose={() => setContextMenu(undefined)}
				/>
			)}

			<SendDialog
				open={isSendOpen}
				problems={problems}
				changes={changes}
				developerName={devName}
				isPublish={viewer.isWebDeveloper}
				pageTitle={settings.title}
				pageAddress={`${getSiteHost()}${settings.path}`}
				message={message}
				onMessageChange={setMessage}
				onGoTo={handleGoTo}
				onSend={viewer.isWebDeveloper ? handlePublish : handleSend}
				onOpenChange={setIsSendOpen}
			/>

			<Modal
				open={isReturnOpen}
				onOpenChange={setIsReturnOpen}
				title={`Terugsturen naar ${senderName}`}
				text={`${senderName} krijgt een melding. De pagina blijft zoals hij was.`}
				confirmLabel="Terugsturen"
				isConfirmDisabled={!message.trim()}
				onConfirm={handleReturn}
			>
				<Field label={`Bericht aan ${senderName}`}>
					<TextArea
						size="small"
						rows={3}
						maxLength={1000}
						value={message}
						onChange={(change) => setMessage(change.target.value)}
					/>
				</Field>
			</Modal>
		</div>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// only in the browser.
const PageEditorPage = () => {
	return (
		<div className="page-editor">
			<Suspense>
				<PageEditor />
			</Suspense>
		</div>
	);
};

export default PageEditorPage;
