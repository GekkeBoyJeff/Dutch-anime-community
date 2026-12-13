'use client';

// PageEditorPage is the page editor over the whole screen, at /dashboard/inhoud/pagina/?id=…: the blocks of a page on
// the left, the page in the middle as it will be on the site, and the fields of the chosen block on the right. Every
// change is saved as a draft, which goes live only after the web developer approves it.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { FramePage } from '@/data/content/pageFrame';
import type { LoadedPage, PartProps } from '@/data/content/sitePages';
import {
	getPageSettings,
	sitePageQuery,
	toPartProps,
	usePageDraftAutosave,
	usePageSteps,
} from '@/data/content/sitePages';
import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import {
	buildBlockCommands,
	buildBlockMenuItems,
	buildContextMenuItems,
	useAddBlock,
	useBlockContextMenu,
} from '@/hooks/content/blockCommands';
import { usePageEditorKeys } from '@/hooks/content/usePageEditorKeys';
import { useDashboard } from '@/hooks/useDashboard';
import { useEditHistory } from '@/hooks/useEditHistory';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { getBlockDefinition } from '@/lib/content/blockDefinitions';
import { buildPagePreviewUrl } from '@/lib/content/buildContentUrls';
import { findClickedField } from '@/lib/content/findClickedField';
import { getPageStepTag } from '@/lib/content/getPageStepTag';
import type { PageChange } from '@/lib/content/pageChanges';
import { findVersionChanges, groupChanges } from '@/lib/content/pageChanges';
import type { PageProblem } from '@/lib/content/pageProblems';
import { findDeadSiteLinks, findLinkToMovedPage, findProblems } from '@/lib/content/pageProblems';
import type { PageBlock, PageContent, PageSettings, PartId } from '@/lib/content/pageVersion';
import { getBlocksWithOwnParts, isPartId, toPartBlock } from '@/lib/content/pageVersion';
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
import type { ClickedContent, PreviewDevice } from '@/materials/dashboard/content/SitePreview/SitePreview';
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

// What the editor starts from: the open version holds what the page has now, also when it follows Home (null); without
// one, the live page.
const getOpenedDraft = (page: LoadedPage): PageContent => ({
	blocks: (page.open?.blocks ?? page.liveBlocks) as PageBlock[],
	settings: getPageSettings(page.open ?? page.row),
	navigation: page.open ? toPartProps(page.open.navigation) : page.liveNavigation,
	footer: page.open ? toPartProps(page.open.footer) : page.liveFooter,
});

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
			iconPosition: 'end',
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

// The dialogs of the steps after editing ("Ter goedkeuring" or "Publiceren", and "Terugsturen"), and the word that goes
// with them.
const usePageStepDialogs = () => {
	const [message, setMessage] = useState('');
	const [isSendOpen, setIsSendOpen] = useState(false);
	const [isReturnOpen, setIsReturnOpen] = useState(false);

	// Once the database has answered a step, its dialog closes; after a step that went through, the word is emptied for
	// the next one.
	const handleStepAnswer = (hasWorked: boolean) => {
		setIsSendOpen(false);
		setIsReturnOpen(false);

		if (hasWorked) {
			setMessage('');
		}
	};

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
		handleStepAnswer,
	};
};

// The draft of the page with its undo history ("Ongedaan maken"), starting from the page as it loaded, and the changes
// the editor makes to its blocks, to one block's fields, to its own menu bar or footer, and to its settings.
const usePageDraft = (page: LoadedPage) => {
	const history = useEditHistory<PageContent>(getOpenedDraft(page));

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

	// A change in the fields of one block; typing in one field is one step.
	const changeBlockProps = (blockId: string, props: PageBlock['props'], fieldPath: string) => {
		changeBlocks((current) => current.map((block) => (block.id === blockId
			? {
				...block,
				props,
			}
			: block)), `${blockId}:${fieldPath}`);
	};

	// A change in the page's own settings (the gear); typing in one field is one step.
	const changeSettings = (next: PageSettings, field: string) => {
		history.change((draft) => ({
			...draft,
			settings: next,
		}), `page:${field}`);
	};

	return {
		history,
		changeBlocks,
		changePart,
		changeBlockProps,
		changeSettings,
	};
};

type PageEditorChoiceOptions = {
	// The blocks of the draft, in their order; the first is chosen when the editor opens.
	blocks: PageBlock[];
	// The panel the right side opens on.
	startPanel: PageEditorPanelKey;
	// Whether the page can be changed (edit access to "Inhoud"): letting go of a block then shows the page's settings.
	canEdit: boolean;
};

