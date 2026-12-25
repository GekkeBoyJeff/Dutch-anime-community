// What: drawing a drawing of Anime Pictionary (the lines the player drew, in order) onto a canvas of any size, and the
// empty drawing. The drawing as data stands in todayRounds.ts.
// Why: one drawing shows on the player's screen, live on the audience's screen in another window, on the last screen
// and in the saved picture, each at its own size. As data it travels between the windows, and undo is dropping the
// last step.
// Use: renderDrawing(context, drawing.steps, widthInPixels); a step's points and width are fractions of the canvas width,
// so a canvas keeps the drawing's shape when its height is its width times drawing.aspect (getDrawingSize).

import type { DrawingStroke, PictionaryDrawing } from '@/modules/pictionary/data/todayRounds';

// A drawing's size in pixels, as getDrawingSize gives it.
export type DrawingSize = {
	width: number;
	height: number;
};

// The paper: the background, and what the eraser draws with.
export const PAPER_COLOR = '#ffffff';

export const EMPTY_DRAWING: PictionaryDrawing = {
	aspect: 3 / 4,
	steps: [],
	live: null,
};

export const drawStroke = (context: CanvasRenderingContext2D, stroke: DrawingStroke, scale: number): void => {
	const [firstX = 0, firstY = 0] = stroke.points;

	context.strokeStyle = stroke.color;
	context.fillStyle = stroke.color;
	context.lineWidth = stroke.width * scale;
	context.lineCap = 'round';
	context.lineJoin = 'round';

	// A tap without a move is a dot.
	if (stroke.points.length <= 2) {
		context.beginPath();
		context.arc(firstX * scale, firstY * scale, (stroke.width * scale) / 2, 0, Math.PI * 2);
		context.fill();
		return;
	}

	context.beginPath();
	context.moveTo(firstX * scale, firstY * scale);

	for (let index = 2; index < stroke.points.length; index += 2) {
		context.lineTo((stroke.points[index] ?? 0) * scale, (stroke.points[index + 1] ?? 0) * scale);
	}

	context.stroke();
};

// Draws the paper and the finished lines; the live line is drawn on top by whoever shows it (drawStroke).
export const renderDrawing = (context: CanvasRenderingContext2D, steps: DrawingStroke[], scale: number): void => {
	context.fillStyle = PAPER_COLOR;
	context.fillRect(0, 0, context.canvas.width, context.canvas.height);

	for (const step of steps) {
		drawStroke(context, step, scale);
	}
};

// The largest size with the drawing's shape that fits in a box.
export const getDrawingSize = (boxWidth: number, boxHeight: number, aspect: number): DrawingSize => {
	const width = Math.min(boxWidth, boxHeight / aspect);

	return {
		width,
		height: width * aspect,
	};
};
