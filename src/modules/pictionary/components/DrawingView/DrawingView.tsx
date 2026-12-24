import { useRef } from 'react';

import { useDrawingCanvas } from '@/modules/pictionary/hooks/useDrawingCanvas';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';

export type DrawingViewProps = {
	// The drawing to show, also while it is being made.
	drawing: PictionaryDrawing;
};

/**
 * DrawingView is a drawing of Anime Pictionary, shown as large as fits in the box around it and in its own shape, as it
 * is being made: on the audience's screen and on the last screen.
 */
const DrawingView = ({ drawing }: DrawingViewProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const size = useDrawingCanvas(canvasRef, drawing, 'fit');

	return (
		<div className="drawing-view">
			<canvas
				ref={canvasRef}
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
