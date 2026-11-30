// What: dragging a row of a list to another place, with the props for its rows and handles, and moveItem to copy a
// list with one item moved. The row follows the pointer while the rows it passes slide aside; let go, and it glides
// into its place before the list changes. The arrow keys on a handle move a row too; Escape stops a drag.
// Why: the blocks of a page and the items of a list field are ordered the same way, with a mouse, a pen, a finger or
// the keyboard. A press becomes a drag only after a few pixels, so a click on the row still chooses it.
// Use: const drag = useDragOrder({ onMove }); <li ref={drag.getRowRef(index)} style={drag.getRowStyle(index)} />

'use client';

// 'use client' makes this hook also run in the browser: it follows the pointer and keeps the drag in React state.

import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

type DragOrderOptions = {
	// Called with the old and the new place of the row that was dragged.
	onMove: (from: number, to: number) => void;
};

// Where a row was on the screen when the drag started.
type RowBox = {
	top: number;
	height: number;
};

// A drag under way: the row and the pointer that drags it, where the pointer started, every row's box at the start,
// how far the row has moved, the gap it would land in (0 above the first row, the number of rows below the last), and
// whether it was let go and glides into its place.
type Drag = {
	from: number;
	pointerId: number;
	startY: number;
	boxes: RowBox[];
	offset: number;
	gap: number;
	isSettling: boolean;
};

// A press on a row that becomes a drag once the pointer has moved far enough.
type Press = {
	index: number;
	count: number;
	pointerId: number;
	startY: number;
};

// How many pixels the pointer moves before a press is a drag.
const DRAG_DISTANCE = 4;

// How long the row glides into its place, as $speed-fast in the stylesheets.
const SETTLE_MS = 200;

// The gap under a point: the number of rows whose middle is above it.
const findGapAt = (boxes: RowBox[], y: number): number => {
	let gap = 0;

	for (const box of boxes) {
		if (y > box.top + box.height / 2) {
			gap += 1;
		}
	}

	return gap;
};

// The new place of a row let go in a gap. Taking the row out first shifts every gap below it up by one.
const calculateNewPlace = (from: number, gap: number): number => (gap > from ? gap - 1 : gap);

// How far the other rows slide to make room: the dragged row's height and the space between two rows.
const calculateSlot = (boxes: RowBox[], from: number): number => {
	const [first, second] = boxes;
	const space = first && second ? second.top - first.top - first.height : 0;

	return (boxes[from]?.height ?? 0) + space;
};

// How far the dragged row moves from where it was to where it lands.
const calculateLandingOffset = (boxes: RowBox[], from: number, to: number): number => {
	const start = boxes[from];
	const target = boxes[to];

	if (!start || !target || to === from) {
		return 0;
	}

	if (to > from) {
		return target.top + target.height - start.height - start.top;
	}

	return target.top - start.top;
};

// The click that follows letting go of a dragged row is not a click on what is under it.
const stopClick = (event: MouseEvent) => {
	event.stopPropagation();
	event.preventDefault();
};

