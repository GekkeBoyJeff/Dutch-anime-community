// What: swiping a card left or right with a finger or a mouse, from pointer events: the handlers to put on the card,
// how far it is dragged, and a call to onSwipe when it is thrown.
// Why: the stack of Anime Pictionary is swiped, and a tap on a button must stay a tap and a vertical move must still
// scroll the page; the thresholds for a throw sit together at the top, to tune them in one place.
// Use: const { dx, isDragging, handlers } = useSwipeGesture({ onSwipe: handleSwipe, isEnabled: !isBusy });
// then <div {...handlers}> on the card, with touch-action: pan-y in its stylesheet.
//
// - The pointer is captured only once the move is clearly a horizontal drag. Capturing it on pointerdown sends the
//   click that follows to the card instead of the button under the finger, so the button would do nothing.
// - A vertical move is left to the browser (touch-action: pan-y on the card), so the page still scrolls on a phone.
// - After a real drag the click that follows the release is swallowed, or letting go above the button would press it.

'use client';

import { useRef, useState } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

// How far a finger may move before it counts as a drag. Smaller, and every tap becomes a tiny drag that swallows the
// tap on the card's button; larger, and the card feels sticky.
const SLOP_PX = 10;
// The distance that throws the card grows with the card's width, so a phone and the stage laptop need about the same
// part of the card.
const THRESHOLD_RATIO = 0.25;
const THRESHOLD_MIN = 60;
const THRESHOLD_MAX = 140;
// A fast, short throw is how people swipe on phones, so speed alone throws the card once it moved this far.
const FLICK_VELOCITY = 0.5;
const FLICK_MIN_DISTANCE = 30;
// The speed is measured over the last part of the movement only, so a slow drag that ends in a flick counts as fast.
const VELOCITY_WINDOW_MS = 100;
// The most pointer positions a press keeps, so a long drag does not pile them up; the speed is taken from the ones
// inside VELOCITY_WINDOW_MS.
const MAX_SAMPLES = 6;

// 'pending' until the finger has moved past the slop, then the direction it mostly moves in.
type SwipeIntent = 'pending' | 'horizontal' | 'vertical';

export type SwipeDirection = 'left' | 'right';

// One pointer position along the drag: x in pixels, time in milliseconds.
type SwipeSample = {
	x: number;
	time: number;
};

type SwipeOffset = {
	dx: number;
	dy: number;
};

type SwipeRelease = {
	dx: number;
	// In pixels per millisecond.
	velocityX: number;
	width: number;
};

const classifyIntent = ({ dx, dy }: SwipeOffset): SwipeIntent => {
	if (Math.abs(dx) < SLOP_PX && Math.abs(dy) < SLOP_PX) {
		return 'pending';
	}

	return Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
};

const getSwipeThreshold = (width: number): number => Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, width * THRESHOLD_RATIO));

// The horizontal speed in pixels per millisecond over the last VELOCITY_WINDOW_MS of samples.
const getReleaseVelocity = (samples: SwipeSample[]): number => {
	const last = samples.at(-1);

	if (!last || samples.length < 2) {
		return 0;
	}

	const first = samples.find((sample) => last.time - sample.time <= VELOCITY_WINDOW_MS) ?? last;
	const duration = last.time - first.time;

	if (duration <= 0) {
		return 0;
	}

	return (last.x - first.x) / duration;
};

// The direction to throw the card when the release is far or fast enough, otherwise null: the card snaps back.
const classifyRelease = ({ dx, velocityX, width }: SwipeRelease): SwipeDirection | null => {
	const direction: SwipeDirection = dx > 0 ? 'right' : 'left';

	if (Math.abs(dx) >= getSwipeThreshold(width)) {
		return direction;
	}

	const isFlick = Math.abs(velocityX) >= FLICK_VELOCITY
		&& Math.abs(dx) >= FLICK_MIN_DISTANCE
		&& Math.sign(velocityX) === Math.sign(dx);

	return isFlick ? direction : null;
};

type SwipeGestureOptions = {
	// Called with the direction when the card is thrown.
	onSwipe: (direction: SwipeDirection) => void;
	// Whether a press can start a drag, false while the deck is busy.
	isEnabled: boolean;
};

// The press being followed, from pointerdown until it is released or turns out to be vertical.
type SwipePress = {
	pointerId: number;
	element: HTMLElement;
	startX: number;
	startY: number;
	width: number;
	mode: 'pending' | 'drag';
	samples: SwipeSample[];
};

type SwipeDrag = {
	dx: number;
	isDragging: boolean;
};