// What is chosen in the editor (a block, the menu bar or the footer), which panel the right side shows, and whether the
// sheet over the list is open on a phone, with the ways to change them.
const usePageEditorChoice = ({
	blocks,
	startPanel,
	canEdit,
}: PageEditorChoiceOptions) => {
	const [selectedId, setSelectedId] = useState(blocks[0]?.id);
	const [panel, setPanel] = useState<PageEditorPanelKey>(startPanel);
	// On a phone the fields of a block open in a sheet over the list.
	const [isSheetOpen, setIsSheetOpen] = useState(false);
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

	// Undo and redo. When the chosen block is not there afterwards (a copy taken back), the block above its place is
	// chosen instead, so there is always something to go on with.
	const keepChoiceIn = (result?: PageContent) => {
		if (!result || selectedId === undefined || isPartId(selectedId) || result.blocks.some((block) => block.id === selectedId)) {
			return;
		}

		setSelectedId(result.blocks[Math.max(selectedIndex - 1, 0)]?.id);
	};

	// Opens a panel of the page itself ("Pagina", "Versies", "Wijzigingen"), on a phone in the sheet over the list.
	const openPanel = (opened: PageEditorPanelKey) => {
		setPanel(opened);
		setIsSheetOpen(true);
	};

	// The settings button in the bar opens the page's own panel, and closes it again to the chosen block.
	const handleToggleSettings = () => setPanel(panel === 'page' ? 'block' : 'page');

	return {
		selectedId,
		setSelectedId,
		panel,
		setPanel,
		openPanel,
		isSheetOpen,
		closeSheet: () => setIsSheetOpen(false),
		selectedIndex,
		selected,
		selectBlock,
		deselectBlock,
		handleChooseBlock,
		keepChoiceIn,
		handleToggleSettings,
	};
};

// The menu bar and the footer as the list, the preview and the fields show them: the page's own, or Home's.
const getPageParts = (page: LoadedPage, { navigation, footer }: PageContent): { navigationPart: BlockListPart; footerPart: BlockListPart } => ({
	navigationPart: {
		block: toPartBlock('navigation', navigation ?? page.homeNavigation),
		isFollowingHome: navigation === undefined,
	},
	footerPart: {
		block: toPartBlock('footer', footer ?? page.homeFooter),
		isFollowingHome: footer === undefined,
	},
});

// What to fix or to know before sending. The fields of the page's own menu bar and footer (ownParts) are checked like
// those of the blocks, and so are their links; a page that menu bars or footers link to gets a note when it moves or
// goes off the site.
const findDraftProblems = (page: LoadedPage, draft: PageContent, ownParts: PageBlock[]): PageProblem[] => [
	...findProblems(getBlocksWithOwnParts(draft), draft.settings, page.takenPaths),
	...findDeadSiteLinks(ownParts, page.sitePaths),
	...findLinkToMovedPage(getPageSettings(page.row), draft.settings, page.siteLinks),
];

type PreviewClickOptions = {
	// The blocks of the draft, in their order.
	blocks: PageBlock[];
	// The page's own menu bar and footer as blocks (not Home's).
	ownParts: PageBlock[];
	// The chosen block, menu bar or footer, if any.
	selectedId?: string;
	// The panel the right side shows.
	panel: PageEditorPanelKey;
	// Chooses a block, the menu bar or the footer and shows its fields.
	onSelect: (id: string) => void;
};

