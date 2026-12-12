'use client';

// PageEditorPage is the page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on
// the left, the page in the middle as it will be on the site, and the fields of the chosen block on the right. Every
// change is saved as a draft, which goes live only after the web developer approves it.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { FramePage } from '@/data/content/pageFrame';
import type { LoadedPage, PartProps, SavedPageDraft } from '@/data/content/sitePages';
import {
	approvePageVersion,
	getFirstNameOrSomeone,
	getPageSettings,
	returnPageVersion,
	sendPageForApproval,
	sitePageQuery,
	sitePagesQuery,
	toPartProps,
	usePageDraftAutosave,
} from '@/data/content/sitePages';
import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { moveItem } from '@/hooks/useDragOrder';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useHotkey } from '@/hooks/useHotkey';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { BLOCKS, getBlockDefinition } from '@/lib/content/blockDefinitions';
import { buildPagePreviewUrl, SITE_PAGES_URL } from '@/lib/content/buildContentUrls';
import { findClickedField } from '@/lib/content/findClickedField';
import { getPageStepTag } from '@/lib/content/getPageStepTag';
import type { PageChange } from '@/lib/content/pageChanges';
import { findVersionChanges, groupChanges } from '@/lib/content/pageChanges';
import type { PageProblem } from '@/lib/content/pageProblems';
import { findDeadSiteLinks, findLinkToMovedPage, findProblems } from '@/lib/content/pageProblems';
import type { PageBlock, PageContent, PartId } from '@/lib/content/pageVersion';
import { getBlocksWithOwnParts, toPartBlock } from '@/lib/content/pageVersion';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import AddBlockDialog from '@/materials/dashboard/content/AddBlockDialog/AddBlockDialog';
import BlockContextMenu from '@/materials/dashboard/content/BlockContextMenu/BlockContextMenu';
import type { BlockFieldFocusRequest } from '@/materials/dashboard/content/BlockFields/BlockFields';
import BlockFields from '@/materials/dashboard/content/BlockFields/BlockFields';
import BlockIcon from '@/materials/dashboard/content/BlockIcon/BlockIcon';
import type { BlockDrop, BlockListPart } from '@/materials/dashboard/content/BlockList/BlockList';
import BlockList from '@/materials/dashboard/content/BlockList/BlockList';
import PageDiff from '@/materials/dashboard/content/PageDiff/PageDiff';
import PageEditorBar from '@/materials/dashboard/content/PageEditorBar/PageEditorBar';
import PageEditorPanel from '@/materials/dashboard/content/PageEditorPanel/PageEditorPanel';
import PageSettingsPanel from '@/materials/dashboard/content/PageSettingsPanel/PageSettingsPanel';
import type { LivePageVersion } from '@/materials/dashboard/content/PageVersionList/PageVersionList';
import PageVersionList from '@/materials/dashboard/content/PageVersionList/PageVersionList';
import SendPageDialog from '@/materials/dashboard/content/SendPageDialog/SendPageDialog';
import SitePreview from '@/materials/dashboard/content/SitePreview/SitePreview';
import type { ClickedContent, PressedKey, PreviewDevice } from '@/materials/dashboard/content/SitePreview/SitePreview';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import type { Tables } from '@/types/database.types';

// Whether the loaded page waits for the one who opened it: a version sent to the web developer, opened by them. They read
// what changed, can still change it, and approve it.
const isWaitingForViewer = (page: LoadedPage, isWebDeveloper: boolean): boolean => page.open?.status === 'waiting' && isWebDeveloper;

// The panel on the right: the fields of the chosen block, the page itself (the gear), its versions, or what the open
// version changes.
type PageEditorPanelKey = 'block' | 'page' | 'versions' | 'changes';

// Where "Blok toevoegen" puts the new block: its place among the blocks, and the words for the dialog ("onder Vragen").
type BlockPlace = {
	at: number;
	label?: string;
};

// How many rows of blocks and fields the editor shows while the page loads.
const SKELETON_ROW_COUNT = 5;

// The widths of the editor's three columns: the blocks, the page, the fields. The editor has them while the page loads
// too, so nothing jumps when it arrives.
const EDITOR_COLUMNS: Record<'left' | 'middle' | 'right', ResponsiveSpan> = {
	left: {
		default: 12,
		tablet: 4,
		desktop: 3,
	},
	middle: {
		default: 12,
		tablet: 8,
		desktop: 6,
	},
	right: {
		default: 12,
		desktop: 3,
	},
};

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

// The keys the editor listens for (useHotkey); findKeyCommand says what each one does. ⌘ or Ctrl with Delete or
// Backspace removes a block too, as it removes a file in a Mac's Finder.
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

// What a key does in the editor.
type EditorCommand = 'deselect' | 'redo' | 'undo' | 'duplicate' | 'remove' | 'up' | 'down';

