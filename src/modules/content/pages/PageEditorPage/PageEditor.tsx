import { useState } from 'react';

import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { classNames } from '@/lib/classNames';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { buildPagePreviewUrl } from '@/lib/urls/buildContentUrls';
import Button from '@/materials/basics/Button/Button';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import AddBlockDialog from '@/modules/content/components/AddBlockDialog/AddBlockDialog';
import BlockContextMenu from '@/modules/content/components/BlockContextMenu/BlockContextMenu';
import BlockFields from '@/modules/content/components/BlockFields/BlockFields';
import type { BlockDrop, BlockListPart } from '@/modules/content/components/BlockList/BlockList';
import BlockList from '@/modules/content/components/BlockList/BlockList';
import PageEditorBar from '@/modules/content/components/PageEditorBar/PageEditorBar';
import PageSettingsPanel from '@/modules/content/components/PageSettingsPanel/PageSettingsPanel';
import PageVersionList from '@/modules/content/components/PageVersionList/PageVersionList';
import type { LivePageVersion } from '@/modules/content/components/PageVersionList/PageVersionList';
import SendPageDialog from '@/modules/content/components/SendPageDialog/SendPageDialog';
import SitePreview from '@/modules/content/components/SitePreview/SitePreview';
import type { PreviewDevice } from '@/modules/content/components/SitePreview/SitePreview';
import type { FramePage } from '@/modules/content/data/pageFrame';
import type { LoadedPage } from '@/modules/content/data/sitePages';
import { getOpenedDraft, getPageSettings, usePageDraftAutosave, usePageSteps } from '@/modules/content/data/sitePages';
import { buildBlockCommands, buildBlockMenuItems, buildContextMenuItems, useAddBlock, useBlockContextMenu } from '@/modules/content/hooks/blockCommands';
import { usePageDraft } from '@/modules/content/hooks/usePageDraft';
import { usePageEditorChoice } from '@/modules/content/hooks/usePageEditorChoice';
import { usePageEditorKeys } from '@/modules/content/hooks/usePageEditorKeys';
import { usePageStepDialogs } from '@/modules/content/hooks/usePageStepDialogs';
import { usePreviewClick } from '@/modules/content/hooks/usePreviewClick';
import { getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import { buildEditorActions } from '@/modules/content/lib/buildEditorActions';
import { getEditorStatus, isWaitingForViewer } from '@/modules/content/lib/getEditorStatus';
import { findVersionChanges, groupChanges } from '@/modules/content/lib/pageChanges';
import type { PageChange } from '@/modules/content/lib/pageChanges';
import { findDeadSiteLinks, findLinkToMovedPage, findProblems } from '@/modules/content/lib/pageProblems';
import type { PageProblem } from '@/modules/content/lib/pageProblems';
import type { PageBlock, PageContent } from '@/modules/content/lib/pageVersion';
import { getBlocksWithOwnParts, isPartId, toPartBlock } from '@/modules/content/lib/pageVersion';

import PageChangesPanel from './PageChangesPanel';
import PageEditorMoreRows, { buildMoreRows } from './PageEditorMoreRows';
import PagePartPanel from './PagePartPanel';
import ReturnPageDialog from './ReturnPageDialog';

// The widths of the editor's three columns: the blocks, the page, the fields. The editor has them while the page loads
// too, so nothing jumps when it arrives.
export const EDITOR_COLUMNS: Record<'left' | 'middle' | 'right', ResponsiveSpan> = {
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

/**
 * The editors drag, add, hide and remove blocks on the left; the middle shows the page on a computer, a tablet or a
 * phone; the right holds the fields of the chosen block, the page itself or its versions. On a phone the blocks are a
 * list and the fields open in a sheet. Every change is saved as a draft (`page_versions`) while the page on the site
 * stays as it was; the editors send it for approval and can keep editing while it waits. The web developer opens it in
 * the same editor, reads what changed under "Wijzigingen", can still change it, and approves it or sends it back with a
 * word. The editor starts from the page as it loaded, and starts over from it after every step; in between, what the
 * member types is the draft with its undo history. PageEditor ties together the draft, what is chosen, the blocks'
 * commands, the steps and the keys, each a hook of its own.
 */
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
	} = usePageDraft(getOpenedDraft(page));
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
						items={buildMoreRows(liveSince, formatChangesLine(groupChanges(changes).length), isBelowDesktop)}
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

export default PageEditor;
