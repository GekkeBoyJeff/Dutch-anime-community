// What: two fingers on the paper of Anime Pictionary zoom in on the drawing and move it; resetZoom shows it whole again.
// Why: on a phone or a tablet the details of a drawing are too small to draw with a finger. Only the canvas zooms: the
// drawing itself, the "Publieksscherm" and the saved picture always show it whole.
// Use: const { zoom, resetZoom, addFinger, moveFinger, removeFinger } = usePinchZoom(); the canvas passes each pointer
// event to addFinger, moveFinger or removeFinger first, which give true when the event belongs to a pinch, so the canvas
// draws nothing with it.

import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

// How many times larger two fingers can make the drawing.
const MAX_ZOOM = 4;

// The part of the drawing the paper shows: how many times larger than the whole, and how far its top-left corner is
// moved, as fractions of the canvas's width and height (from 1 − scale to 0, so the drawing always covers the paper).
type DrawingZoom = {
	scale: number;
	x: number;
	y: number;
};

const WHOLE_DRAWING: DrawingZoom = {
	scale: 1,
	x: 0,
	y: 0,
};

// The spot between two fingers, as fractions of the paper's width and height, and how far apart they are in pixels.
type DrawingPinchPosition = {
	x: number;
	y: number;
	distance: number;
};

// A pinch: where the two fingers started, and the zoom at that moment.
type DrawingPinch = {
	start: DrawingPinchPosition;
	zoom: DrawingZoom;
};

// Where the first two fingers on the paper are; null with fewer than two.
const getPinchPosition = (fingers: Map<number, [number, number]>, paper: HTMLElement | null): DrawingPinchPosition | null => {
	const [first, second] = [...fingers.values()];

	if (!first || !second || !paper) {
		return null;
	}

	const box = paper.getBoundingClientRect();

	return {
		x: ((first[0] + second[0]) / 2 - box.left) / box.width,
		y: ((first[1] + second[1]) / 2 - box.top) / box.height,
		distance: Math.hypot(first[0] - second[0], first[1] - second[1]),
	};
};

// The zoom after the fingers moved: larger by how much further apart they are, and moved so the spot of the drawing
// that was between them when the pinch began stays between them.
const getPinchZoom = (pinch: DrawingPinch, current: DrawingPinchPosition): DrawingZoom => {
	const scale = Math.min(Math.max(pinch.zoom.scale * (current.distance / pinch.start.distance), 1), MAX_ZOOM);
	const spotX = (pinch.start.x - pinch.zoom.x) / pinch.zoom.scale;
	const spotY = (pinch.start.y - pinch.zoom.y) / pinch.zoom.scale;

	return {
		scale,
		x: Math.min(Math.max(current.x - spotX * scale, 1 - scale), 0),
		y: Math.min(Math.max(current.y - spotY * scale, 1 - scale), 0),
	};
};

export const usePinchZoom = () => {
	const [zoom, setZoom] = useState<DrawingZoom>(WHOLE_DRAWING);
	// The fingers on the paper now, by pointer, with where they are on the screen. A ref, as every movement changes it.
	const fingersRef = useRef(new Map<number, [number, number]>());
	// The pinch under way. It lasts until every finger is off, so a finger left behind does not start a line.
	const pinchRef = useRef<DrawingPinch | null>(null);

	// A second finger starts a pinch.
	const addFinger = (event: PointerEvent<HTMLCanvasElement>): boolean => {
		if (event.pointerType === 'touch') {
			fingersRef.current.set(event.pointerId, [event.clientX, event.clientY]);
		}

		if (fingersRef.current.size <= 1) {
			return false;
		}

		const start = getPinchPosition(fingersRef.current, event.currentTarget.parentElement);

		if (start) {
			pinchRef.current = {
				start,
				zoom,
			};
		}

		return true;
	};

	const moveFinger = (event: PointerEvent<HTMLCanvasElement>): boolean => {
		if (fingersRef.current.has(event.pointerId)) {
			fingersRef.current.set(event.pointerId, [event.clientX, event.clientY]);
		}

		if (!pinchRef.current) {
			return false;
		}

		const current = getPinchPosition(fingersRef.current, event.currentTarget.parentElement);

		if (current) {
			setZoom(getPinchZoom(pinchRef.current, current));
		}

		return true;
	};

	const removeFinger = (event: PointerEvent<HTMLCanvasElement>): boolean => {
		fingersRef.current.delete(event.pointerId);

		if (!pinchRef.current) {
			return false;
		}

		if (fingersRef.current.size === 0) {
			pinchRef.current = null;
		}

		return true;
	};

	return {
		zoom,
		resetZoom: () => setZoom(WHOLE_DRAWING),
		addFinger,
		moveFinger,
		removeFinger,
	};
};
