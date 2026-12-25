// What: puts the page editor's marks on the preview's page: on <html> whether the frame is inert, shows one block on
// its own or lets blocks be dragged, and how far the editor shrinks it; on each section of <main>, and on the menu bar
// and the footer, the id of its block, the chosen block and the block under the pointer with their names, and where a
// dragged block would land. It scrolls to the block the editor asked for once that block is marked.
// Why: a wrapper around a block would break the page's styles, which apply to the sections directly in <main>, so the
// marks go on the sections themselves as data attributes (Preview.scss draws them), and a click or the pointer can be
// traced back to its block.
// Use: usePreviewMarks({ marks, blocks, visibleBlocks, drag, isBlockOnly, canMove, scrollRequest });

import { useEffect, useRef } from 'react';

import type { FrameDrag } from '@/modules/content/hooks/usePreviewDrag';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import type { EditorMarks } from '@/modules/content/lib/previewMessages';

// The block the editor asked to scroll to, and how.
export type ScrollRequest = {
	blockId: string;
	block: ScrollLogicalPosition;
};

type PreviewMarksOptions = {
	marks: EditorMarks;
	// Every block of the page in its order, to count where a block dragged in the editor's list lands.
	blocks: PageBlock[];
	// The blocks that are on the page, each one section of <main>, in this order.
	visibleBlocks: PageBlock[];
	// A block being dragged in the page, if one is.
	drag: FrameDrag | undefined;
	// One block on its own ("Blok toevoegen"), without the menu bar and the footer.
	isBlockOnly: boolean;
	canMove: boolean;
	// The block the editor asked to scroll to with its last message, and how; each message brings a new one.
	scrollRequest: ScrollRequest | undefined;
};

// The menu bar and the footer around the blocks, by the id the editor knows them by and where they are in the frame.
const FRAME_PARTS = [
	{
		id: 'navigation',
		selector: '.site-frame > .navigation',
	},
	{
		id: 'footer',
		selector: '.site-frame-scroll > .footer',
	},
];

// The data attributes of the marks, taken off every section before the new marks go on.
const MARK_ATTRIBUTES = ['data-editor-block', 'data-editor-label', 'data-editor-hidden', 'data-editor-hover', 'data-editor-drop', 'data-editor-drop-label', 'data-editor-moving'];

// Marks where a dragged block lands: a line above the section at the gap, or below the last one, with "Vragen komt
// hier". The page does not scroll to it: in the list the rows themselves show the place, and in the page the pointer is
// at the line.
const markDrop = (sections: Element[], gap: number, label?: string) => {
	const isAbove = gap < sections.length;
	const target = isAbove ? sections[gap] : sections.at(-1);

	if (!target) {
		return;
	}

	target.setAttribute('data-editor-drop', isAbove ? 'above' : 'below');

	if (label) {
		target.setAttribute('data-editor-drop-label', `${label} komt hier`);
	}
};

// The marks are set again after every render: the sections are the page's own elements, which React may have drawn
// anew.
export const usePreviewMarks = ({
	marks,
	blocks,
	visibleBlocks,
	drag,
	isBlockOnly,
	canMove,
	scrollRequest,
}: PreviewMarksOptions) => {
	// The request last scrolled to, so it is followed once; before the first, the page jumps (the frame just opened),
	// after that it glides to the chosen block.
	const scrolledRequest = useRef<ScrollRequest>(undefined);

	useEffect(() => {
		const root = document.documentElement;
		const sections = [...(document.querySelector('main')?.children ?? [])];

		// In the editor nothing of the site looks clickable either (Preview.scss).
		root.toggleAttribute('data-inert', marks.isInert === true);
		// One block on its own ("Blok toevoegen") stands in the middle of the frame, on the colour of the dialog around
		// it, instead of at the top of a white page (Preview.scss).
		root.toggleAttribute('data-preview-block', isBlockOnly);
		// Blocks that can be dragged show the grab hand (Preview.scss).
		root.toggleAttribute('data-can-move', canMove);
		// How far the editor shrinks the frame: Preview.scss draws the marks that much larger, so they keep their size.
		root.style.setProperty('--editor-zoom', String(marks.zoom ?? 1));

		// The menu bar and the footer are marked and chosen like a block (the editor shows their fields).
		const frameParts = FRAME_PARTS.map((part) => ({
			id: part.id,
			element: document.querySelector(part.selector),
		}));

		for (const element of [...sections, ...frameParts.map((part) => part.element)]) {
			for (const name of MARK_ATTRIBUTES) {
				element?.removeAttribute(name);
			}
		}

		if (!marks.isEditing) {
			return;
		}

		visibleBlocks.forEach((block, index) => sections[index]?.setAttribute('data-editor-block', block.id));

		for (const part of frameParts) {
			part.element?.setAttribute('data-editor-block', part.id);
		}

		// The element of a block, or of the menu bar or the footer, by the id the editor knows it by.
		const findMarked = (blockId?: string): Element | undefined => sections[visibleBlocks.findIndex((block) => block.id === blockId)]
			?? frameParts.find((part) => part.id === blockId)?.element
			?? undefined;

		// While a block is dragged in the page, it is dimmed and only where it lands is marked; not where it already is.
		if (drag) {
			const from = visibleBlocks.findIndex((block) => block.id === drag.blockId);

			sections[from]?.setAttribute('data-editor-moving', '');

			if (drag.gap !== from && drag.gap !== from + 1) {
				markDrop(sections, drag.gap, drag.label);
			}

			return;
		}

		// While a block is dragged in the editor's list, only where it lands is marked.
		if (marks.dropIndex !== undefined) {
			// The gap among all blocks, counted among the blocks that are on the page.
			const gap = blocks.slice(0, marks.dropIndex).filter((block) => visibleBlocks.includes(block)).length;

			markDrop(sections, gap, marks.dropLabel);

			return;
		}

		const hovered = findMarked(marks.hoveredId);

		if (hovered && marks.hoveredId !== marks.selectedId && marks.hoveredLabel) {
			hovered.setAttribute('data-editor-hover', marks.hoveredLabel);
		}

		const selected = findMarked(marks.selectedId);

		if (!selected || !marks.selectedLabel) {
			return;
		}

		if (visibleBlocks.find((block) => block.id === marks.selectedId)?.hidden) {
			selected.setAttribute('data-editor-hidden', '');
			selected.setAttribute('data-editor-label', `${marks.selectedLabel} · verborgen`);
		} else {
			selected.setAttribute('data-editor-label', marks.selectedLabel);
		}

		// Scrolled here, after the mark is on the section: before React has drawn the new marks there is nothing to
		// scroll to yet. 'auto' follows the page's scroll-behavior (Preview.scss): a glide, or a jump for whoever asked
		// their computer for less motion.
		if (scrollRequest && scrollRequest !== scrolledRequest.current && scrollRequest.blockId === marks.selectedId) {
			selected.scrollIntoView({
				block: scrollRequest.block,
				behavior: scrolledRequest.current ? 'auto' : 'instant',
			});
			scrolledRequest.current = scrollRequest;
		}
	});
};
