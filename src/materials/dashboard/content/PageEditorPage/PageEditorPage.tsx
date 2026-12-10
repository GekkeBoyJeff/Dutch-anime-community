'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { LoadedPage, PartProps } from '@/data/content/sitePages';
import {
	approvePageVersion,
	getFirstNameOrSomeone,
	getPageSettings,
	insertPageDraft,
	returnPageVersion,
	sendPageForApproval,
	sitePageQuery,
	sitePagesQuery,
	toPartProps,
	updatePageDraft,
} from '@/data/content/sitePages';
import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { moveItem } from '@/hooks/useDragOrder';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useHotkey } from '@/hooks/useHotkey';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { findClickedField } from '@/lib/content/findClickedField';
import type { PageChange, PageContent, PageProblem, PartId } from '@/lib/content/pageBlocks';
import { BLOCKS, findDeadSiteLinks, findLinkToMovedPage, findProblems, findVersionChanges, getBlockDefinition, getBlocksWithOwnParts, groupChanges, toPartBlock } from '@/lib/content/pageBlocks';
import type { PageBlock } from '@/lib/content/pageVersion';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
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
import AddBlockDialog from '@/materials/dashboard/content/AddBlockDialog/AddBlockDialog';
import BlockContextMenu from '@/materials/dashboard/content/BlockContextMenu/BlockContextMenu';
import BlockFields from '@/materials/dashboard/content/BlockFields/BlockFields';
import type { BlockDrop, BlockListPart } from '@/materials/dashboard/content/BlockList/BlockList';
import BlockList from '@/materials/dashboard/content/BlockList/BlockList';
import PageDiff from '@/materials/dashboard/content/PageDiff/PageDiff';
import PageEditorBar from '@/materials/dashboard/content/PageEditorBar/PageEditorBar';
import PageSettingsPanel from '@/materials/dashboard/content/PageSettingsPanel/PageSettingsPanel';
import type { LiveVersion } from '@/materials/dashboard/content/PageVersionList/PageVersionList';
import PageVersionList from '@/materials/dashboard/content/PageVersionList/PageVersionList';
import SendPageDialog from '@/materials/dashboard/content/SendPageDialog/SendPageDialog';
import SitePreview from '@/materials/dashboard/content/SitePreview/SitePreview';
import type { ClickedContent, PressedKey, PreviewDevice } from '@/materials/dashboard/content/SitePreview/SitePreview';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import type { Tables } from '@/types/database.types';

import '@/materials/dashboard/content/content.scss';
import './PageEditorPage.scss';

// The page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on the left, the page
// in the middle as it will be on the site, and the fields of the chosen block on the right. Every change is saved as a
// draft, which goes live only after the web developer approves it.

// Whether the loaded page waits for the one who opened it: a version sent to the web developer, opened by them. They read
// what changed, can still change it, and approve it.
const isWaitingForViewer = (page: LoadedPage, isWebDeveloper: boolean): boolean => page.open?.status === 'waiting' && isWebDeveloper;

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

// The keys the editor listens for (useHotkey); handleKey says what each one does. ⌘ or Ctrl with Delete or Backspace
// removes a block too, as it removes a file in a Mac's Finder.
const EDITOR_SHORTCUTS = [
	'escape',
	'mod+y',
	'mod+shift+z',
	'mod+z',
	'mod+d',
	'delete',
	'backspace',
	'mod+delete',
	'mod+backspace',
	'alt+arrowup',
	'alt+arrowdown',
];

// What the editor starts from: the open version holds what the page has now, also when it follows Home (null); without
// one, the live page.
const getOpenedDraft = (page: LoadedPage): PageDraft => ({
	blocks: (page.open?.blocks ?? page.liveBlocks) as PageBlock[],
	settings: getPageSettings(page.open ?? page.row),
	navigation: page.open ? toPartProps(page.open.navigation) : page.liveNavigation,
	footer: page.open ? toPartProps(page.open.footer) : page.liveFooter,
});

