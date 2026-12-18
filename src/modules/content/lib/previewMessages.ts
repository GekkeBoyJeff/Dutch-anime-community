// What: the messages between the page editor in the dashboard and the preview of the site in its frame, and the way the
// preview sends one.
// Why: the editor's SitePreview and the preview read and write the same messages, so they are typed once here; the
// preview's own hooks send them too.
// Use: tellEditor({ kind: 'dac-preview-ready' }); (event: MessageEvent<EditorMessage>) => …

import type { PressedKey } from '@/modules/content/components/SitePreview/SitePreview';
import type { FramePage } from '@/modules/content/data/pageFrame';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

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
