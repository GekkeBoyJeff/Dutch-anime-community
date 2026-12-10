import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

import { useDrawingCanvas } from '@/hooks/pictionary/useDrawingCanvas';
import { classNames } from '@/lib/classNames';
import { PAPER_COLOR } from '@/lib/pictionary/renderDrawing';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Menu from '@/materials/components/Menu/Menu';

// The paper the player draws on, on this device's screen, with a finger, a pen or the mouse; under it the tools: three
// thicknesses, the colour in hand (a tap opens all colours) and the three drawn with before it, the bucket to fill an
// area, the eraser, undo and clear. Two fingers zoom in on the paper and move it, for the details; "100%" shows the
// whole drawing again.

export type DrawingCanvasProps = {
	// The drawing on the canvas, with every line drawn so far.
	drawing: PictionaryDrawing;
	// Called with the drawing after every change, also while a line is being drawn.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

type DrawingTool = 'pen' | 'fill' | 'eraser';

// The line a player starts with, as a fraction of the canvas width.
const MEDIUM_LINE_WIDTH = 0.012;

// The thicknesses of a line, as fractions of the canvas width.
const LINE_WIDTHS = [
	{
		name: 'thin',
		label: 'Dunne lijn',
		value: 0.006,
	},
	{
		name: 'medium',
		label: 'Middelste lijn',
		value: MEDIUM_LINE_WIDTH,
	},
	{
		name: 'thick',
		label: 'Dikke lijn',
		value: 0.024,
	},
];

// One colour of the pen (#rrggbb), with its name for screen readers. It is also a tile of the panel (a MenuItem).
type PenColor = {
	label: string;
	color: string;
};

// Every pen colour, in rows of six as the panel shows them: skin tones, hair colours, greys, and bright colours.
const PEN_COLORS: PenColor[] = [
	{
		label: 'Huid licht',
		color: '#f7dfcc',
	},
	{
		label: 'Huid',
		color: '#efc6a5',
	},
	{
		label: 'Huid getint',
		color: '#dca57f',
	},
	{
		label: 'Huid warm',
		color: '#b97c55',
	},
	{
		label: 'Huid bruin',
		color: '#8d5a3b',
	},
	{
		label: 'Huid donker',
		color: '#5a3826',
	},
	{
		label: 'Blond',
		color: '#f3d27c',
	},
	{
		label: 'Rossig',
		color: '#c9572c',
	},
	{
		label: 'Bruin',
		color: '#a65a3a',
	},
	{
		label: 'Donkerbruin',
		color: '#4a2e22',
	},
	{
		label: 'Roze',
		color: '#e58fb0',
	},
	{
		label: 'Lichtblauw',
		color: '#9fb4d8',
	},
	{
		label: 'Zwart',
		color: '#1f1620',
	},
	{
		label: 'Donkergrijs',
		color: '#4b4450',
	},
	{
		label: 'Grijs',
		color: '#8a8490',
	},
	{
		label: 'Lichtgrijs',
		color: '#c9c5cc',
	},
	{
		label: 'Gebroken wit',
		color: '#f2eee6',
	},
	{
		label: 'Wit',
		color: '#ffffff',
	},
	{
		label: 'Rood',
		color: '#b8372e',
	},
	{
		label: 'Oranje',
		color: '#e07b39',
	},
	{
		label: 'Geel',
		color: '#f2c14e',
	},
	{
		label: 'Groen',
		color: '#4e7b5a',
	},
	{
		label: 'Blauw',
		color: '#2f5da8',
	},
	{
		label: 'Paars',
		color: '#7b5cb0',
	},
];

// The colours the tools show before anything is picked, in the order of PEN_COLORS: black in hand, then white, red
// and blue. Their number is how many colours the tools show.
const FIRST_COLORS = PEN_COLORS.filter((penColor) => ['Zwart', 'Wit', 'Rood', 'Blauw'].includes(penColor.label));

// Points closer together than this, as a fraction of the canvas width, add nothing to a line.
const MIN_POINT_DISTANCE = 0.002;

// How many times larger two fingers can make the drawing.
const MAX_ZOOM = 4;

// The part of the drawing the paper shows: how many times larger than the whole, and how far its top-left corner is
// moved, as fractions of the canvas's width and height (from 1 − scale to 0, so the drawing always covers the paper).
// Only this screen zooms: the drawing itself, the audience's screen and the saved picture always show it whole.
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
type PinchPosition = {
	x: number;
	y: number;
	distance: number;
};

// A pinch: where the two fingers started, and the zoom at that moment.
type Pinch = {
	start: PinchPosition;
	zoom: DrawingZoom;
};

// Where the first two fingers on the paper are; null with fewer than two.
const getPinchPosition = (fingers: Map<number, [number, number]>, paper: HTMLElement | null): PinchPosition | null => {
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
const getPinchZoom = (pinch: Pinch, current: PinchPosition): DrawingZoom => {
	const scale = Math.min(Math.max(pinch.zoom.scale * (current.distance / pinch.start.distance), 1), MAX_ZOOM);
	const spotX = (pinch.start.x - pinch.zoom.x) / pinch.zoom.scale;
	const spotY = (pinch.start.y - pinch.zoom.y) / pinch.zoom.scale;

	return {
		scale,
		x: Math.min(Math.max(current.x - spotX * scale, 1 - scale), 0),
		y: Math.min(Math.max(current.y - spotY * scale, 1 - scale), 0),
	};
};

// Two fingers on the paper zoom in on the drawing and move it. The canvas passes each pointer event here first:
// addFinger, moveFinger and removeFinger give true when the event belongs to a pinch, so the canvas draws nothing with
// it.
const usePinchZoom = () => {
	const [zoom, setZoom] = useState<DrawingZoom>(WHOLE_DRAWING);
	// The fingers on the paper now, by pointer, with where they are on the screen. A ref, as every movement changes it.
	const fingersRef = useRef(new Map<number, [number, number]>());
	// The pinch under way. It lasts until every finger is off, so a finger left behind does not start a line.
	const pinchRef = useRef<Pinch | null>(null);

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

type DrawingToolsProps = {
	// The tool in hand.
	tool: DrawingTool;
	// The thickness of a line, as a fraction of the canvas width.
	lineWidth: number;
	// The colours drawn with, the one in hand first.
	usedColors: PenColor[];
	// Whether the drawing has a step to undo or clear.
	canUndo: boolean;
	// Called with the tool picked.
	onToolChange: (tool: DrawingTool) => void;
	// Called with the thickness picked.
	onLineWidthChange: (lineWidth: number) => void;
	// Called with the name of the colour picked.
	onColorPick: (label: string) => void;
	// Takes the last step back.
	onUndo: () => void;
	// Wipes the whole drawing.
	onClear: () => void;
};

// The toolbar under the paper: the thicknesses, the colours, the bucket, the eraser, undo and clear.
const DrawingTools = ({
	tool,
	lineWidth,
	usedColors,
	canUndo,
	onToolChange,
	onLineWidthChange,
	onColorPick,
	onUndo,
	onClear,
}: DrawingToolsProps) => {
	const [currentColor] = usedColors;

	return (
		<div
			className="drawing-canvas-tools"
			role="toolbar"
			aria-label="Tekengereedschap"
		>
			<div className="drawing-canvas-group is-widths">
				{LINE_WIDTHS.map((width) => (
					<Interactive
						key={width.name}
						ariaLabel={width.label}
						ariaPressed={width.value === lineWidth}
						onClick={() => onLineWidthChange(width.value)}
					>
						<span className={classNames('drawing-canvas-dot', `is-${width.name}`)} />
					</Interactive>
				))}
			</div>
			<div className="drawing-canvas-group is-colors">
				<Menu
					items={PEN_COLORS}
					value={currentColor?.label}
					layout="tiles"
					onValueChange={onColorPick}
				>
					<Interactive
						className={classNames(tool !== 'eraser' && 'is-chosen')}
						ariaLabel={`Alle kleuren, nu ${currentColor?.label}`}
					>
						<span
							className="drawing-canvas-swatch"
							style={{ backgroundColor: currentColor?.color }}
						/>
					</Interactive>
				</Menu>
				{usedColors.slice(1).map((penColor) => (
					<Interactive
						key={penColor.color}
						ariaLabel={penColor.label}
						onClick={() => onColorPick(penColor.label)}
					>
						<span
							className="drawing-canvas-swatch"
							style={{ backgroundColor: penColor.color }}
						/>
					</Interactive>
				))}
			</div>
			<div className="drawing-canvas-group">
				<Button
					variant={tool === 'fill' ? 'secondary' : 'text'}
					size="small"
					icon="paint-bucket"
					ariaLabel="Emmer: een vlak vullen"
					ariaPressed={tool === 'fill'}
					onClick={() => onToolChange(tool === 'fill' ? 'pen' : 'fill')}
				/>
				<Button
					variant={tool === 'eraser' ? 'secondary' : 'text'}
					size="small"
					icon="eraser"
					ariaLabel="Gum"
					ariaPressed={tool === 'eraser'}
					onClick={() => onToolChange(tool === 'eraser' ? 'pen' : 'eraser')}
				/>
				<Button
					variant="text"
					size="small"
					icon="undo"
					ariaLabel="Ongedaan maken"
					disabled={!canUndo}
					onClick={onUndo}
				/>
				<Button
					variant="text"
					size="small"
					icon="trash"
					ariaLabel="Alles wissen"
					disabled={!canUndo}
					onClick={onClear}
				/>
			</div>
		</div>
	);
};

const DrawingCanvas = ({
	drawing,
	onDrawingChange,
}: DrawingCanvasProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const size = useDrawingCanvas(canvasRef, drawing, 'fill');
	const [tool, setTool] = useState<DrawingTool>('pen');
	const [lineWidth, setLineWidth] = useState(MEDIUM_LINE_WIDTH);
	// The colours drawn with, the one in hand first.
	const [usedColors, setUsedColors] = useState(FIRST_COLORS);
	const [currentColor] = usedColors;
	// usedColors always holds as many colours as FIRST_COLORS; the fallback is only there for TypeScript.
	const color = currentColor?.color ?? PAPER_COLOR;
	const { zoom, resetZoom, addFinger, moveFinger, removeFinger } = usePinchZoom();
	const { steps, live } = drawing;
	// The canvas's shape now, kept with the drawing so other screens show it the same.
	const aspect = size.width > 0 ? size.height / size.width : drawing.aspect;
	const isZoomed = zoom.scale > 1;
	// The canvas grows from its top-left corner and moves by fractions of its own size (see DrawingZoom).
	const zoomTransform = isZoomed
		? `translate(${zoom.x * 100}%, ${zoom.y * 100}%) scale(${zoom.scale})`
		: undefined;

	// Where the pointer is, as fractions of the canvas width.
	const getPoint = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
		const box = event.currentTarget.getBoundingClientRect();

		return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.width];
	};

	const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
		const isPinching = addFinger(event);

		// A second finger starts a pinch, and the line the first finger began is taken back.
		if (isPinching) {
			if (live) {
				onDrawingChange({
					...drawing,
					live: null,
				});
			}

			return;
		}

		// The bucket fills when the finger lifts, so the start of a pinch never fills.
		if (tool === 'fill') {
			return;
		}

		const [x, y] = getPoint(event);

		// The canvas keeps the pointer while the line is drawn, also when it leaves the canvas.
		event.currentTarget.setPointerCapture(event.pointerId);
		onDrawingChange({
			aspect,
			steps,
			live: {
				kind: 'stroke',
				color: tool === 'eraser' ? PAPER_COLOR : color,
				width: lineWidth,
				points: [x, y],
			},
		});
	};

	const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
		const isPinching = moveFinger(event);

		if (isPinching || !live) {
			return;
		}

		const [x, y] = getPoint(event);
		const lastX = live.points.at(-2) ?? x;
		const lastY = live.points.at(-1) ?? y;

		if (Math.hypot(x - lastX, y - lastY) < MIN_POINT_DISTANCE) {
			return;
		}

		onDrawingChange({
			...drawing,
			live: {
				...live,
				points: [...live.points, x, y],
			},
		});
	};

	const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
		const wasPinching = removeFinger(event);

		if (wasPinching) {
			return;
		}

		// A touch the browser cancelled fills nothing, nor does a finger lifted outside the paper.
		if (tool === 'fill') {
			const paper = event.currentTarget.parentElement?.getBoundingClientRect();
			const isOnPaper = paper !== undefined && event.clientX >= paper.left && event.clientX <= paper.right
				&& event.clientY >= paper.top && event.clientY <= paper.bottom;
			const [x, y] = getPoint(event);

			if (event.type === 'pointerup' && isOnPaper) {
				onDrawingChange({
					aspect,
					steps: [...steps, {
						kind: 'fill',
						color,
						x,
						y,
					}],
					live: null,
				});
			}

			return;
		}

		if (!live) {
			return;
		}

		onDrawingChange({
			...drawing,
			steps: [...steps, live],
			live: null,
		});
	};

	// Takes the colour with this name in hand: it goes first among the colours shown, the oldest drops off. The eraser
	// puts the pen back.
	const handleColorPick = (label: string) => {
		const picked = PEN_COLORS.find((penColor) => penColor.label === label);

		if (!picked) {
			return;
		}

		setUsedColors((colors) => [picked, ...colors.filter((used) => used !== picked)].slice(0, FIRST_COLORS.length));
		setTool(tool === 'eraser' ? 'pen' : tool);
	};

	return (
		<div className="drawing-canvas">
			<div className="drawing-canvas-paper">
				<canvas
					ref={canvasRef}
					className="drawing-canvas-sheet"
					style={{
						inlineSize: size.width,
						blockSize: size.height,
						transform: zoomTransform,
					}}
					aria-label="Tekenvel"
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
				/>
				{isZoomed && (
					<Button
						variant="secondary"
						size="small"
						value="100%"
						ariaLabel="Hele tekening tonen"
						onClick={resetZoom}
					/>
				)}
			</div>
			<DrawingTools
				tool={tool}
				lineWidth={lineWidth}
				usedColors={usedColors}
				canUndo={steps.length > 0}
				onToolChange={setTool}
				onLineWidthChange={setLineWidth}
				onColorPick={handleColorPick}
				onUndo={() => onDrawingChange({
					...drawing,
					steps: steps.slice(0, -1),
				})}
				onClear={() => onDrawingChange({
					...drawing,
					steps: [],
				})}
			/>
		</div>
	);
};

export default DrawingCanvas;