// Whether an id is that of the menu bar or the footer rather than of a block.
const isPartId = (id?: string): id is PartId => id === 'navigation' || id === 'footer';

type PageEditorProps = {
	// The page as it loaded when the editor opened, or as it loaded again after a step.
	page: LoadedPage;
	// Loads the page again, after a step (sending, publishing, approving, sending back).
	onReload: () => Promise<{ data?: LoadedPage | null; isSuccess: boolean }>;
};

// The editors drag, add, hide and remove blocks on the left; the middle shows the page on a computer, a tablet or a
// phone; the right holds the fields of the chosen block, the page itself or its versions. On a phone the blocks are a
// list and the fields open in a sheet. Every change is saved as a draft (page_versions) while the page on the site
// stays as it was; the editors send it for approval and can keep editing while it waits. The web developer opens it in
// the same editor, reads what changed under "Wijzigingen", can still change it, and approves it or sends it back with a
// word. The editor starts from the page as it loaded, and starts over from it after every step; in between, what the
// member types is the draft with its undo history.
const PageEditor = ({
	page,
	onReload,
}: PageEditorProps) => {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { modules, own } = useDashboard();
	const isWebDeveloper = own.roles.includes('web_developer');
	const history = useEditHistory<PageDraft>(getOpenedDraft(page));
	const { blocks, settings, navigation, footer } = history.value;
	const [selectedId, setSelectedId] = useState(blocks[0]?.id);
	// A version that waits for the web developer opens for them on what it changes.
	const [panel, setPanel] = useState<Panel>(isWaitingForViewer(page, isWebDeveloper) ? 'changes' : 'block');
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
	// the whole width. PageEditorPage.scss writes the grid as 3 + 6 + 3 columns in both states, because a browser animates
	// columns only between lists of the same shape.
	const [isPageOnly, setIsPageOnly] = useState(false);
	// Below the desktop width the bar has no screen picker: the page shows as it does on the screen it is edited on.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	// On a phone the fields of a block cover the page, so the space above them shows that block alone.
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [message, setMessage] = useState('');
	const [openVersionId, setOpenVersionId] = useState(page.open?.id);
	const [savedAt, setSavedAt] = useState(page.open?.edited_at);
	const [hasSaveFailed, setHasSaveFailed] = useState(false);
	// Whether the viewer changed the open version last: the web developer publishes only a change of their own without
	// sending it (someone else's draft is theirs to send).
	const [isDraftMine, setIsDraftMine] = useState(page.open?.edited_by === own.id);
	// The draft as it is in the database, to save only what changed since.
	const savedDraft = useRef(JSON.stringify(history.value));
	// Saves run one after the other, so a second save never inserts a second draft while the first is on its way.
	const saving = useRef<Promise<void>>(Promise.resolve());
	// The id of the open version, in a ref: a save that is already waiting in line reads the id the save before it made.
	const openIdRef = useRef(page.open?.id);
	// When the open version was last saved, in a ref: approving right after a save of the web developer's own sends that
	// moment as what they looked at.
	const savedAtRef = useRef(page.open?.edited_at);

	// After a step the page has loaded again: the editor starts over from it, as when it opened, and keeps the chosen
	// block.
	const applyLoadedPage = (loaded: LoadedPage) => {
		const openedDraft = getOpenedDraft(loaded);

		savedDraft.current = JSON.stringify(openedDraft);
		openIdRef.current = loaded.open?.id;
		history.reset(openedDraft);
		setOpenVersionId(loaded.open?.id);
		setSelectedId((current) => current ?? openedDraft.blocks[0]?.id);
		setSavedAt(loaded.open?.edited_at);
		savedAtRef.current = loaded.open?.edited_at;
		setIsDraftMine(loaded.open?.edited_by === own.id);

		if (isWaitingForViewer(loaded, isWebDeveloper)) {
			setPanel('changes');
		}
	};

	const reloadPage = async () => {
		const { data, isSuccess } = await onReload();

		if (isSuccess && data) {
			applyLoadedPage(data);
		}
	};

	// Saves the draft: a new version the first time, then that version. useCallback keeps it the same function between
	// renders, so the effect below runs again only when the draft changed.
	const saveDraft = useCallback((toSave: PageDraft) => {
		saving.current = saving.current.then(async () => {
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
				? await insertPageDraft({
					page_id: page.row.id,
					...row,
				})
				: await updatePageDraft(versionId, row);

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
	}, [page.row.id, queryClient]);

	// Saves a moment after the last change, and only what differs from what is saved (undo back to it saves again). It
	// waits for the draft only: a render for anything else (the pointer over a block) does not push the save back.
	useEffect(() => {
		if (JSON.stringify(history.value) === savedDraft.current) {
			return undefined;
		}

		const toSave = history.value;
		const timer = setTimeout(() => saveDraft(toSave), SAVE_DELAY);

		return () => clearTimeout(timer);
	}, [history.value, saveDraft]);

	// Saves a change that is still waiting for its timer, and waits until every save is done.
	const flushSave = async () => {
		if (JSON.stringify(history.value) !== savedDraft.current) {
			saveDraft(history.value);
		}

		await saving.current;
	};

	const selectedIndex = blocks.findIndex((block) => block.id === selectedId);
	const selected = blocks[selectedIndex];
	const isReview = isWaitingForViewer(page, isWebDeveloper);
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
	// that stops a drag) is left alone. False leaves the key to the browser.
	useHotkey(EDITOR_SHORTCUTS, (event) => {
		const target = event.target instanceof Element ? event.target : null;
		const isInField = Boolean(target?.matches('input, textarea, select, [contenteditable="true"]'));
		const isInPopup = Boolean(target?.closest('[role="dialog"], [role="menu"]'));

		if (event.defaultPrevented || isInField || isInPopup) {
			return false;
		}

		return handleKey({
			key: event.key,
			isMod: event.metaKey || event.ctrlKey,
			altKey: event.altKey,
			shiftKey: event.shiftKey,
		});
	});

	// A key pressed while the frame had the focus is pressed again on this window, so the shortcuts above handle it as if
	// it was pressed here. Its target is the window, so it never counts as a key in a field.
	const replayFrameKey = (pressed: PressedKey) => {
		window.dispatchEvent(new KeyboardEvent('keydown', {
			key: pressed.key,
			metaKey: pressed.isMod,
			altKey: pressed.altKey,
			shiftKey: pressed.shiftKey,
			cancelable: true,
		}));
	};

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
	const liveSince = latestLive ? `Live sinds ${formatDate(latestLive.decidedAt, 'day')}` : undefined;
	// The rows in the left column that open a panel of the page itself. On a computer the gear opens "Pagina" and
	// "Versies", so only "Wijzigingen" shows there (PageEditorPage.scss).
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
	const devName = page.webDeveloperName;
	const senderId = page.open?.sent_by ?? page.open?.edited_by;
	const senderName = getFirstNameOrSomeone(senderId ? page.people.get(senderId) : undefined);
	// Who last edited the version that is open, shown in "Versies" while it has changes.
	const editorId = page.open?.edited_by;
	const editor = editorId ? page.people.get(editorId) : undefined;
	let status = 'Live';
	let statusTone: TagTone | undefined = 'good';

	if (hasSaveFailed) {
		status = 'Niet opgeslagen';
		statusTone = 'red';
	} else if (isWaiting) {
		status = isWebDeveloper ? 'Wacht op jou' : `Wacht op ${devName}`;
		statusTone = 'yellow';
	} else if (openStatus === 'returned') {
		status = 'Teruggestuurd';
		statusTone = 'red';
	} else if (openVersionId !== undefined) {
		status = savedAt ? `Concept · opgeslagen ${formatDate(savedAt, 'time')}` : 'Concept';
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
			title: `De versie van ${formatDate(version.decidedAt, 'day')} is teruggezet.`,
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
			reloadPage();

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
		reloadPage();
	};

	const handleSend = () => runStep(
		() => sendPageForApproval(openIdRef.current ?? 0, message.trim() || undefined),
		`Verstuurd. ${devName} krijgt een melding.`,
		false,
	);

	const handlePublish = () => runStep(
		() => approvePageVersion(openIdRef.current ?? 0),
		`${settings.title} staat live.`,
		false,
	);

	const handleApprove = () => runStep(
		// What the web developer looked at, their own last change included: a version changed after that by someone else is
		// refused instead of going live unseen.
		() => approvePageVersion(openIdRef.current ?? 0, savedAtRef.current),
		`${page.row.title} staat live. ${senderName} krijgt een melding.`,
		true,
	);

	const handleReturn = () => runStep(
		() => returnPageVersion(openIdRef.current ?? 0, message.trim()),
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
	} else if (isWebDeveloper) {
		actions = [
			{
				value: 'Publiceren',
				disabled: !hasChanges || !isDraftMine,
				onClick: () => setIsSendOpen(true),
			},
		];
	}

	return (
		<div className="page-editor">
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
				<PageEditorBar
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
								text={`${getFirstNameOrSomeone(page.open.decided_by ? page.people.get(page.open.decided_by) : undefined)} stuurde het terug: “${page.open.return_message}”`}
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
							onKey={replayFrameKey}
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
							<PageVersionList
								items={page.liveVersions}
								changes={changes}
								draftAuthor={hasChanges ? getFirstNameOrSomeone(editor) : undefined}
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
					onClose={() => setIsAddOpen(false)}
				/>

				{contextMenu && (
					<BlockContextMenu
						x={contextMenu.x}
						y={contextMenu.y}
						items={buildContextMenuItems(contextMenu.index)}
						onClose={() => setContextMenu(undefined)}
					/>
				)}

				<SendPageDialog
					open={isSendOpen}
					problems={problems}
					changes={changes}
					developerName={devName}
					isPublish={isWebDeveloper}
					pageTitle={settings.title}
					pageAddress={`${getSiteHost()}${settings.path}`}
					message={message}
					onMessageChange={setMessage}
					onGoTo={handleGoTo}
					onSend={isWebDeveloper ? handlePublish : handleSend}
					onClose={() => setIsSendOpen(false)}
				/>

				<Modal
					open={isReturnOpen}
					onClose={() => setIsReturnOpen(false)}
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
		</div>
	);
};

// Loads the page each time the editor opens. While it loads, the editor shows its own shape (the bar, the blocks, the
// page and the fields) in pale blocks, so nothing jumps when they arrive; a load that fails shows the error with
// "Opnieuw proberen", also when loading again after a step fails. The editor draws its own bar, so it stands outside
// DashboardPage.
const PageEditorPage = () => {
	const searchParams = useSearchParams();
	const pageId = Number(searchParams.get('id'));
	const loaded = useQuery(sitePageQuery(pageId));

	if (loaded.isSuccess && loaded.data) {
		return (
			<PageEditor
				page={loaded.data}
				onReload={() => loaded.refetch()}
			/>
		);
	}

	if (loaded.isPending) {
		return (
			<div className="page-editor">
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
			</div>
		);
	}

	return (
		<div className="page-editor">
			<div
				className="page-editor-screen is-empty"
				data-colorset="secondary"
			>
				{loaded.isError && (
					<InlineError
						text="De pagina is niet geladen."
						onRetry={() => loaded.refetch()}
					/>
				)}
				{loaded.isSuccess && (
					<EmptyState
						amelia="peeking"
						text="Deze pagina bestaat niet (meer)."
					/>
				)}
			</div>
		</div>
	);
};

export default PageEditorPage;
