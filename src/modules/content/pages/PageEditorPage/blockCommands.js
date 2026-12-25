// What: what the page editor does to its blocks. useAddBlock is "Blok toevoegen": where the new block goes, and adding
// it; useBlockContextMenu is where the menu of a right-click is open; buildBlockCommands duplicates, removes, moves and
// hides a block; buildBlockMenuItems and buildContextMenuItems are the ⋯ and right-click menus that offer them.
// Why: the list on the left, the page in the middle, the fields on the right and the keys all act on the blocks the same
// way, so each command is written once and every place calls it.
// Use: const blockCommands = buildBlockCommands({ blocks, changeBlocks, onChoose, onSelectedIdChange });
// blockCommands.duplicate(index); buildBlockMenuItems(blocks, index, blockCommands); addBlock.open(at, placeLabel).

import { useState } from 'react';

import { moveItem } from '@/hooks/useDragOrder';
import { notify } from '@/lib/notify';
import { BLOCKS, getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import { MAC_SHORTCUTS, OTHER_SHORTCUTS } from '@/modules/content/lib/previewMessages';

// "Blok toevoegen": whether its dialog is open, the place the new block goes, and adding it there as a block that starts
// as its editor file says.
export const useAddBlock = ({
	// The blocks of the draft, in their order.
	blocks,
	// The place of the chosen block among them, or -1 when no block is chosen.
	selectedIndex,
	// Changes the blocks of the draft, as one step for "Ongedaan maken".
	changeBlocks,
	// Chooses the new block and opens its fields, on a phone in the sheet over the list.
	onChoose,
}) => {
	const [isOpen, setIsOpen] = useState(false);
	// Where "Blok toevoegen" puts the new block: its place among the blocks, and the words for the dialog ("onder Vragen").
	const [place, setPlace] = useState({ at: 0 });
	const selected = blocks[selectedIndex];

	// Opens "Blok toevoegen" for a place in the list, with the words for the dialog ("onder Vragen").
	const open = (at, placeLabel) => {
		setPlace({
			at,
			label: placeLabel,
		});
		setIsOpen(true);
	};

	// "Blok toevoegen" under the list: the new block goes under the chosen one, or at the end when none is chosen.
	const openUnderChosen = () => {
		const under = selected ?? blocks.at(-1);

		const at = selected ? selectedIndex + 1 : blocks.length;
		const placeLabel = under ? `onder ${getBlockDefinition(under).label}` : undefined;

		open(at, placeLabel);
	};

	const add = (blockName) => {
		const added = {
			id: crypto.randomUUID(),
			block: blockName,
			props: structuredClone(BLOCKS[blockName]?.startProps ?? {}),
		};

		changeBlocks((current) => current.toSpliced(Math.min(place.at, current.length), 0, added));
		onChoose(added.id);
	};

	return {
		isOpen,
		place,
		open,
		openUnderChosen,
		close: () => setIsOpen(false),
		add,
	};
};

// Where the menu of a right-click on a block is open, if it is. A right-click on a block, in the list or in the page,
// makes it the chosen block, so it is clear what the menu acts on, and opens the menu at the pointer.
export const useBlockContextMenu = ({
	// The blocks of the draft, in their order.
	blocks,
	// Chooses a block and opens its fields where they are, as a right-click does.
	onSelect,
}) => {
	// Where the menu of a right-click opens: the block's place and the point in the window.
	const [place, setPlace] = useState();

	const open = (index, x, y) => {
		const block = blocks[index];

		if (!block) {
			return;
		}

		onSelect(block.id);
		setPlace({
			index,
			x,
			y,
		});
	};

	return {
		place,
		open,
		openFor: (blockId, x, y) => open(blocks.findIndex((block) => block.id === blockId), x, y),
		close: () => setPlace(undefined),
	};
};

// Duplicates, removes, moves and hides a block of the draft, each as one step for "Ongedaan maken". It reads the blocks
// as they are in this render, so it is built again on every render. Each command takes the block's place among the
// blocks.
export const buildBlockCommands = ({
	// The blocks of the draft, in their order.
	blocks,
	changeBlocks,
	// Chooses the copy of a block and opens its fields, on a phone in the sheet over the list.
	onChoose,
	// Sets the chosen block and nothing else, after a block is removed or put back.
	onSelectedIdChange,
}) => {
	const duplicate = (index) => {
		const original = blocks[index];

		if (!original) {
			return;
		}

		const copy = {
			...structuredClone(original),
			id: crypto.randomUUID(),
		};

		changeBlocks((current) => current.toSpliced(index + 1, 0, copy));
		onChoose(copy.id);
	};

	// Removing asks nothing first: the toast's "Ongedaan maken" puts the block back in its place.
	const remove = (index) => {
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

	const move = (from, to) => {
		changeBlocks((current) => moveItem(current, from, to));
	};

	const moveBefore = (blockId, beforeId) => {
		const from = blocks.findIndex((block) => block.id === blockId);
		const before = beforeId ? blocks.findIndex((block) => block.id === beforeId) : blocks.length;
		// Taking the block out first shifts every place below it up by one.
		const to = before > from ? before - 1 : before;

		if (from >= 0 && before >= 0 && to !== from) {
			move(from, to);
		}
	};

	const toggleHidden = (index) => {
		changeBlocks((current) => current.map((block, place) => (place === index
			? {
				...block,
				hidden: !block.hidden,
			}
			: block)));
	};

	return {
		duplicate,
		remove,
		move,
		moveBefore,
		toggleHidden,
	};
};

// The ⋯ menu of a block, in the list and above its fields, with the keys that do the same for the chosen block.
// commands.moveBefore: Moves a block dragged in the page above another one (beforeId), or below the last.
export const buildBlockMenuItems = (blocks, index, commands) => {
	const block = blocks[index];
	const shortcuts = /Mac|iPhone|iPad/.test(navigator.userAgent) ? MAC_SHORTCUTS : OTHER_SHORTCUTS;

	return [
		{
			label: 'Dupliceren',
			icon: 'copy',
			shortcut: shortcuts.duplicate,
			onClick: () => commands.duplicate(index),
		},
		{
			label: 'Omhoog',
			icon: 'arrow-up',
			shortcut: shortcuts.up,
			disabled: index === 0,
			onClick: () => commands.move(index, index - 1),
		},
		{
			label: 'Omlaag',
			icon: 'arrow-down',
			shortcut: shortcuts.down,
			disabled: index === blocks.length - 1,
			onClick: () => commands.move(index, index + 1),
		},
		{
			label: block?.hidden ? 'Weer tonen' : 'Verbergen',
			icon: block?.hidden ? 'eye' : 'eye-off',
			onClick: () => commands.toggleHidden(index),
		},
		{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			shortcut: shortcuts.remove,
			onClick: () => commands.remove(index),
		},
	];
};

// The menu of a right-click on a block: adding a block above or under it (onAdd opens "Blok toevoegen" there), then the
// same as its ⋯ menu.
export const buildContextMenuItems = (blocks, index, commands, onAdd) => {
	const block = blocks[index];
	const label = block ? getBlockDefinition(block).label : '';

	return [
		{
			label: 'Blok toevoegen erboven',
			icon: 'plus',
			onClick: () => onAdd(index, `boven ${label}`),
		},
		{
			label: 'Blok toevoegen eronder',
			icon: 'plus',
			onClick: () => onAdd(index + 1, `onder ${label}`),
		},
		...buildBlockMenuItems(blocks, index, commands),
	];
};