// The command of a key, as the menus show them: ⌘/Ctrl+D "Dupliceren", Delete or Backspace "Verwijderen",
// ⌥/Alt+↑ and ↓ "Omhoog" and "Omlaag"; Escape lets go of the chosen block, ⌘Z and ⇧⌘Z (or Ctrl+Y) undo and redo.
// None for any other key.
const findKeyCommand = (pressed: PressedKey): EditorCommand | undefined => {
	const key = pressed.key.toLowerCase();

	if (key === 'escape') {
		return 'deselect';
	}

	if (pressed.isMod && (key === 'y' || (key === 'z' && pressed.isShift))) {
		return 'redo';
	}

	if (pressed.isMod && key === 'z') {
		return 'undo';
	}

	if (pressed.isMod && key === 'd') {
		return 'duplicate';
	}

	if (key === 'delete' || key === 'backspace') {
		return 'remove';
	}

	if (pressed.isAlt && key === 'arrowup') {
		return 'up';
	}

	if (pressed.isAlt && key === 'arrowdown') {
		return 'down';
	}

	return undefined;
};

// What the editor starts from: the open version holds what the page has now, also when it follows Home (null); without
// one, the live page.
const getOpenedDraft = (page: LoadedPage): PageContent => ({
	blocks: (page.open?.blocks ?? page.liveBlocks) as PageBlock[],
	settings: getPageSettings(page.open ?? page.row),
	navigation: page.open ? toPartProps(page.open.navigation) : page.liveNavigation,
	footer: page.open ? toPartProps(page.open.footer) : page.liveFooter,
});

// Whether an id is that of the menu bar or the footer rather than of a block.
const isPartId = (id?: string): id is PartId => id === 'navigation' || id === 'footer';

// What the editor's bar says about the version.
type EditorStatusSource = {
	hasSaveFailed: boolean;
	openStatus?: Tables<'page_versions'>['status'];
	isWebDeveloper: boolean;
	developerName: string;
	openVersionId?: number;
	savedAt?: string;
};

// Where the version stands, for the bar: a failed save in red, waiting or sent back as everywhere, a draft as quiet text
// with the time it was saved, and otherwise "Live".
const getEditorStatus = ({
	hasSaveFailed,
	openStatus,
	isWebDeveloper,
	developerName,
	openVersionId,
	savedAt,
}: EditorStatusSource): TagProps => {
	if (hasSaveFailed) {
		return {
			value: 'Niet opgeslagen',
			tone: 'red',
		};
	}

	if (openStatus === 'waiting' || openStatus === 'returned') {
		return getPageStepTag(openStatus, isWebDeveloper, developerName);
	}

	if (openVersionId !== undefined) {
		return { value: savedAt ? `Concept · opgeslagen ${formatDate(savedAt, 'time')}` : 'Concept' };
	}

	return getPageStepTag('live', isWebDeveloper, developerName);
};

// What decides the next steps in the bar.
type EditorActionsSource = {
	isReview: boolean;
	isWebDeveloper: boolean;
	hasChanges: boolean;
	isDraftMine: boolean;
	onSend: () => void;
	onReturn: () => void;
	onApprove: () => void;
};

// The next steps in the bar: "Ter goedkeuring" for an editor; "Publiceren" for the web developer's own change;
// "Terugsturen" and "Goedkeuren en publiceren" for a version that waits for them.
const buildEditorActions = ({
	isReview,
	isWebDeveloper,
	hasChanges,
	isDraftMine,
	onSend,
	onReturn,
	onApprove,
}: EditorActionsSource): ButtonProps[] => {
	if (isReview) {
		return [
			{
				value: 'Terugsturen',
				variant: 'outline',
				onClick: onReturn,
			},
			{
				value: 'Goedkeuren en publiceren',
				onClick: onApprove,
			},
		];
	}

	if (isWebDeveloper) {
		return [
			{
				value: 'Publiceren',
				disabled: !hasChanges || !isDraftMine,
				onClick: onSend,
			},
		];
	}

	return [
		{
			value: 'Ter goedkeuring',
			icon: 'send',
			disabled: !hasChanges,
			onClick: onSend,
		},
	];
};

// The line under "Wijzigingen": how many blocks (and the page's own settings) differ from the live page.
const formatChangesLine = (changedCount: number): string => {
	if (changedCount === 1) {
		return '1 ding anders dan live';
	}

	if (changedCount > 1) {
		return `${changedCount} dingen anders dan live`;
	}

	return 'Niets veranderd';
};

// The items of the menu bar the page shows, for "Actief in het menu": those with a name and an address (an item that
// was just added has neither yet).
const buildNavItems = (navigation: PageBlock): NavLink[] => {
	const navItems: NavLink[] = [];

	for (const item of (navigation.props.items ?? []) as { value?: string; url?: string }[]) {
		if (item.value && item.url) {
			navItems.push({
				value: item.value,
				url: item.url,
			});
		}
	}

	return navItems;
};