// Makes the press a drag and captures the pointer, so the card keeps following it when it leaves the card.
const startDrag = (press: SwipePress, event: PointerEvent<HTMLElement>): void => {
	press.mode = 'drag';

	try {
		press.element.setPointerCapture(event.pointerId);
	} catch {
		// The pointer can already be gone after a fast flick on a slow device; the drag still works on the card.
	}
};

// Adds the pointer's position to the press, keeping the last MAX_SAMPLES.
const addSample = (press: SwipePress, event: PointerEvent<HTMLElement>): void => {
	press.samples.push({
		x: event.clientX,
		time: event.timeStamp,
	});

	if (press.samples.length > MAX_SAMPLES) {
		press.samples.shift();
	}
};

export const useSwipeGesture = ({ onSwipe, isEnabled }: SwipeGestureOptions) => {
	const [drag, setDrag] = useState<SwipeDrag>({
		dx: 0,
		isDragging: false,
	});
	const pressRef = useRef<SwipePress | null>(null);
	const isClickSuppressedRef = useRef(false);

	const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
		// Every new press starts clean, also while the deck is busy.
		isClickSuppressedRef.current = false;

		if (!isEnabled || pressRef.current?.mode === 'drag') {
			return;
		}

		if (event.pointerType === 'mouse' && event.button !== 0) {
			return;
		}

		// A pending press whose release happened outside the card (so no pointerup arrived) is simply replaced.
		pressRef.current = {
			pointerId: event.pointerId,
			element: event.currentTarget,
			startX: event.clientX,
			startY: event.clientY,
			width: event.currentTarget.offsetWidth,
			mode: 'pending',
			samples: [
				{
					x: event.clientX,
					time: event.timeStamp,
				},
			],
		};
	};

	const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
		const press = pressRef.current;

		if (!press || press.pointerId !== event.pointerId) {
			return;
		}

		// A mouse moving without a button held: the press ended somewhere the card did not hear about. Forget it, or a
		// plain hover would drag the card.
		if (event.pointerType === 'mouse' && event.buttons === 0) {
			pressRef.current = null;

			if (press.mode === 'drag') {
				setDrag({
					dx: 0,
					isDragging: false,
				});
			}

			return;
		}

		const offset: SwipeOffset = {
			dx: event.clientX - press.startX,
			dy: event.clientY - press.startY,
		};

		if (press.mode === 'pending') {
			const intent = classifyIntent(offset);

			if (intent === 'vertical') {
				pressRef.current = null;
			}

			if (intent !== 'horizontal') {
				return;
			}

			startDrag(press, event);
		}

		addSample(press, event);
		setDrag({
			dx: offset.dx,
			isDragging: true,
		});
	};

	const finishPress = (event: PointerEvent<HTMLElement>, isCancelled: boolean) => {
		const press = pressRef.current;

		if (!press || press.pointerId !== event.pointerId) {
			return;
		}

		pressRef.current = null;

		if (press.mode !== 'drag') {
			return;
		}

		setDrag({
			dx: 0,
			isDragging: false,
		});

		if (isCancelled) {
			return;
		}

		// The browser fires the click right after this pointerup, in the same task: swallow exactly that one and drop the
		// flag on the next tick, so a later keyboard "click" on the button is never eaten.
		isClickSuppressedRef.current = true;
		window.setTimeout(() => {
			isClickSuppressedRef.current = false;
		}, 0);

		const direction = classifyRelease({
			dx: event.clientX - press.startX,
			velocityX: getReleaseVelocity(press.samples),
			width: press.width,
		});

		if (direction) {
			onSwipe(direction);
		}
	};

	const handlePointerUp = (event: PointerEvent<HTMLElement>) => finishPress(event, false);
	const handlePointerCancel = (event: PointerEvent<HTMLElement>) => finishPress(event, true);
	// The capture can be lost without a pointerup (the card removed, another window in front); then the card snaps back
	// instead of sticking. Only the card's own loss counts: on a touchscreen the browser first captures the finger to
	// the element under it, and taking the capture for the card makes that element lose it, which bubbles up here too.
	const handleLostPointerCapture = (event: PointerEvent<HTMLElement>) => {
		if (event.target !== event.currentTarget) {
			return;
		}

		finishPress(event, true);
	};

	const handleClickCapture = (event: MouseEvent<HTMLElement>) => {
		if (!isClickSuppressedRef.current) {
			return;
		}

		isClickSuppressedRef.current = false;
		event.preventDefault();
		event.stopPropagation();
	};

	return {
		dx: drag.dx,
		isDragging: drag.isDragging,
		handlers: {
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerUp,
			onPointerCancel: handlePointerCancel,
			onLostPointerCapture: handleLostPointerCapture,
			onClickCapture: handleClickCapture,
		},
	};
};
