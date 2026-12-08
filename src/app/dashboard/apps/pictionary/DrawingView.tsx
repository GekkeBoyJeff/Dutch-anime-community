'use client';

import { useRef } from 'react';

import type { PictionaryDrawing } from './renderDrawing';
import { useDrawingCanvas } from './useDrawingCanvas';

// A drawing of Anime Pictionary, shown as large as fits in the box around it and in its own shape, as it is being made:
// on the audience's screen and on the last screen.

export type DrawingViewProps = {
	// The drawing to show, also while it is being made.
	drawing: PictionaryDrawing;
};

const DrawingView = ({ drawing }: DrawingViewProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const size = useDrawingCanvas(canvasRef, drawing, 'fit');

	return (
		<div className="drawing-view">
			<canvas
				ref={canvasRef}
				className="drawing-view-canvas"
				role="img"
				aria-label="De tekening"
				style={{
					inlineSize: size.width,
					blockSize: size.height,
				}}
			/>
		</div>
	);
};

export default DrawingView;
