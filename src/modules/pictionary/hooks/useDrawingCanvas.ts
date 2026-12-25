// What: keeps a canvas showing a drawing at the size of the box around it, sharp on high-density screens: either filling
// the box (where the player draws) or as large as fits in the drawing's own shape (where it is shown).
// Why: the player's canvas, the audience's screen and the last screen all show a live drawing. The finished steps are
// drawn once into a copy and only the line being drawn goes on top on every movement, so a long drawing is not drawn
// again each time.
// Use: const canvasRef = useRef<HTMLCanvasElement>(null); const size = useDrawingCanvas(canvasRef, drawing, 'fit');
// then <canvas ref={canvasRef} style={{ inlineSize: size.width, blockSize: size.height }} /> in a box with a size.

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import type { PictionaryDrawing } from '@/modules/pictionary/data/todayRounds';
import { drawStroke, getDrawingSize, renderDrawing } from '@/modules/pictionary/lib/renderDrawing';
import type { DrawingSize } from '@/modules/pictionary/lib/renderDrawing';

// 'fill' takes the whole box, for the canvas the player draws on; 'fit' keeps the drawing's shape, to show it.
type DrawingCanvasFit = 'fill' | 'fit';

export const useDrawingCanvas = (
	canvasRef: RefObject<HTMLCanvasElement | null>,
	drawing: PictionaryDrawing,
	fit: DrawingCanvasFit,
): DrawingSize => {
	const [box, setBox] = useState<DrawingSize>({
		width: 0,
		height: 0,
	});
	const copyRef = useRef<HTMLCanvasElement | null>(null);
	const size = fit === 'fill' ? box : getDrawingSize(box.width, box.height, drawing.aspect);
	const { steps, live } = drawing;

	// The size of the box follows the window: a turned tablet, a window dragged to the beamer.
	useEffect(() => {
		const parent = canvasRef.current?.parentElement;

		if (!parent) {
			return undefined;
		}

		const observer = new ResizeObserver(([entry]) => {
			if (entry) {
				setBox({
					width: entry.contentRect.width,
					height: entry.contentRect.height,
				});
			}
		});

		observer.observe(parent);

		return () => observer.disconnect();
	}, [canvasRef]);

	// The finished steps, drawn again only when they or the size change.
	useEffect(() => {
		const canvas = canvasRef.current;

		if (!canvas || size.width === 0) {
			return;
		}

		const ratio = window.devicePixelRatio || 1;
		const copy = copyRef.current ?? document.createElement('canvas');

		copyRef.current = copy;
		canvas.width = Math.round(size.width * ratio);
		canvas.height = Math.round(size.height * ratio);
		copy.width = canvas.width;
		copy.height = canvas.height;

		const copyContext = copy.getContext('2d');

		if (copyContext) {
			renderDrawing(copyContext, steps, copy.width);
		}
	}, [canvasRef, steps, size.width, size.height]);

	// The copy and the line being drawn, on every change.
	useEffect(() => {
		const canvas = canvasRef.current;
		const copy = copyRef.current;
		const context = canvas?.getContext('2d');

		if (!canvas || !copy || !context || copy.width === 0) {
			return;
		}

		context.drawImage(copy, 0, 0);

		if (live) {
			drawStroke(context, live, canvas.width);
		}
	}, [canvasRef, steps, live, size.width, size.height]);

	return size;
};
