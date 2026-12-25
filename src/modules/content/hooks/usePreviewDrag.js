// What: dragging a block of the page to another place in the page editor's preview. A press on a block becomes a drag
// once the pointer has moved a few pixels; the page scrolls along near the top and the bottom of the frame; let go,
// onDrop hears the block and the gap it landed in, and Escape stops it.
// Why: the preview runs inside the editor's frame, where only it can follow the pointer over the page.
// Use: const drag = usePreviewDrag(canMove, getBlockLabel, (blockId, gap) => …); isAfterDrag() in a click handler.

import { useEffect, useEffectEvent, useState } from 'react';

// A block dragged in the page: which, its name, where the pointer is, and the gap among the sections it would land in
// (0 above the first).
export type FrameDrag = {
	blockId: string;
	label: string;
	x: number;
	y: number;
	gap: number;
};

// How many pixels the pointer moves before a press on a block is a drag.
const DRAG_DISTANCE = 6;

// How close to the top or the bottom of the frame, in pixels, the page scrolls along with a dragged block.
const SCROLL_EDGE = 96;

// True just after a dragged block was let go: the click that follows does not choose the block it landed on.
let hasJustDropped = false;

// Whether a dragged block was let go a moment ago, so the click that follows is part of the drag.
export const isAfterDrag = (): boolean => hasJustDropped;

// The gap under a point among the sections of <main>: the number of sections whose middle is above it.
const findSectionGapAt = (y: number): number => {
	let gap = 0;

	for (const section of document.querySelector('main')?.children ?? []) {
		const box = section.getBoundingClientRect();

		if (y > box.top + box.height / 2) {
			gap += 1;
		}
	}

	return gap;
};

// The step the page scrolls by in one frame while a block is dragged near its top or bottom: faster the closer the
// pointer is to the edge, nothing in between.
const calculateScrollStep = (y: number): number => {
	const fromBottom = window.innerHeight - y;

	if (y < SCROLL_EDGE) {
		return -(SCROLL_EDGE - y) / 4;
	}

	if (fromBottom < SCROLL_EDGE) {
		return (SCROLL_EDGE - fromBottom) / 4;
	}

	return 0;
};

// getBlockLabel and onDrop are read as they are when they are needed (useEffectEvent), so a new render (the editor
// sends its marks while the pointer moves) does not break off the drag.
export const usePreviewDrag = (
	isActive: boolean,
	getBlockLabel: (blockId: string) => string,
	onDrop: (blockId: string, gap: number) => void,
): FrameDrag | undefined => {
	const [drag, setDrag] = useState<FrameDrag>();
	const readBlockLabel = useEffectEvent(getBlockLabel);
	const handleDrop = useEffectEvent(onDrop);

	useEffect(() => {
		if (!isActive) {
			return undefined;
		}

		const root = document.documentElement;
		const scroller = document.querySelector('.site-frame-scroll');
		let press: { blockId: string; x: number; y: number } | undefined;
		let current: FrameDrag | undefined;
		let frame = 0;

		const scrollAlong = () => {
			if (!current) {
				return;
			}

			const step = calculateScrollStep(current.y);

			if (step !== 0) {
				scroller?.scrollBy({
					top: step,
					behavior: 'instant',
				});
				current = {
					...current,
					gap: findSectionGapAt(current.y),
				};
				setDrag(current);
			}

			frame = requestAnimationFrame(scrollAlong);
		};

		const stop = () => {
			press = undefined;
			current = undefined;
			cancelAnimationFrame(frame);
			root.removeAttribute('data-editor-dragging');
			setDrag(undefined);
		};

		const handlePointerDown = (event: PointerEvent) => {
			// Only the blocks in <main> can be dragged, not the menu bar or the footer around them.
			const section = event.target instanceof Element ? event.target.closest('main > [data-editor-block]') : null;
			const blockId = section?.getAttribute('data-editor-block') ?? undefined;

			press = event.button === 0 && blockId
				? {
					blockId,
					x: event.clientX,
					y: event.clientY,
				}
				: undefined;
		};

		const handlePointerMove = (event: PointerEvent) => {
			if (current) {
				current = {
					...current,
					x: event.clientX,
					y: event.clientY,
					gap: findSectionGapAt(event.clientY),
				};
				setDrag(current);

				return;
			}

			if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_DISTANCE) {
				return;
			}

			// Every move of this pointer comes here from now on, also over the edge of the frame.
			if (event.target instanceof Element) {
				event.target.setPointerCapture(event.pointerId);
			}

			root.setAttribute('data-editor-dragging', '');
			current = {
				blockId: press.blockId,
				label: readBlockLabel(press.blockId),
				x: event.clientX,
				y: event.clientY,
				gap: findSectionGapAt(event.clientY),
			};
			setDrag(current);
			frame = requestAnimationFrame(scrollAlong);
		};

		const handlePointerUp = () => {
			const dropped = current;

			stop();

			if (!dropped) {
				return;
			}

			hasJustDropped = true;
			window.setTimeout(() => {
				hasJustDropped = false;
			});
			handleDrop(dropped.blockId, dropped.gap);
		};

		const handleKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && current) {
				stop();
			}
		};

		window.addEventListener('pointerdown', handlePointerDown, true);
		window.addEventListener('pointermove', handlePointerMove, true);
		window.addEventListener('pointerup', handlePointerUp, true);
		window.addEventListener('pointercancel', stop, true);
		window.addEventListener('keydown', handleKey, true);

		return () => {
			stop();
			window.removeEventListener('pointerdown', handlePointerDown, true);
			window.removeEventListener('pointermove', handlePointerMove, true);
			window.removeEventListener('pointerup', handlePointerUp, true);
			window.removeEventListener('pointercancel', stop, true);
			window.removeEventListener('keydown', handleKey, true);
		};
	}, [isActive]);

	return drag;
};