// The click in the page in the middle, and the field it asks the right side to bring into view.
const usePreviewClick = ({
	blocks,
	ownParts,
	selectedId,
	panel,
	onSelect,
}: PreviewClickOptions) => {
	// The field the fields on the right bring into view and focus, after a click on its text or photo in the page.
	const [focusRequest, setFocusRequest] = useState<BlockFieldFocusRequest>();

	// A click on a block in the page chooses it; a click on a text or a photo of the chosen block brings its field into
	// view on the right and focuses it. Words that are in no field (they come from somewhere else) do nothing.
	const handleBlockClick = (blockId: string, clicked: ClickedContent) => {
		const block = [...blocks, ...ownParts].find((other) => other.id === blockId);

		// A menu bar or footer that follows Home has no fields here: it is chosen, which shows how to make it its own.
		if (!block) {
			if (isPartId(blockId)) {
				onSelect(blockId);
			}

			return;
		}

		if (blockId !== selectedId || panel !== 'block') {
			onSelect(blockId);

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

	return {
		focusRequest,
		handleBlockClick,
	};
};

// What the draft changes against the page that is live.
const findLiveChanges = (page: LoadedPage, draft: PageContent): PageChange[] => findVersionChanges({
	blocks: page.liveBlocks,
	settings: getPageSettings(page.row),
	navigation: page.liveNavigation,
	footer: page.liveFooter,
}, draft);

// "Live sinds <dag>" for the version that went live last; none for a page that was never live.
const getLiveSince = (page: LoadedPage): string | undefined => {
	const [latestLive] = page.liveVersions;

	return latestLive ? `Live sinds ${formatDate(latestLive.decidedAt, 'day')}` : undefined;
};

// What the page holds for the frame in the preview: its own menu bar and footer (none: Home's) and its current item.
// The frame reads them as the props of Navigation and Footer they are stored as.
const getPreviewFrame = ({
	settings,
	navigation,
	footer,
}: PageContent): FramePage => ({
	path: settings.path,
	navigation,
	footer,
	activeMenuUrl: settings.activeMenuUrl || undefined,
} as FramePage);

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
// member types is the draft with its undo history. PageEditor ties together the draft, what is chosen, the blocks'
// commands, the steps and the keys, each a hook of its own.
const PageEditor = ({
	page,
	onReload,
}: PageEditorProps) => {
	const { modules, own } = useDashboard();
	const { isWebDeveloper } = own;
	const canEdit = hasEditAccess(modules, 'content');
	const {
		history,
		changeBlocks,
		changePart,
		changeBlockProps,
		changeSettings,
	} = usePageDraft(page);
	const { blocks, settings } = history.value;
	const autosave = usePageDraftAutosave(page, history.value, own.id);
	const isReview = isWaitingForViewer(page, isWebDeveloper);
	const choice = usePageEditorChoice({
		blocks,
		// A version that waits for the web developer opens for them on what it changes.
		startPanel: isReview ? 'changes' : 'block',
		canEdit,
	});
	// The chosen block as a name of its own, so the fields' onChange below still knows it is there (TypeScript narrows a
	// name inside a callback, not a property).
	const { selected } = choice;
	const [device, setDevice] = useState<PreviewDevice>('computer');
	// The block under the pointer, in the list or in the page in the middle; both mark it.
	const [hoveredId, setHoveredId] = useState<string>();
	const [drop, setDrop] = useState<BlockDrop>();
	// Whether only the page shows: the blocks and the fields fade and their columns shrink to nothing, so the page has
	// the whole width. PageEditorPage.scss writes the grid as 3 + 6 + 3 columns in both states, because a browser animates
	// columns only between lists of the same shape.
	const [isPageOnly, setIsPageOnly] = useState(false);
	// Below the desktop width the bar has no screen picker: the page shows as it does on the screen it is edited on.
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);
	// On a phone the fields of a block cover the page, so the space above them shows that block alone.
	const isPhone = useMediaQuery(PHONE_QUERY);

	const handleUndo = () => {
		choice.keepChoiceIn(history.previousValue);
		history.undo();
	};

	const handleRedo = () => {
		choice.keepChoiceIn(history.nextValue);
		history.redo();
	};

	const addBlock = useAddBlock({
		blocks,
		selectedIndex: choice.selectedIndex,
		changeBlocks,
		onChoose: choice.handleChooseBlock,
	});
	const blockCommands = buildBlockCommands({
		blocks,
		changeBlocks,
		onChoose: choice.handleChooseBlock,
		onSelectedIdChange: choice.setSelectedId,
	});
	const contextMenu = useBlockContextMenu({
		blocks,
		onSelect: choice.selectBlock,
	});

	// After a step the page has loaded again: the editor starts over from it, as when it opened, and keeps the chosen
	// block.
	const applyLoadedPage = (loaded: LoadedPage) => {
		const openedDraft = getOpenedDraft(loaded);

		autosave.reset(loaded, openedDraft);
		history.reset(openedDraft);
		choice.setSelectedId((current) => current ?? openedDraft.blocks[0]?.id);

		if (isWaitingForViewer(loaded, isWebDeveloper)) {
			choice.setPanel('changes');
		}
	};

	const reloadPage = async () => {
		const { data, isSuccess } = await onReload();

		if (isSuccess && data) {
			applyLoadedPage(data);
		}
	};

	const developerName = page.webDeveloperName;
	const stepDialogs = usePageStepDialogs();
	const steps = usePageSteps({
		page,
		pageTitle: settings.title,
		message: stepDialogs.message,
		flushSave: autosave.flushSave,
		reloadPage,
		onAnswer: stepDialogs.handleStepAnswer,
	});
	const replayFrameKey = usePageEditorKeys({
		// While a dialog or a menu at the pointer is open, the keys leave the blocks alone.
		isOverlayOpen: addBlock.isOpen || stepDialogs.isSendOpen || stepDialogs.isReturnOpen || contextMenu.place !== undefined,
		hasChoice: choice.selectedId !== undefined,
		canEdit,
		selectedIndex: choice.selectedIndex,
		blockCount: blocks.length,
		onDeselect: choice.deselectBlock,
		onUndo: handleUndo,
		onRedo: handleRedo,
		commands: blockCommands,
	});

	const { navigationPart, footerPart } = getPageParts(page, history.value);
	// The page's own menu bar and footer as blocks (not Home's), for their fields and the click on them in the page.
	const ownParts = [navigationPart, footerPart].filter((part) => !part.isFollowingHome).map((part) => part.block);

	const { focusRequest, handleBlockClick } = usePreviewClick({
		blocks,
		ownParts,
		selectedId: choice.selectedId,
		panel: choice.panel,
		onSelect: choice.selectBlock,
	});

	const isHome = page.row.path === '/';
	const selectedPartId = isPartId(choice.selectedId) ? choice.selectedId : undefined;
	const selectedPart = [navigationPart, footerPart].find((part) => part.block.id === selectedPartId);
	const previewDevice = isBelowDesktop ? 'screen' : device;
	// The block whose fields are open on a phone, shown alone above them while you type. Not the menu bar or the footer:
	// they are no block of their own. With only the page shown (the eye), it is the whole page.
	const blockPreview = isPhone && choice.isSheetOpen && choice.panel === 'block' && !isPageOnly ? selected : undefined;
	const changes = findLiveChanges(page, history.value);
	const hasChanges = autosave.openVersionId !== undefined && changes.length > 0;
	const liveSince = getLiveSince(page);
	const problems = findDraftProblems(page, history.value, ownParts);
	const hovered = [...blocks, navigationPart.block, footerPart.block].find((block) => block.id === hoveredId);
	// The chosen block or part, for its name on the mark in the page.
	const marked = selected ?? selectedPart?.block;
	const previewFrame = getPreviewFrame(history.value);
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
		choice.setSelectedId(version.blocks[0]?.id);
		notify({
			title: `De versie van ${formatDate(version.decidedAt, 'day')} is teruggezet.`,
			onUndo: () => history.change(() => before),
		});
	};

	// "Ga erheen" in "Nog niet klaar om te versturen": opens the block or the page that needs it.
	const handleGoTo = (problem: PageProblem) => {
		stepDialogs.closeSend();

		if (problem.blockId) {
			choice.handleChooseBlock(problem.blockId);

			return;
		}

		choice.openPanel('page');
	};

	return (
		<div
			className={classNames('page-editor', choice.isSheetOpen && 'is-sheet-open', isPageOnly && 'is-page-only', blockPreview && 'is-block-preview')}
			data-colorset="secondary"
		>
			{choice.isSheetOpen && (
				<div
					className="page-editor-backdrop"
					aria-hidden="true"
					onClick={choice.closeSheet}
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
				isSettingsOpen={choice.panel === 'page'}
				onSettings={canEdit ? choice.handleToggleSettings : undefined}
				isPageOnly={isPageOnly}
				onPageOnlyChange={setIsPageOnly}
				actions={buildEditorActions({
					isReview,
					isWebDeveloper,
					hasChanges,
					isDraftMine: autosave.isDraftMine,
					onSend: stepDialogs.openSend,
					onReturn: stepDialogs.openReturn,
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
							text={`${page.returnedByName} stuurde het terug: “${page.open.return_message}”`}
						/>
					)}
					{autosave.hasSaveFailed && <InlineError text="Je laatste wijziging is niet opgeslagen. Probeer het nog eens." />}
					<BlockList
						items={blocks}
						selectedId={choice.panel === 'block' ? choice.selectedId : undefined}
						hoveredId={hoveredId}
						canArrange={canEdit}
						navigation={navigationPart}
						footer={footerPart}
						onSelect={choice.handleChooseBlock}
						onHover={setHoveredId}
						onMove={blockCommands.move}
						getMenuItems={(index) => buildBlockMenuItems(blocks, index, blockCommands)}
						onMenu={contextMenu.open}
						onAdd={addBlock.openUnderChosen}
						onInsert={addBlock.open}
						onDropChange={setDrop}
					/>
					<PageEditorMoreRows
						items={buildMoreRows(liveSince, formatChangesLine(groupChanges(changes).length))}
						onOpen={choice.openPanel}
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
						selectedId={choice.panel === 'block' ? choice.selectedId : undefined}
						selectedLabel={marked ? getBlockDefinition(marked).label : undefined}
						hoveredId={hoveredId}
						hoveredLabel={hovered ? getBlockDefinition(hovered).label : undefined}
						dropIndex={drop?.gap}
						dropLabel={drop?.label}
						device={previewDevice}
						title={`Voorbeeld van ${settings.title}`}
						isInert={!isPageOnly}
						onBlockHover={setHoveredId}
						onBlockClick={blockPreview ? choice.closeSheet : handleBlockClick}
						onDeselect={blockPreview ? choice.closeSheet : choice.deselectBlock}
						onBlockMenu={canEdit ? contextMenu.openFor : undefined}
						onBlockMove={canEdit ? blockCommands.moveBefore : undefined}
						onKey={replayFrameKey}
					/>
				</Column>

				<Column
					span={EDITOR_COLUMNS.right}
					className="page-editor-right"
				>
					{choice.panel === 'page' && (
						<PageSettingsPanel
							settings={settings}
							canEdit={canEdit}
							takenPaths={page.takenPaths}
							navItems={buildNavItems(navigationPart.block)}
							liveSince={liveSince}
							onChange={changeSettings}
							onOpenVersions={() => choice.setPanel('versions')}
						/>
					)}
					{choice.panel === 'versions' && (
						<PageVersionList
							items={page.liveVersions}
							changes={changes}
							draftAuthor={hasChanges ? page.draftAuthorName : undefined}
							developerName={developerName}
							canEdit={canEdit}
							onRestore={handleRestore}
						/>
					)}
					{choice.panel === 'changes' && (
						<PageChangesPanel
							title={isReview ? `Wat ${page.senderName} veranderde` : 'Wijzigingen'}
							message={isReview ? page.open?.message ?? undefined : undefined}
							changes={changes}
							onGoTo={choice.selectBlock}
						/>
					)}
					{choice.panel === 'block' && selected && (
						<BlockFields
							key={selected.id}
							block={selected}
							canEdit={canEdit}
							menuItems={canEdit ? buildBlockMenuItems(blocks, choice.selectedIndex, blockCommands) : []}
							focusRequest={focusRequest}
							onChange={(props, fieldPath) => changeBlockProps(selected.id, props, fieldPath)}
						/>
					)}
					{choice.panel === 'block' && selectedPartId && selectedPart && (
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
					{choice.panel === 'block' && !selected && !selectedPart && (
						<EmptyState
							icon="layers"
							text={blocks.length > 0 ? 'Kies een blok in de lijst of op de pagina.' : 'Nog geen blokken. Voeg er een toe.'}
						/>
					)}
					<div className="page-editor-sheet-done">
						<Button
							value="Klaar"
							isWide
							onClick={choice.closeSheet}
						/>
					</div>
				</Column>
			</Columns>

			<AddBlockDialog
				open={addBlock.isOpen}
				placeLabel={addBlock.place.label}
				onAdd={addBlock.add}
				onClose={addBlock.close}
			/>

			{contextMenu.place && (
				<BlockContextMenu
					x={contextMenu.place.x}
					y={contextMenu.place.y}
					items={buildContextMenuItems(blocks, contextMenu.place.index, blockCommands, addBlock.open)}
					onClose={contextMenu.close}
				/>
			)}

			<SendPageDialog
				open={stepDialogs.isSendOpen}
				problems={problems}
				changes={changes}
				developerName={developerName}
				isPublish={isWebDeveloper}
				pageTitle={settings.title}
				pageAddress={`${getSiteHost()}${settings.path}`}
				message={stepDialogs.message}
				onMessageChange={stepDialogs.setMessage}
				onGoTo={handleGoTo}
				onSend={isWebDeveloper ? steps.publish : steps.send}
				onClose={stepDialogs.closeSend}
			/>

			<ReturnPageDialog
				open={stepDialogs.isReturnOpen}
				senderName={page.senderName}
				message={stepDialogs.message}
				onMessageChange={stepDialogs.setMessage}
				onClose={stepDialogs.closeReturn}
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
