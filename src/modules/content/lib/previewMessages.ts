// What: the messages between the page editor in the dashboard and the preview of the site in its frame, the keys of the
// editor that the preview passes on with the words the block's menus show for them, and the way the preview sends a
// message.
// Why: the editor's SitePreview and the preview read and write the same messages and keys, so they are written once
// here; the preview's own hooks send them too. The menus' words stand beside the keys, so a key and the word that names
// it change together.
// Use: tellEditor({ kind: 'dac-preview-ready' }); (event: MessageEvent<EditorMessage>) => …

import type { FramePage } from '@/modules/content/data/pageFrame';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

// What a key does in the editor.
export type EditorCommand = 'deselect' | 'redo' | 'undo' | 'duplicate' | 'remove' | 'up' | 'down';

// Every key the editor acts on, written the way useHotkey writes a key press, with what it does. The menus show the
// block's commands as ⌘/Ctrl+D "Dupliceren", Delete or Backspace "Verwijderen" and ⌥/Alt+↑ and ↓ "Omhoog" and
// "Omlaag"; ⌘ or Ctrl with Delete or Backspace removes a block too, as it removes a file in a Mac's Finder. Escape lets
// go of the chosen block, ⌘Z and ⇧⌘Z (or Ctrl+Y) undo and redo. The preview passes on exactly these keys.
export const EDITOR_KEYS: Record<string, EditorCommand> = {
	'escape': 'deselect',
	'mod+y': 'redo',
	'mod+shift+z': 'redo',
	'mod+z': 'undo',
	'mod+d': 'duplicate',
	'delete': 'remove',
	'backspace': 'remove',
	'mod+delete': 'remove',
	'mod+backspace': 'remove',
	'alt+arrowup': 'up',
	'alt+arrowdown': 'down',
};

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

// What was clicked inside a block of the frame: the words of the element, or the address of the photo.
export type ClickedContent = {
	text?: string;
	src?: string;
};

// A key pressed while the frame had the focus: the key's name ("d", "ArrowUp"), and whether ⌘ or Ctrl, ⌥ or Alt and
// Shift were held.
export type PressedKey = {
	key: string;
	isMod: boolean;
	isAlt: boolean;
	isShift: boolean;
};

// The marks of the editor on the page: the chosen block and the block under the pointer, each with its name; the gap a
// dragged block would land in (0 above the first block) with the dragged block's name; how far the frame is shrunk in
// the editor, so the marks keep their size on the screen; whether the frame is in the editor, where nothing of the site
// may respond (isInert); whether blocks can be chosen in it (then it passes on what happens to them); whether it may
// open the editor's menu on a right-click (only with edit access); and whether blocks can be dragged to another place
// in it (canMove).
export type EditorMarks = {
	selectedId?: string;
	selectedLabel?: string;
	hoveredId?: string;
	hoveredLabel?: string;
	dropIndex?: number;
	dropLabel?: string;
	zoom?: number;
	isInert?: boolean;
	isEditing?: boolean;
	hasMenu?: boolean;
	canMove?: boolean;
};

// What the editor in the dashboard sends while someone edits: the blocks as they are now, what the page holds for its
// frame (none for one block on its own), its marks, and the block to scroll to: to the top of the frame when another
// was chosen ('start'), into view when the chosen one moved ('nearest').
export type EditorMessage = {
	kind: 'dac-preview';
	blocks: PageBlock[];
	frame?: FramePage;
	marks: EditorMarks;
	scrollTo?: string;
	scrollBlock?: ScrollLogicalPosition;
};

// What the frame tells the editor around it: it is ready for the blocks; the pointer went over a block (or off all of
// them); the pointer was pressed somewhere in the frame; a block was clicked, with the words or the photo that was
// clicked in it; the page was clicked beside the blocks; a block was right-clicked, at a point in the frame; a block was
// dragged and let go above another one (or below the last); or one of the editor's keys was pressed while the frame had
// the focus.
export type FrameMessage =
	| { kind: 'dac-preview-ready' }
	| { kind: 'dac-preview-hover'; blockId?: string }
	| { kind: 'dac-preview-press' }
	| { kind: 'dac-preview-select'; blockId: string; text?: string; src?: string }
	| { kind: 'dac-preview-deselect' }
	| { kind: 'dac-preview-menu'; blockId: string; x: number; y: number }
	| { kind: 'dac-preview-move'; blockId: string; beforeId?: string }
	| ({ kind: 'dac-preview-key' } & PressedKey);

// Tells the editor around the frame what happened. postMessage with this site as the target, so no other site that
// might hold the frame can read it.
export const tellEditor = (message: FrameMessage) => {
	window.parent.postMessage(message, window.location.origin);
};
