// What: the page editor's keys: Escape lets go of the chosen block, ⌘Z and ⇧⌘Z (or Ctrl+Y) undo and redo, and ⌘/Ctrl+D,
// Delete and ⌥/Alt+↑ and ↓ duplicate, remove and move the chosen block; and the words the block's menus show for them.
// Why: the keys work the same whether the focus is in the editor or in the page in the middle: the frame passes its
// keys on, and the replayFrameKey this hook gives presses them again on this window. The menus' words stand beside the
// keys, so a key and the word that names it change together.
// Use: const replayFrameKey = usePageEditorKeys({ isOverlayOpen, hasChoice, canEdit, selectedIndex, blockCount, onDeselect,
// onUndo, onRedo, commands }); pass replayFrameKey to SitePreview's onKey.

import type { BlockCommands } from '@/hooks/content/blockCommands';
import { useHotkey } from '@/hooks/useHotkey';
import type { PressedKey } from '@/materials/dashboard/content/SitePreview/SitePreview';

// The keys of a block's actions as its menus show them: with symbols on a Mac, in words on other computers.
export const MAC_SHORTCUTS = {
	duplicate: '⌘D',
	up: '⌥↑',
	down: '⌥↓',
	remove: '⌫',
};
export const OTHER_SHORTCUTS = {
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
	// What ⌘/Ctrl+D (duplicate), Delete or Backspace (remove) and ⌥/Alt+↑ or ↓ (move) do to the chosen block.
	commands: BlockCommands;
};

// Runs a command on the chosen block, at its place among the blocks. Returns whether it did something: the first block
// does not move up, nor the last one down.
const runBlockCommand = (command: EditorCommand, {
	selectedIndex,
	blockCount,
	commands,
}: PageEditorKeysOptions): boolean => {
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
const runKeyCommand = (pressed: PressedKey, options: PageEditorKeysOptions): boolean => {
	const command = findKeyCommand(pressed);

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
const isKeyForEditor = (event: KeyboardEvent): boolean => {
	const target = event.target instanceof Element ? event.target : null;
	const isInField = Boolean(target?.matches('input, textarea, select, [contenteditable="true"]'));
	const isInPopup = Boolean(target?.closest('[role="dialog"], [role="menu"]'));

	return !event.defaultPrevented && !isInField && !isInPopup;
};

// The editor's keys, the same whether the focus is in the editor or in the page in the middle: the frame passes its
// keys on, and the replayFrameKey it gives presses them again on this window.
export const usePageEditorKeys = (options: PageEditorKeysOptions) => {
	// The keys while the focus is in the editor. False leaves the key to the browser.
	useHotkey(EDITOR_SHORTCUTS, (event) => {
		if (!isKeyForEditor(event)) {
			return false;
		}

		return runKeyCommand({
			key: event.key,
			isMod: event.metaKey || event.ctrlKey,
			isAlt: event.altKey,
			isShift: event.shiftKey,
		}, options);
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
