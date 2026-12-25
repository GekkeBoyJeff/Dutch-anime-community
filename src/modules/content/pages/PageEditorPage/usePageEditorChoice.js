// What is chosen in the editor (a block, the menu bar or the footer), which panel the right side shows, whether the
// sheet over the list is open on a phone, and the field a click in the page in the middle asks the right side to bring
// into view, with the ways to change them.

import { useState } from 'react';

import { isPartId } from '@/modules/content/lib/pageVersion';

import { findClickedField } from './findClickedField';

export const usePageEditorChoice = ({
	// The blocks of the draft, in their order; the first is chosen when the editor opens.
	blocks,
	// The page's own menu bar and footer as blocks (not Home's), whose fields a click in the page can ask for too.
	ownParts,
	// The panel the right side opens on: the fields of the chosen block ('block'), the page itself, the gear ('page'),
	// its versions ('versions'), or what the open version changes ('changes').
	startPanel,
	// Whether the page can be changed (edit access to "Inhoud"): letting go of a block then shows the page's settings.
	canEdit,
}) => {
	const [selectedId, setSelectedId] = useState(blocks[0]?.id);
	const [panel, setPanel] = useState(startPanel);
	// On a phone the fields of a block open in a sheet over the list.
	const [isSheetOpen, setIsSheetOpen] = useState(false);
	// The field the fields on the right bring into view and focus, after a click on its text or photo in the page.
	const [focusRequest, setFocusRequest] = useState();
	const selectedIndex = blocks.findIndex((block) => block.id === selectedId);
	const selected = blocks[selectedIndex];

	// Shows the fields of a block.
	const selectBlock = (id) => {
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
	const handleChooseBlock = (id) => {
		selectBlock(id);
		setIsSheetOpen(true);
	};

	// Undo and redo. When the chosen block is not there afterwards (a copy taken back), the block above its place is
	// chosen instead, so there is always something to go on with.
	const keepChoiceIn = (result) => {
		if (!result || selectedId === undefined || isPartId(selectedId) || result.blocks.some((block) => block.id === selectedId)) {
			return;
		}

		setSelectedId(result.blocks[Math.max(selectedIndex - 1, 0)]?.id);
	};

	// Opens a panel of the page itself ("Pagina", "Versies", "Wijzigingen"), on a phone in the sheet over the list.
	const openPanel = (opened) => {
		setPanel(opened);
		setIsSheetOpen(true);
	};

	// The settings button in the bar opens the page's own panel, and closes it again to the chosen block.
	const handleToggleSettings = () => setPanel(panel === 'page' ? 'block' : 'page');

	// A click on a block in the page chooses it; a click on a text or a photo of the chosen block brings its field into
	// view on the right and focuses it. Words that are in no field (they come from somewhere else) do nothing.
	const handleBlockClick = (blockId, clicked) => {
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
		focusRequest,
		handleBlockClick,
	};
};
