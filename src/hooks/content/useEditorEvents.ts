// What: what happens to the events of the site in the page editor's preview. While the frame is inert, nothing of the
// site responds, and when blocks can be chosen the frame passes on what happens to them: the pointer over a block, a
// press, a click, a right-click (only when the editor has a menu for it) and the editor's keys. Otherwise the site
// responds, but never leaves its page.
// Why: in the editor a click on the preview chooses a block; it must never follow a link, send a form or open a menu of
// the site.
// Use: useEditorEvents(marks);

import { useEffect } from 'react';

import { isAfterDrag } from '@/hooks/content/useBlockDrag';
import { tellEditor, type EditorMarks } from '@/lib/content/previewMessages';

// The events the site in the frame never hears while it is in the editor: presses, clicks and touches; the pointer
// moving over things (a menu that opens on hover, the member card that turns along); keys; a form being sent or a field
// changed; dragging; and the focus. Scrolling is not among them.
const STOPPED_EVENTS = [
	'click',
	'dblclick',
	'auxclick',
	'contextmenu',
	'pointerdown',
	'pointerup',
	'pointermove',
	'pointerover',
	'pointerout',
	'pointerenter',
	'pointerleave',
	'mousedown',
	'mouseup',
	'mousemove',
	'mouseover',
	'mouseout',
	'mouseenter',
	'mouseleave',
	'touchstart',
	'touchmove',
	'touchend',
	'keydown',
	'keyup',
	'keypress',
	'submit',
	'input',
	'change',
	'dragstart',
	'focusin',
];

// Of those, the ones whose own action the browser leaves out as well: a click follows a link, sends a form, ticks a box
// or opens a details; Enter sends a form; a photo can be dragged out.
const CANCELLED_EVENTS = ['click', 'dblclick', 'auxclick', 'submit', 'dragstart'];

// The events by which the site in the frame would leave its page: a link followed (the middle button opens it in a new
// tab) and a form sent.
const LEAVING_EVENTS = ['click', 'auxclick', 'submit'];

// The block an event happened in: the section of <main> it is in, by the id the marks put on each section.
const findBlockId = (target: EventTarget | null): string | undefined => {
	if (!(target instanceof Element)) {
		return undefined;
	}

	return target.closest('[data-editor-block]')?.getAttribute('data-editor-block') ?? undefined;
};

// Whether a key is one the editor acts on: ⌘/Ctrl+D, Z and Y, ⌥/Alt with an arrow up or down, Delete, Backspace and
// Escape. Pressed in the frame, these go to the editor instead of the browser (⌘D would make a bookmark).
const isEditorKey = (event: KeyboardEvent): boolean => {
	const key = event.key.toLowerCase();

	if (event.metaKey || event.ctrlKey) {
		return ['d', 'z', 'y'].includes(key);
	}

	if (event.altKey) {
		return key === 'arrowup' || key === 'arrowdown';
	}

	return ['delete', 'backspace', 'escape'].includes(key);
};

// Keeps the site in the frame from doing anything, so nothing in the editor's preview is clicked by mistake. The event
// is stopped at the window, before the page hears it (React and the site's own listeners sit further down); the
// browser's own action is left out where it has one; and the focus is taken away again, so the keyboard cannot reach a
// link or a button either.
const stopSiteEvent = (event: Event) => {
	event.stopPropagation();

	if (CANCELLED_EVENTS.includes(event.type)) {
		event.preventDefault();
	}

	if (event.type === 'focusin' && event.target instanceof HTMLElement) {
		event.target.blur();
	}
};

// Keeps the frame on its page while the site responds: a click on a link leaves out the browser's action, so the link
// goes nowhere (Next's Link checks for that too) while a menu still hears the click; a form is stopped before the page
// hears it, because its own handler would send it.
const keepOnPage = (event: Event) => {
	if (event.type === 'submit') {
		event.stopPropagation();
		event.preventDefault();

		return;
	}

	if (event.target instanceof Element && event.target.closest('a[href]')) {
		event.preventDefault();
	}
};