// A row in the left column that opens a panel of the page itself.
type PageEditorMoreRow = {
	panel: PageEditorPanelKey;
	icon: IconName;
	value: string;
	text: string;
	// On a computer the gear opens "Pagina" and "Versies", so only "Wijzigingen" shows there.
	isHidden: boolean;
};

// "Pagina", "Versies" and "Wijzigingen" under the blocks, each with the line that says what it holds now.
const buildMoreRows = (liveSince: string | undefined, changesLine: string): PageEditorMoreRow[] => [
	{
		panel: 'page',
		icon: 'settings',
		value: 'Pagina',
		text: 'Titel, adres, menu, delen',
		isHidden: true,
	},
	{
		panel: 'versions',
		icon: 'history',
		value: 'Versies',
		text: liveSince ?? 'Nog nooit live',
		isHidden: true,
	},
	{
		panel: 'changes',
		icon: 'edit',
		value: 'Wijzigingen',
		text: changesLine,
		isHidden: false,
	},
];

type PageEditorMoreRowsProps = {
	// The rows, in order.
	items: PageEditorMoreRow[];
	// Called with the panel of the row that is pressed.
	onOpen: (panel: PageEditorPanelKey) => void;
};

// The rows under the blocks that open the page itself, its versions or its changes.
const PageEditorMoreRows = ({
	items,
	onOpen,
}: PageEditorMoreRowsProps) => {
	return (
		<nav
			className="page-editor-more"
			aria-label="De pagina zelf"
		>
			{items.map((row) => (
				<Interactive
					key={row.panel}
					onClick={() => onOpen(row.panel)}
					className={classNames('page-editor-more-row', row.isHidden && 'is-hidden')}
				>
					<BlockIcon icon={row.icon} />
					<span className="page-editor-more-text">
						<span className="body">{row.value}</span>
						<span className="body is-small">{row.text}</span>
					</span>
					<Icon name="chevron-right" />
				</Interactive>
			))}
		</nav>
	);
};

type PageChangesPanelProps = {
	// "Wijzigingen", or "Wat <naam> veranderde" for the web developer who reviews it.
	title: string;
	// The word that came with the version, for the web developer who reviews it. Defaults to none.
	message?: string;
	// What the open version changes against the live page.
	changes: PageChange[];
	// Called with a block's id by a click on its name.
	onGoTo: (blockId: string) => void;
};

// "Wijzigingen": what the open version changes against the page that is live, each block's name a way to it.
const PageChangesPanel = ({
	title,
	message,
	changes,
	onGoTo,
}: PageChangesPanelProps) => {
	return (
		<PageEditorPanel
			tile={{ icon: 'edit' }}
			title={title}
			text="Tegenover de pagina die nu live staat"
			ariaLabel="Wijzigingen"
			className="page-changes"
		>
			{message && (
				<p className="body is-small page-changes-message">{`“${message}”`}</p>
			)}
			<PageDiff
				items={changes}
				onGoTo={onGoTo}
			/>
		</PageEditorPanel>
	);
};

type PagePartPanelProps = {
	// The menu bar or the footer the page shows.
	part: BlockListPart;
	// "Menubalk" or "Footer".
	label: string;
	// Whether the part can be changed (edit access to "Inhoud").
	canEdit: boolean;
	// Whether "Weer Home volgen" may let go of the page's own part: never on Home, which every page follows.
	canFollowHome: boolean;
	// The field to bring into view after a click on its text in the page (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with the part's new props, and the step it belongs to for "Ongedaan maken"; undefined follows Home again.
	onChange: (props: PartProps | undefined, group?: string) => void;
};

// The menu bar or the footer on the right: the fields of the page's own, or, while the page follows Home's, a line that
// says so with a way to make one of its own.
const PagePartPanel = ({
	part,
	label,
	canEdit,
	canFollowHome,
	focusRequest,
	onChange,
}: PagePartPanelProps) => {
	if (part.isFollowingHome) {
		return (
			<EmptyState
				icon="home"
				title={`${label} van Home`}
				text={`Deze pagina volgt de ${label.toLowerCase()} van Home. Verander je die op Home, dan verandert hij hier mee.`}
				action={canEdit
					? {
						value: `Eigen ${label.toLowerCase()} voor deze pagina`,
						variant: 'outline',
						// A copy of Home's to change for this page alone.
						onClick: () => onChange(structuredClone(part.block.props)),
					}
					: undefined}
			/>
		);
	}

	return (
		<BlockFields
			block={part.block}
			canEdit={canEdit}
			menuItems={canFollowHome
				? [{
					label: 'Weer Home volgen',
					icon: 'home',
					onClick: () => onChange(undefined),
				}]
				: []}
			focusRequest={focusRequest}
			onChange={(props, fieldPath) => onChange(props, `${part.block.id}:${fieldPath}`)}
		/>
	);
};

type ReturnPageDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The first name of who sent the version.
	senderName: string;
	// The word on why, as typed.
	message: string;
	// Called with the word as it is typed.
	onMessageChange: (message: string) => void;
	// Called when it closes.
	onClose: () => void;
	// Called by "Terugsturen".
	onConfirm: () => void;
};

// "Terugsturen naar <naam>": the web developer sends a version back with a word on why; the page stays as it was.
const ReturnPageDialog = ({
	open,
	senderName,
	message,
	onMessageChange,
	onClose,
	onConfirm,
}: ReturnPageDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`Terugsturen naar ${senderName}`}
			text={`${senderName} krijgt een melding. De pagina blijft zoals hij was.`}
			confirmLabel="Terugsturen"
			isConfirmDisabled={!message.trim()}
			onConfirm={onConfirm}
		>
			<Field label={`Bericht aan ${senderName}`}>
				<TextArea
					size="small"
					rows={3}
					maxLength={1000}
					value={message}
					onChange={(change) => onMessageChange(change.target.value)}
				/>
			</Field>
		</Modal>
	);
};

// While the page loads, the editor shows its own shape (the bar, the blocks, the page and the fields) in pale blocks, so
// nothing jumps when they arrive.
const PageEditorLoading = () => {
	return (
		<div
			className="page-editor is-loading"
			data-colorset="secondary"
			aria-busy="true"
		>
			<VisuallyHidden value="De pagina wordt geladen." />
			<div className="page-editor-loading-bar">
				<Skeleton />
			</div>
			<Columns>
				<Column
					span={EDITOR_COLUMNS.left}
					className="page-editor-left"
				>
					{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
						<Skeleton key={index} />
					))}
				</Column>
				<Column
					span={EDITOR_COLUMNS.middle}
					className="page-editor-middle"
				>
					<Skeleton />
				</Column>
				<Column
					span={EDITOR_COLUMNS.right}
					className="page-editor-right"
				>
					{Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
						<Skeleton key={index} />
					))}
				</Column>
			</Columns>
		</div>
	);
};

// Where the menu of a right-click opens: the block's place and the point in the window.
type BlockMenuPlace = {
	index: number;
	x: number;
	y: number;
};

type BlockCommandsOptions = {
	// The blocks of the draft, in their order.
	blocks: PageBlock[];
	// The place of the chosen block among them, or -1 when no block is chosen.
	selectedIndex: number;
	// Changes the blocks, as one step for "Ongedaan maken".
	changeBlocks: (update: (current: PageBlock[]) => PageBlock[]) => void;
	// Chooses a block and opens its fields, on a phone in the sheet over the list.
	onChoose: (id: string) => void;
	// Chooses a block and opens its fields where they are, as a right-click does.
	onSelect: (id: string) => void;
	// Sets the chosen block and nothing else, after a block is removed or put back.
	onSelectedIdChange: (id: string | undefined) => void;
};

