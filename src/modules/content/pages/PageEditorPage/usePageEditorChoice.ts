// What is chosen in the editor (a block, the menu bar or the footer), which panel the right side shows, and whether the
// sheet over the list is open on a phone, with the ways to change them.

import { useState } from 'react';

import type { PageBlock, PageContent } from '@/modules/content/lib/pageVersion';
import { isPartId } from '@/modules/content/lib/pageVersion';

// The panel on the right: the fields of the chosen block, the page itself (the gear), its versions, or what the open
// version changes.
export type PageEditorPanelKey = 'block' | 'page' | 'versions' | 'changes';

type PageEditorChoiceOptions = {
	// The blocks of the draft, in their order; the first is chosen when the editor opens.
	blocks: PageBlock[];
	// The panel the right side opens on.
	startPanel: PageEditorPanelKey;
	// Whether the page can be changed (edit access to "Inhoud"): letting go of a block then shows the page's settings.
	canEdit: boolean;
};

export const usePageEditorChoice = ({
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