export const useDragOrder = ({ onMove }: DragOrderOptions) => {
	const rows = useRef<(HTMLElement | null)[]>([]);
	const press = useRef<Press>(undefined);
	const [drag, setDrag] = useState<Drag>();
	// True for the moment the list changes after a drop, so the rows take their new places at once instead of sliding
	// back from where they were pushed.
	const [isDropped, setIsDropped] = useState(false);

	useEffect(() => {
		if (!isDropped) {
			return undefined;
		}

		// Two frames: the browser must have drawn the rows in their new places before the slide comes back on.
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => setIsDropped(false));
		});

		return () => cancelAnimationFrame(frame);
	}, [isDropped]);

	// Escape puts a dragged row back, wherever the focus is. It listens in the capture phase, which comes before every
	// ordinary listener on the window: the editor's own keys see the Escape as handled and do not also let go of the
	// chosen block, whichever of the two listeners was added last.
	useEffect(() => {
		if (!drag || drag.isSettling) {
			return undefined;
		}

		const handleKey = (event: globalThis.KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				press.current = undefined;
				setDrag(undefined);
			}
		};

		window.addEventListener('keydown', handleKey, true);

		return () => window.removeEventListener('keydown', handleKey, true);
	}, [drag]);

	// A ref callback for each row: React hands it the row's element, which is measured when a drag starts.
	const getRowRef = (index: number) => (element: HTMLElement | null) => {
		rows.current[index] = element;
	};

	const drop = (current: Drag) => {
		const to = calculateNewPlace(current.from, current.gap);

		// The browser fires a click right after letting go; a timeout of 0 removes the listener just after that click.
		window.addEventListener('click', stopClick, true);
		window.setTimeout(() => window.removeEventListener('click', stopClick, true));
		setDrag({
			...current,
			offset: calculateLandingOffset(current.boxes, current.from, to),
			isSettling: true,
		});
		window.setTimeout(() => {
			setDrag(undefined);
			setIsDropped(true);

			if (to !== current.from) {
				onMove(current.from, to);
			}
		}, SETTLE_MS);
	};

	// The pointer props of what a row is dragged by: the whole row, or its handle. A press inside an element marked
	// data-no-drag (a menu button in the row) is left to that element.
	const getPointerProps = (index: number, count: number) => ({
		onPointerDown: (event: PointerEvent<HTMLElement>) => {
			const isInNoDrag = event.target instanceof Element && event.target.closest('[data-no-drag]') !== null;

			if (event.button !== 0 || drag || isInNoDrag) {
				return;
			}

			press.current = {
				index,
				count,
				pointerId: event.pointerId,
				startY: event.clientY,
			};
		},
		onPointerMove: (event: PointerEvent<HTMLElement>) => {
			const pressed = press.current;

			if (!drag && pressed?.pointerId === event.pointerId) {
				if (Math.abs(event.clientY - pressed.startY) < DRAG_DISTANCE) {
					return;
				}

				const boxes = rows.current.slice(0, pressed.count).map((row) => {
					const box = row?.getBoundingClientRect();

					return {
						top: box?.top ?? 0,
						height: box?.height ?? 0,
					};
				});

				// From here every move of this pointer comes to this element, also outside it.
				event.currentTarget.setPointerCapture(event.pointerId);
				setDrag({
					from: pressed.index,
					pointerId: event.pointerId,
					startY: pressed.startY,
					boxes,
					offset: event.clientY - pressed.startY,
					gap: findGapAt(boxes, event.clientY),
					isSettling: false,
				});

				return;
			}

			if (drag?.pointerId !== event.pointerId || drag.isSettling) {
				return;
			}

			setDrag({
				...drag,
				offset: event.clientY - drag.startY,
				gap: findGapAt(drag.boxes, event.clientY),
			});
		},
		onPointerUp: (event: PointerEvent<HTMLElement>) => {
			press.current = undefined;

			if (drag?.pointerId === event.pointerId && !drag.isSettling) {
				drop(drag);
			}
		},
		onPointerCancel: () => {
			press.current = undefined;

			if (drag && !drag.isSettling) {
				setDrag(undefined);
			}
		},
	});

	// The key props of a row's handle: the arrows move the row one place.
	const getKeyProps = (index: number, count: number) => ({
		onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
			if (event.key === 'ArrowUp' && index > 0) {
				event.preventDefault();
				onMove(index, index - 1);
			}

			if (event.key === 'ArrowDown' && index < count - 1) {
				event.preventDefault();
				onMove(index, index + 1);
			}
		},
	});

	// Where a row is drawn while a row is dragged: the dragged row under the pointer (or gliding into its place), the
	// rows it passed one place further, the rest where they are.
	const getRowStyle = (index: number): CSSProperties | undefined => {
		if (isDropped) {
			return { transition: 'none' };
		}

		if (!drag) {
			return undefined;
		}

		if (index === drag.from) {
			return {
				transform: `translateY(${drag.offset}px)`,
				// It follows the pointer at once; only the glide into its place is animated.
				transition: drag.isSettling ? undefined : 'none',
			};
		}

		const to = calculateNewPlace(drag.from, drag.gap);
		const slot = calculateSlot(drag.boxes, drag.from);

		if (drag.from < index && index <= to) {
			return { transform: `translateY(${-slot}px)` };
		}

		if (to <= index && index < drag.from) {
			return { transform: `translateY(${slot}px)` };
		}

		return undefined;
	};

	const draggedIndex = drag?.from;
	const isSamePlace = drag === undefined || calculateNewPlace(drag.from, drag.gap) === drag.from;

	return {
		draggedIndex,
		// The gap the dragged row would land in, only while that is another place than where it is.
		dropIndex: isSamePlace ? undefined : drag.gap,
		getRowRef,
		getPointerProps,
		getKeyProps,
		// Both, for a handle that is the only way to drag a row.
		getHandleProps: (index: number, count: number) => ({
			...getPointerProps(index, count),
			...getKeyProps(index, count),
		}),
		getRowStyle,
	};
};

// A copy of a list with one item moved from one place to another.
export const moveItem = <Item>(items: Item[], from: number, to: number): Item[] => {
	const copy = [...items];
	const [moved] = copy.splice(from, 1);

	if (moved !== undefined) {
		copy.splice(to, 0, moved);
	}

	return copy;
};