// What the editor does to its blocks: add one through "Blok toevoegen" at a place, duplicate, move, hide and remove one,
// and the ⋯ and right-click menus that offer it, with what "Blok toevoegen" and the right-click menu have open.
const useBlockCommands = ({
	blocks,
	selectedIndex,
	changeBlocks,
	onChoose,
	onSelect,
	onSelectedIdChange,
}: BlockCommandsOptions) => {
	const [isAddOpen, setIsAddOpen] = useState(false);
	const [addPlace, setAddPlace] = useState<BlockPlace>({ at: 0 });
	const [contextMenu, setContextMenu] = useState<BlockMenuPlace>();
	const selected = blocks[selectedIndex];

	// Opens "Blok toevoegen" for a place in the list.
	const openAdd = (place: BlockPlace) => {
		setAddPlace(place);
		setIsAddOpen(true);
	};

	// "Blok toevoegen" under the list: the new block goes under the chosen one, or at the end when none is chosen.
	const openAddUnderChosen = () => {
		const under = selected ?? blocks.at(-1);

		openAdd({
			at: selected ? selectedIndex + 1 : blocks.length,
			label: under ? `onder ${getBlockDefinition(under).label}` : undefined,
		});
	};

	const add = (blockName: string) => {
		const added: PageBlock = {
			id: crypto.randomUUID(),
			block: blockName,
			props: structuredClone(BLOCKS[blockName]?.startProps ?? {}) as PageBlock['props'],
		};

		changeBlocks((current) => current.toSpliced(Math.min(addPlace.at, current.length), 0, added));
		onChoose(added.id);
	};

	const duplicate = (index: number) => {
		const original = blocks[index];

		if (!original) {
			return;
		}

		const copy: PageBlock = {
			...structuredClone(original),
			id: crypto.randomUUID(),
		};

		changeBlocks((current) => current.toSpliced(index + 1, 0, copy));
		onChoose(copy.id);
	};

	// Removing asks nothing first: the toast's "Ongedaan maken" puts the block back in its place.
	const remove = (index: number) => {
		const removed = blocks[index];

		if (!removed) {
			return;
		}

		const next = blocks.toSpliced(index, 1);

		changeBlocks(() => next);
		onSelectedIdChange(next[Math.min(index, next.length - 1)]?.id);
		notify({
			title: `${getBlockDefinition(removed).label} is weggehaald.`,
			onUndo: () => {
				changeBlocks((current) => current.toSpliced(Math.min(index, current.length), 0, removed));
				onSelectedIdChange(removed.id);
			},
		});
	};

	const move = (from: number, to: number) => {
		changeBlocks((current) => moveItem(current, from, to));
	};

	// A block dragged in the page and let go above another one (beforeId), or below the last.
	const moveBefore = (blockId: string, beforeId?: string) => {
		const from = blocks.findIndex((block) => block.id === blockId);
		const before = beforeId ? blocks.findIndex((block) => block.id === beforeId) : blocks.length;
		// Taking the block out first shifts every place below it up by one.
		const to = before > from ? before - 1 : before;

		if (from >= 0 && before >= 0 && to !== from) {
			move(from, to);
		}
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
				onClick: () => duplicate(index),
			},
			{
				label: 'Omhoog',
				icon: 'arrow-up',
				shortcut: shortcuts.up,
				disabled: index === 0,
				onClick: () => move(index, index - 1),
			},
			{
				label: 'Omlaag',
				icon: 'arrow-down',
				shortcut: shortcuts.down,
				disabled: index === blocks.length - 1,
				onClick: () => move(index, index + 1),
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
				onClick: () => remove(index),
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
	const openContextMenu = (index: number, x: number, y: number) => {
		const block = blocks[index];

		if (!block) {
			return;
		}

		onSelect(block.id);
		setContextMenu({
			index,
			x,
			y,
		});
	};

	return {
		isAddOpen,
		addPlace,
		openAdd,
		openAddUnderChosen,
		closeAdd: () => setIsAddOpen(false),
		add,
		duplicate,
		remove,
		move,
		moveBefore,
		buildBlockMenuItems,
		contextMenu,
		openContextMenu,
		openContextMenuFor: (blockId: string, x: number, y: number) => openContextMenu(blocks.findIndex((block) => block.id === blockId), x, y),
		closeContextMenu: () => setContextMenu(undefined),
		buildContextMenuItems,
	};
};

type PageStepsOptions = {
	// The page as it loaded, for its title once it is approved.
	page: LoadedPage;
	// The page's title as it is in the editor, for its title once the web developer published it.
	pageTitle: string;
	// The first name of the web developer, who gets a notification of what is sent.
	developerName: string;
	// The first name of who sent the version, who gets a notification of what is approved or sent back.
	senderName: string;
	// Saves what still waits and gives the version as it is saved (usePageDraftAutosave).
	flushSave: () => Promise<SavedPageDraft>;
	// Loads the page again, and starts the editor over from it.
	reloadPage: () => Promise<void>;
};

// The steps after editing: "Ter goedkeuring", "Publiceren" (the web developer's own change), "Goedkeuren en publiceren"
// and "Terugsturen", with the dialogs that ask for them and the word that goes with them. Each saves what still waits
// first, then calls its function of the database, says how it went, and loads the page again or goes to the list.
const usePageSteps = ({
	page,
	pageTitle,
	developerName,
	senderName,
	flushSave,
	reloadPage,
}: PageStepsOptions) => {
	const router = useRouter();
	const queryClient = useQueryClient();
	const [message, setMessage] = useState('');
	const [isSendOpen, setIsSendOpen] = useState(false);
	const [isReturnOpen, setIsReturnOpen] = useState(false);

	// Sends, publishes, approves or sends back the version as it is saved, then shows the result.
	const runStep = async (step: (saved: SavedPageDraft) => PromiseLike<{ error: { code?: string } | null }>, done: string, isLeaving: boolean) => {
		const saved = await flushSave();
		const { error } = await step(saved);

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
			router.push(SITE_PAGES_URL);

			return;
		}

		setMessage('');
		reloadPage();
	};

	const send = () => runStep(
		({ versionId }) => sendPageForApproval(versionId ?? 0, message.trim() || undefined),
		`Verstuurd. ${developerName} krijgt een melding.`,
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
		`${page.row.title} staat live. ${senderName} krijgt een melding.`,
		true,
	);

	const sendBack = () => runStep(
		({ versionId }) => returnPageVersion(versionId ?? 0, message.trim()),
		`Teruggestuurd. ${senderName} krijgt een melding.`,
		true,
	);

	return {
		message,
		setMessage,
		isSendOpen,
		openSend: () => setIsSendOpen(true),
		closeSend: () => setIsSendOpen(false),
		isReturnOpen,
		openReturn: () => {
			setMessage('');
			setIsReturnOpen(true);
		},
		closeReturn: () => setIsReturnOpen(false),
		send,
		publish,
		approve,
		sendBack,
	};
};

