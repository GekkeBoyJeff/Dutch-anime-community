// What: lets a finger that starts on the frame around a scrolling place (the tab bar, the top bar, the margin beside
// them) scroll that place, and lets it glide on after a flick.
// Why: the dashboard's page scrolls between bars that stand still, and a browser scrolls only what is under the finger,
// so a swipe that started on the tab bar moved nothing.
// Use: const main = useRef<HTMLElement>(null); <div {...useFrameScroll(main)}><main ref={main} /></div>, with
// touch-action: none on the bars in their stylesheet, so the browser leaves the finger to this hook.

import type { RefObject, TouchEvent } from 'react';
import { useRef } from 'react';

// How far a finger moves before it scrolls, in pixels: a browser takes a shorter move for a tap on the link under it.
const SLOP_PX = 16;
// How much of its speed the place keeps each millisecond after the finger lets go, as an iPhone's own scrolling does. It
// glides under "reduce motion" too, as that scrolling does.
const KEPT_SPEED = 0.998;
// The speed at which the glide stops, in pixels per millisecond.
const SLOWEST_SPEED = 0.03;
// A finger that rested this long before it let go, in milliseconds, throws nothing.
const REST_MS = 60;

type FrameDrag = {
	// Where the finger was last, and when.
	y: number;
	time: number;
	// How fast the place moves, in pixels per millisecond; downwards is positive.
	speed: number;
	// Whether the finger has moved far enough to scroll.
	isScrolling: boolean;
};

// Whether the place is on top where it stands: a menu, a search or a dialog over it keeps it still.
const isUncovered = (place: HTMLElement): boolean => {
	const { left, top, width, height } = place.getBoundingClientRect();

	return place.contains(document.elementFromPoint(left + width / 2, top + height / 2));
};

export const useFrameScroll = (placeRef: RefObject<HTMLElement | null>) => {
	const drag = useRef<FrameDrag>(undefined);
	const glideFrame = useRef(0);

	const glide = (startSpeed: number) => {
		const place = placeRef.current;

		if (!place) {
			return;
		}

		// Kept here, because some browsers round scrollTop, and a slow glide would then stand still.
		let { scrollTop } = place;
		let speed = startSpeed;
		let previousTime = performance.now();
		let writtenTop = place.scrollTop;

		const step = (time: number) => {
			// Something else moved the place, such as a new page that starts at its top: the glide makes way.
			if (Math.abs(place.scrollTop - writtenTop) > 1) {
				return;
			}

			const passed = Math.max(time - previousTime, 0);

			previousTime = time;
			scrollTop += speed * passed;
			speed *= KEPT_SPEED ** passed;
			place.scrollTop = scrollTop;
			writtenTop = place.scrollTop;

			const isAtEnd = scrollTop <= 0 || scrollTop >= place.scrollHeight - place.clientHeight;

			if (Math.abs(speed) > SLOWEST_SPEED && !isAtEnd) {
				glideFrame.current = requestAnimationFrame(step);
			}
		};

		glideFrame.current = requestAnimationFrame(step);
	};

	// Any touch stops the glide, also one on the place itself, which then scrolls by itself.
	const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
		const place = placeRef.current;
		const target = event.target as Node;
		const touch = event.touches.item(0);
		// React also hands on a touch in a dialog the page opened, which stands elsewhere in the document.
		const isOnFrame = event.currentTarget.contains(target) && !place?.contains(target);

		cancelAnimationFrame(glideFrame.current);
		// With a second finger down it is no swipe.
		drag.current = place && touch && event.touches.length === 1 && isOnFrame && isUncovered(place)
			? {
				y: touch.clientY,
				time: event.timeStamp,
				speed: 0,
				isScrolling: false,
			}
			: undefined;
	};

	const handleTouchMove = (event: TouchEvent<HTMLElement>) => {
		const place = placeRef.current;
		const last = drag.current;
		const touch = event.touches.item(0);

		if (!place || !last || !touch) {
			return;
		}

		const distance = last.y - touch.clientY;

		if (!last.isScrolling && Math.abs(distance) < SLOP_PX) {
			return;
		}

		// The first move past the slop only starts the scroll, so the page does not jump to the finger.
		if (last.isScrolling) {
			place.scrollTop += distance;
		}

		drag.current = {
			y: touch.clientY,
			time: event.timeStamp,
			speed: last.isScrolling ? distance / Math.max(event.timeStamp - last.time, 1) : 0,
			isScrolling: true,
		};
	};

	const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
		const last = drag.current;

		drag.current = undefined;

		if (last?.isScrolling && event.timeStamp - last.time < REST_MS) {
			glide(last.speed);
		}
	};

	return {
		onTouchStart: handleTouchStart,
		onTouchMove: handleTouchMove,
		onTouchEnd: handleTouchEnd,
	};
};
