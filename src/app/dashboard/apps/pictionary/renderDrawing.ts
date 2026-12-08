// What: a drawing of Anime Pictionary as data (the strokes and fills the player made, in order) and drawing it onto a
// canvas of any size.
// Why: one drawing shows on the player's screen, live on the audience's screen in another window, on the last screen
// and in the saved picture, each at its own size. As data it travels between the windows, and undo is dropping the
// last step.
// Use: renderDrawing(context, drawing.steps, widthInPixels); a step's points and width are fractions of the canvas width,
// so a canvas keeps the drawing's shape when its height is its width times drawing.aspect (getDrawingSize).

// One line the player drew, its points as [x, y, x, y, …].
export type DrawingStroke = {
	kind: 'stroke';
	color: string;
	width: number;
	points: number[];
};

// One area the player filled with the bucket, from the point they tapped.
type DrawingFill = {
	kind: 'fill';
	color: string;
	x: number;
	y: number;
};

export type DrawingStep = DrawingStroke | DrawingFill;

// A drawing's size in pixels, as getDrawingSize gives it.
export type DrawingSize = {
	width: number;
	height: number;
};

export type PictionaryDrawing = {
	// The canvas's height divided by its width when it was drawn on.
	aspect: number;
	// The finished steps, in order.
	steps: DrawingStep[];
	// The line being drawn right now, so the audience sees it appear; null between lines.
	live: DrawingStroke | null;
};

// The paper: the background, and what the eraser draws with.
export const PAPER_COLOR = '#ffffff';

export const EMPTY_DRAWING: PictionaryDrawing = {
	aspect: 3 / 4,
	steps: [],
	live: null,
};

// How far a filled colour may differ from the colour tapped and still count as the same area, from 0 to 255 per
// channel: the soft edge of a line is not quite the line's colour.
const FILL_TOLERANCE = 64;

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

const toRgb = (color: string): [number, number, number] => {
	const value = Number.parseInt(color.replace('#', ''), 16);

	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

// The colour of the pixel whose red value is at `index` in an image's data, which holds four values per pixel.
const readRgb = (pixels: Uint8ClampedArray, index: number): [number, number, number] => [
	pixels[index] ?? 0,
	pixels[index + 1] ?? 0,
	pixels[index + 2] ?? 0,
];

// Whether that pixel is within FILL_TOLERANCE of the target colour on every channel.
const isNearColor = (pixels: Uint8ClampedArray, index: number, target: [number, number, number]): boolean => {
	return Math.abs((pixels[index] ?? 0) - target[0]) <= FILL_TOLERANCE
		&& Math.abs((pixels[index + 1] ?? 0) - target[1]) <= FILL_TOLERANCE
		&& Math.abs((pixels[index + 2] ?? 0) - target[2]) <= FILL_TOLERANCE;
};

// Puts the pixels left of, right of, above and below a pixel on the stack, where the image has them.
const pushNeighbours = (stack: number[], pixel: number, width: number, height: number): void => {
	const x = pixel % width;

	if (x > 0) {
		stack.push(pixel - 1);
	}

	if (x < width - 1) {
		stack.push(pixel + 1);
	}

	if (pixel >= width) {
		stack.push(pixel - width);
	}

	if (pixel < width * (height - 1)) {
		stack.push(pixel + width);
	}
};

// Fills the area around a point that has nearly the colour of that point, pixel by pixel, as a paint bucket does.
const fillArea = (context: CanvasRenderingContext2D, fill: DrawingFill, scale: number): void => {
	const { width, height } = context.canvas;
	const startX = Math.floor(fill.x * scale);
	const startY = Math.floor(fill.y * scale);

	if (startX < 0 || startY < 0 || startX >= width || startY >= height) {
		return;
	}

	const image = context.getImageData(0, 0, width, height);
	const pixels = image.data;
	const target = readRgb(pixels, (startY * width + startX) * 4);
	const [red, green, blue] = toRgb(fill.color);
	const isVisited = new Uint8Array(width * height);
	const stack = [startY * width + startX];

	while (stack.length > 0) {
		const pixel = stack.pop() ?? 0;

		if (isVisited[pixel]) {
			continue;
		}

		// Every pixel on the stack lies beside the area. One that is not its colour is the soft edge of a line (grey
		// between the line and the paper): it takes the colour too, so no light ring stays behind, but the fill does not
		// spread from it, so it cannot leak through the line.
		const isInside = isNearColor(pixels, pixel * 4, target);

		isVisited[pixel] = 1;
		pixels[pixel * 4] = red;
		pixels[pixel * 4 + 1] = green;
		pixels[pixel * 4 + 2] = blue;
		pixels[pixel * 4 + 3] = 255;

		if (isInside) {
			pushNeighbours(stack, pixel, width, height);
		}
	}

	context.putImageData(image, 0, 0);
};

// Draws the paper and the finished steps; the live line is drawn on top by whoever shows it (drawStroke).
export const renderDrawing = (context: CanvasRenderingContext2D, steps: DrawingStep[], scale: number): void => {
	context.fillStyle = PAPER_COLOR;
	context.fillRect(0, 0, context.canvas.width, context.canvas.height);

	for (const step of steps) {
		if (step.kind === 'stroke') {
			drawStroke(context, step, scale);
		} else {
			fillArea(context, step, scale);
		}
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