type PageEditorKeysOptions = {
	// Whether a dialog or a menu at the pointer is open: then the keys leave the blocks alone.
	isOverlayOpen: boolean;
	// Whether a block, the menu bar or the footer is chosen, which Escape lets go of.
	hasChoice: boolean;
	// Whether the page can be changed (edit access to "Inhoud").
	canEdit: boolean;
	// The place of the chosen block among the blocks, or -1 when no block is chosen.
	selectedIndex: number;
	// How many blocks the page has, so the last one does not move down.
	blockCount: number;
	// Called by Escape.
	onDeselect: () => void;
	// Called by ⌘Z.
	onUndo: () => void;
	// Called by ⇧⌘Z or Ctrl+Y.
	onRedo: () => void;
	// Called by ⌘/Ctrl+D with the chosen block's place.
	onDuplicate: (index: number) => void;
	// Called by Delete or Backspace with the chosen block's place.
	onRemove: (index: number) => void;
	// Called by ⌥/Alt+↑ or ↓ with the chosen block's place and its new one.
	onMove: (from: number, to: number) => void;
};

// The editor's keys, the same whether the focus is in the editor or in the page in the middle: the frame passes its
// keys on, and the replayFrameKey it gives presses them again on this window.
const usePageEditorKeys = ({
	isOverlayOpen,
	hasChoice,
	canEdit,
	selectedIndex,
	blockCount,
	onDeselect,
	onUndo,
	onRedo,
	onDuplicate,
	onRemove,
	onMove,
}: PageEditorKeysOptions) => {
	// Runs the command of a key. Returns whether the key did something, so the browser leaves out its own meaning of it
	// (⌘D makes a bookmark).
	const handleKey = (pressed: PressedKey): boolean => {
		const command = findKeyCommand(pressed);

		if (isOverlayOpen || !command) {
			return false;
		}

		if (command === 'deselect') {
			if (!hasChoice) {
				return false;
			}

			onDeselect();

			return true;
		}

		if (!canEdit) {
			return false;
		}

		if (command === 'redo') {
			onRedo();

			return true;
		}

		if (command === 'undo') {
			onUndo();

			return true;
		}

		if (selectedIndex < 0) {
			return false;
		}

		if (command === 'duplicate') {
			onDuplicate(selectedIndex);

			return true;
		}

		if (command === 'remove') {
			onRemove(selectedIndex);

			return true;
		}

		if (command === 'up' && selectedIndex > 0) {
			onMove(selectedIndex, selectedIndex - 1);

			return true;
		}

		if (command === 'down' && selectedIndex < blockCount - 1) {
			onMove(selectedIndex, selectedIndex + 1);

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
			isAlt: event.altKey,
			isShift: event.shiftKey,
		});
	});

	// A key pressed while the frame had the focus is pressed again on this window, so the shortcuts above handle it as if
	// it was pressed here. Its target is the window, so it never counts as a key in a field.
	const replayFrameKey = (pressed: PressedKey) => {
		window.dispatchEvent(new KeyboardEvent('keydown', {
			key: pressed.key,
			metaKey: pressed.isMod,
			altKey: pressed.isAlt,
			shiftKey: pressed.isShift,
			cancelable: true,
		}));
	};

	return replayFrameKey;
};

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
// member types is the draft with its undo history. What is chosen and which panel is open live here; the blocks'
// commands, the steps and the keys are hooks of their own above.
const PageEditor = ({
	page,
	onReload,
}: PageEditorProps) => {
	const { modules, own } = useDashboard();
	const { isWebDeveloper } = own;
	const canEdit = hasEditAccess(modules, 'content');
	const history = useEditHistory<PageContent>(getOpenedDraft(page));
	const { blocks, settings, navigation, footer } = history.value;
	const autosave = usePageDraftAutosave(page, history.value, own.id);
	const [selectedId, setSelectedId] = useState(blocks[0]?.id);
	// A version that waits for the web developer opens for them on what it changes.
	const [panel, setPanel] = useState<PageEditorPanelKey>(isWaitingForViewer(page, isWebDeveloper) ? 'changes' : 'block');
	const [device, setDevice] = useState<PreviewDevice>('computer');
	// On a phone the fields of a block open in a sheet over the list.
	const [isSheetOpen, setIsSheetOpen] = useState(false);
	// The block under the pointer, in the list or in the page in the middle; both mark it.
	const [hoveredId, setHoveredId] = useState<string>();
	const [drop, setDrop] = useState<BlockDrop>();
	// The field the fields on the right bring into view and focus, after a click on its text or photo in the page.
	const [focusRequest, setFocusRequest] = useState<BlockFieldFocusRequest>();
	// Whether only the page shows: the blocks and the fields fade and their columns shrink to nothing, so the page has
	// the whole width. PageEditorPage.scss writes the grid as 3 + 6 + 3 columns in both states, because a browser animates
	// columns only between lists of the same shape.
	const [isPageOnly, setIsPageOnly] = useState(false);
	// Below the desktop width the bar has no screen picker: the page shows as it does on the screen it is edited on.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	// On a phone the fields of a block cover the page, so the space above them shows that block alone.
	const isPhone = useMediaQuery(PHONE_QUERY);
	const selectedIndex = blocks.findIndex((block) => block.id === selectedId);
	const selected = blocks[selectedIndex];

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
	const keepChoiceIn = (result?: PageContent) => {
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

	// The settings button in the bar opens the page's own panel, and closes it again to the chosen block.
	const handleToggleSettings = () => setPanel(panel === 'page' ? 'block' : 'page');

	const blockCommands = useBlockCommands({
		blocks,
		selectedIndex,
		changeBlocks,
		onChoose: handleChooseBlock,
		onSelect: selectBlock,
		onSelectedIdChange: setSelectedId,
	});

	// After a step the page has loaded again: the editor starts over from it, as when it opened, and keeps the chosen
	// block.
	const applyLoadedPage = (loaded: LoadedPage) => {
		const openedDraft = getOpenedDraft(loaded);

		autosave.reset(loaded, openedDraft);
		history.reset(openedDraft);
		setSelectedId((current) => current ?? openedDraft.blocks[0]?.id);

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

	const developerName = page.webDeveloperName;
	const senderId = page.open?.sent_by ?? page.open?.edited_by;
	const senderName = getFirstNameOrSomeone(senderId ? page.people.get(senderId) : undefined);
	const steps = usePageSteps({
		page,
		pageTitle: settings.title,
		developerName,
		senderName,
		flushSave: autosave.flushSave,
		reloadPage,
	});
	const replayFrameKey = usePageEditorKeys({
		// While a dialog or a menu at the pointer is open, the keys leave the blocks alone.
		isOverlayOpen: blockCommands.isAddOpen || steps.isSendOpen || steps.isReturnOpen || blockCommands.contextMenu !== undefined,
		hasChoice: selectedId !== undefined,
		canEdit,
		selectedIndex,
		blockCount: blocks.length,
		onDeselect: deselectBlock,
		onUndo: handleUndo,
		onRedo: handleRedo,
		onDuplicate: blockCommands.duplicate,
		onRemove: blockCommands.remove,
		onMove: blockCommands.move,
	});

	const isReview = isWaitingForViewer(page, isWebDeveloper);
	// The page's own menu bar and footer as blocks, for their fields and the click on them in the page.
	const ownParts = [
		...(navigation ? [toPartBlock('navigation', navigation)] : []),
		...(footer ? [toPartBlock('footer', footer)] : []),
	];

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
	const hasChanges = autosave.openVersionId !== undefined && changes.length > 0;
	const [latestLive] = page.liveVersions;
	const liveSince = latestLive ? `Live sinds ${formatDate(latestLive.decidedAt, 'day')}` : undefined;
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
	// The frame reads them as the props of Navigation and Footer they are stored as.
	const previewFrame = {
		path: settings.path,
		navigation,
		footer,
		activeMenuUrl: settings.activeMenuUrl || undefined,
	} as FramePage;
	// Who last edited the version that is open, shown in "Versies" while it has changes.
	const editorId = page.open?.edited_by;
	const editor = editorId ? page.people.get(editorId) : undefined;
	const status = getEditorStatus({
		hasSaveFailed: autosave.hasSaveFailed,
		openStatus: page.open?.status,
		isWebDeveloper,
		developerName,
		openVersionId: autosave.openVersionId,
		savedAt: autosave.savedAt,
	});

	// "Terugzetten": the blocks and settings of that version become the draft. The database allows it because they are
	// exactly those of a version that was approved before; the toast takes it back.
	const handleRestore = (version: LivePageVersion) => {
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
		steps.closeSend();

		if (problem.blockId) {
			handleChooseBlock(problem.blockId);

			return;
		}

		setPanel('page');
		setIsSheetOpen(true);
	};

	return (
		<div
			className={classNames('page-editor', isSheetOpen && 'is-sheet-open', isPageOnly && 'is-page-only', blockPreview && 'is-block-preview')}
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
				device={device}
				onDeviceChange={setDevice}
				canUndo={history.canUndo}
				canRedo={history.canRedo}
				onUndo={canEdit ? handleUndo : undefined}
				onRedo={canEdit ? handleRedo : undefined}
				isSettingsOpen={panel === 'page'}
				onSettings={canEdit ? handleToggleSettings : undefined}
				isPageOnly={isPageOnly}
				onPageOnlyChange={setIsPageOnly}
				actions={buildEditorActions({
					isReview,
					isWebDeveloper,
					hasChanges,
					isDraftMine: autosave.isDraftMine,
					onSend: steps.openSend,
					onReturn: steps.openReturn,
					onApprove: steps.approve,
				})}
			/>

			<Columns>
				<Column
					span={EDITOR_COLUMNS.left}
					className="page-editor-left"
				>
					{page.open?.status === 'returned' && page.open.return_message && (
						<Hint
							icon="info"
							text={`${getFirstNameOrSomeone(page.open.decided_by ? page.people.get(page.open.decided_by) : undefined)} stuurde het terug: “${page.open.return_message}”`}
						/>
					)}
					{autosave.hasSaveFailed && <InlineError text="Je laatste wijziging is niet opgeslagen. Probeer het nog eens." />}
					<BlockList
						items={blocks}
						selectedId={panel === 'block' ? selectedId : undefined}
						hoveredId={hoveredId}
						canArrange={canEdit}
						navigation={navigationPart}
						footer={footerPart}
						onSelect={handleChooseBlock}
						onHover={setHoveredId}
						onMove={blockCommands.move}
						getMenuItems={blockCommands.buildBlockMenuItems}
						onMenu={blockCommands.openContextMenu}
						onAdd={blockCommands.openAddUnderChosen}
						onInsert={(at, placeLabel) => blockCommands.openAdd({
							at,
							label: placeLabel,
						})}
						onDropChange={setDrop}
					/>
					<PageEditorMoreRows
						items={buildMoreRows(liveSince, formatChangesLine(groupChanges(changes).length))}
						onOpen={(opened) => {
							setPanel(opened);
							setIsSheetOpen(true);
						}}
					/>
				</Column>

				<Column
					span={EDITOR_COLUMNS.middle}
					className="page-editor-middle"
				>
					<SitePreview
						src={buildPagePreviewUrl(page.row.id)}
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
						onBlockMenu={canEdit ? blockCommands.openContextMenuFor : undefined}
						onBlockMove={canEdit ? blockCommands.moveBefore : undefined}
						onKey={replayFrameKey}
					/>
				</Column>

				<Column
					span={EDITOR_COLUMNS.right}
					className="page-editor-right"
				>
					{panel === 'page' && (
						<PageSettingsPanel
							settings={settings}
							canEdit={canEdit}
							takenPaths={takenPaths}
							navItems={buildNavItems(navigationPart.block)}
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
							developerName={developerName}
							canEdit={canEdit}
							onRestore={handleRestore}
						/>
					)}
					{panel === 'changes' && (
						<PageChangesPanel
							title={isReview ? `Wat ${senderName} veranderde` : 'Wijzigingen'}
							message={isReview ? page.open?.message ?? undefined : undefined}
							changes={changes}
							onGoTo={selectBlock}
						/>
					)}
					{panel === 'block' && selected && (
						<BlockFields
							key={selected.id}
							block={selected}
							canEdit={canEdit}
							menuItems={canEdit ? blockCommands.buildBlockMenuItems(selectedIndex) : []}
							focusRequest={focusRequest}
							onChange={(props, fieldPath) => changeBlocks((current) => current.map((block) => (block.id === selected.id
								? {
									...block,
									props,
								}
								: block)), `${selected.id}:${fieldPath}`)}
						/>
					)}
					{panel === 'block' && selectedPartId && selectedPart && (
						<PagePartPanel
							key={selectedPartId}
							part={selectedPart}
							label={getBlockDefinition(selectedPart.block).label}
							canEdit={canEdit}
							canFollowHome={canEdit && !isHome}
							focusRequest={focusRequest}
							onChange={(props, group) => changePart(selectedPartId, props, group)}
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
				open={blockCommands.isAddOpen}
				placeLabel={blockCommands.addPlace.label}
				onAdd={blockCommands.add}
				onClose={blockCommands.closeAdd}
			/>

			{blockCommands.contextMenu && (
				<BlockContextMenu
					x={blockCommands.contextMenu.x}
					y={blockCommands.contextMenu.y}
					items={blockCommands.buildContextMenuItems(blockCommands.contextMenu.index)}
					onClose={blockCommands.closeContextMenu}
				/>
			)}

			<SendPageDialog
				open={steps.isSendOpen}
				problems={problems}
				changes={changes}
				developerName={developerName}
				isPublish={isWebDeveloper}
				pageTitle={settings.title}
				pageAddress={`${getSiteHost()}${settings.path}`}
				message={steps.message}
				onMessageChange={steps.setMessage}
				onGoTo={handleGoTo}
				onSend={isWebDeveloper ? steps.publish : steps.send}
				onClose={steps.closeSend}
			/>

			<ReturnPageDialog
				open={steps.isReturnOpen}
				senderName={senderName}
				message={steps.message}
				onMessageChange={steps.setMessage}
				onClose={steps.closeReturn}
				onConfirm={steps.sendBack}
			/>
		</div>
	);
};

// Loads the page each time the editor opens. While it loads, the editor shows its own shape in pale blocks; a load that
// fails shows the error with "Opnieuw proberen", also when loading again after a step fails. The editor draws its own
// bar, so it stands outside DashboardPage.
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
		return <PageEditorLoading />;
	}

	return (
		<div
			className="page-editor is-empty"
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
	);
};

export default PageEditorPage;
