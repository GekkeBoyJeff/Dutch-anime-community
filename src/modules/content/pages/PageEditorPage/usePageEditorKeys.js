// What: the page editor's keys (EDITOR_KEYS in previewMessages.js): Escape lets go of the chosen block, ⌘Z and ⇧⌘Z (or
// Ctrl+Y) undo and redo, and ⌘/Ctrl+D, Delete and ⌥/Alt+↑ and ↓ duplicate, remove and move the chosen block.
// Why: the keys work the same whether the focus is in the editor or in the page in the middle: the frame passes its
// keys on, and the replayFrameKey this hook gives presses them again on this window.
// Use: const replayFrameKey = usePageEditorKeys({ isOverlayOpen, hasChoice, canEdit, selectedIndex, blockCount, onDeselect,
// onUndo, onRedo, commands }); pass replayFrameKey to SitePreview's onKey.

import { formatShortcut, useHotkey } from '@/hooks/useHotkey';
import { EDITOR_KEYS } from '@/modules/content/lib/previewMessages';

// Runs a command on the chosen block, at its place among the blocks. Returns whether it did something: the first block
// does not move up, nor the last one down.
const runBlockCommand = (command, {
	// The place of the chosen block among the blocks, or -1 when no block is chosen.
	selectedIndex,
	// How many blocks the page has, so the last one does not move down.
	blockCount,
	// What ⌘/Ctrl+D (duplicate), Delete or Backspace (remove) and ⌥/Alt+↑ or ↓ (move) do to the chosen block.
	commands,
}) => {
	if (command === 'duplicate') {
		commands.duplicate(selectedIndex);

		return true;
	}

	if (command === 'remove') {
		commands.remove(selectedIndex);

		return true;
	}

	if (command === 'up' && selectedIndex > 0) {
		commands.move(selectedIndex, selectedIndex - 1);

		return true;
	}

	if (command === 'down' && selectedIndex < blockCount - 1) {
		commands.move(selectedIndex, selectedIndex + 1);

		return true;
	}

	return false;
};

// Runs the command of a key. Returns whether the key did something, so the browser leaves out its own meaning of it
// (⌘D makes a bookmark).
// options.isOverlayOpen: Whether a dialog or a menu at the pointer is open: then the keys leave the blocks alone.
// options.hasChoice: Whether a block, the menu bar or the footer is chosen, which Escape lets go of.
// options.canEdit: Whether the page can be changed (edit access to "Inhoud").
// options.onDeselect: Called by Escape.
// options.onUndo: Called by ⌘Z.
// options.onRedo: Called by ⇧⌘Z or Ctrl+Y.
const runKeyCommand = (command, options) => {
	if (options.isOverlayOpen || !command) {
		return false;
	}

	if (command === 'deselect') {
		if (!options.hasChoice) {
			return false;
		}

		options.onDeselect();

		return true;
	}

	if (!options.canEdit) {
		return false;
	}

	if (command === 'redo') {
		options.onRedo();

		return true;
	}

	if (command === 'undo') {
		options.onUndo();

		return true;
	}

	if (options.selectedIndex < 0) {
		return false;
	}

	return runBlockCommand(command, options);
};

// Whether a key pressed in the editor is the editor's: not in a field (there Backspace takes a letter away and ⌘Z takes
// back typing), not in a dialog or a menu, which have keys of their own, and not one that something else already
// handled (Escape that stops a drag).
const isKeyForEditor = (event) => {
	const target = event.target instanceof Element ? event.target : null;
	const isInField = Boolean(target?.matches('input, textarea, select, [contenteditable="true"]'));
	const isInPopup = Boolean(target?.closest('[role="dialog"], [role="menu"]'));

	return !event.defaultPrevented && !isInField && !isInPopup;
};

// The editor's keys, the same whether the focus is in the editor or in the page in the middle: the frame passes its
// keys on, and the replayFrameKey it gives presses them again on this window.
export const usePageEditorKeys = (options) => {
	// The keys while the focus is in the editor. False leaves the key to the browser.
	useHotkey(Object.keys(EDITOR_KEYS), (event) => {
		if (!isKeyForEditor(event)) {
			return false;
		}

		return runKeyCommand(EDITOR_KEYS[formatShortcut(event)], options);
	});

	// A key pressed while the frame had the focus is pressed again on this window, so the shortcuts above handle it as if
	// it was pressed here. Its target is the window, so it never counts as a key in a field.
	const replayFrameKey = (pressed) => {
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