// A click while editing: the editor hears which block was clicked, with the words or the photo that was clicked in it,
// or that the click was beside the blocks, which lets go of the chosen one.
const passOnClick = (event: MouseEvent) => {
	const target = event.target instanceof Element ? event.target : null;
	const blockId = findBlockId(target);

	if (!target || isAfterDrag()) {
		return;
	}

	if (!blockId) {
		tellEditor({ kind: 'dac-preview-deselect' });

		return;
	}

	// The words of what was clicked, unless that is the whole block (a click beside the text).
	const isText = target instanceof HTMLElement && !target.hasAttribute('data-editor-block');

	tellEditor({
		kind: 'dac-preview-select',
		blockId,
		text: isText ? target.innerText : undefined,
		src: target.closest('img')?.currentSrc,
	});
};

// A right-click on a block opens the editor's menu there instead of the browser's.
const passOnRightClick = (event: MouseEvent) => {
	const blockId = findBlockId(event.target);

	if (!blockId) {
		return;
	}

	event.preventDefault();
	tellEditor({
		kind: 'dac-preview-menu',
		blockId,
		x: event.clientX,
		y: event.clientY,
	});
};

// One of the editor's keys goes to the editor. No field of the page can have the focus here, so every key is the
// editor's.
const passOnKey = (event: KeyboardEvent) => {
	if (!isEditorKey(event)) {
		return;
	}

	event.preventDefault();
	tellEditor({
		kind: 'dac-preview-key',
		key: event.key,
		isMod: event.metaKey || event.ctrlKey,
		isAlt: event.altKey,
		isShift: event.shiftKey,
	});
};

// Every listener sits on the window in the capture phase, so it runs before the event reaches the page; stopping it
// there does not keep the other listeners on the window from running.
export const useEditorEvents = (marks: EditorMarks) => {
	const isInert = marks.isInert === true;
	const isEditing = marks.isEditing === true;
	const hasMenu = marks.hasMenu === true;

	useEffect(() => {
		if (!isInert) {
			for (const type of LEAVING_EVENTS) {
				window.addEventListener(type, keepOnPage, true);
			}

			return () => {
				for (const type of LEAVING_EVENTS) {
					window.removeEventListener(type, keepOnPage, true);
				}
			};
		}

		// The block under the pointer, so the editor hears only when it changes.
		let hoveredId: string | undefined;

		const handlePointerOver = (event: PointerEvent) => {
			const blockId = findBlockId(event.target);

			if (blockId !== hoveredId) {
				hoveredId = blockId;
				tellEditor({
					kind: 'dac-preview-hover',
					blockId,
				});
			}
		};

		// Without a next element the pointer left the frame altogether.
		const handlePointerOut = (event: PointerEvent) => {
			if (event.relatedTarget === null && hoveredId !== undefined) {
				hoveredId = undefined;
				tellEditor({ kind: 'dac-preview-hover' });
			}
		};

		// A press here never reaches the editor's own page, where an open menu waits for a press outside it to close.
		const handlePointerDown = () => tellEditor({ kind: 'dac-preview-press' });

		for (const type of STOPPED_EVENTS) {
			window.addEventListener(type, stopSiteEvent, true);
		}

		if (isEditing) {
			window.addEventListener('pointerover', handlePointerOver, true);
			window.addEventListener('pointerout', handlePointerOut, true);
			window.addEventListener('pointerdown', handlePointerDown, true);
			window.addEventListener('click', passOnClick, true);
			window.addEventListener('keydown', passOnKey, true);
		}

		if (isEditing && hasMenu) {
			window.addEventListener('contextmenu', passOnRightClick, true);
		}

		return () => {
			for (const type of STOPPED_EVENTS) {
				window.removeEventListener(type, stopSiteEvent, true);
			}

			window.removeEventListener('pointerover', handlePointerOver, true);
			window.removeEventListener('pointerout', handlePointerOut, true);
			window.removeEventListener('pointerdown', handlePointerDown, true);
			window.removeEventListener('click', passOnClick, true);
			window.removeEventListener('keydown', passOnKey, true);
			window.removeEventListener('contextmenu', passOnRightClick, true);
		};
	}, [isInert, isEditing, hasMenu]);
};
