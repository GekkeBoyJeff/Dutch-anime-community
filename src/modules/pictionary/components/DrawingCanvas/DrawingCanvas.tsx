import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

import Button from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import { useDrawingCanvas } from '@/modules/pictionary/hooks/useDrawingCanvas';
import { usePinchZoom } from '@/modules/pictionary/hooks/usePinchZoom';
import { PAPER_COLOR } from '@/modules/pictionary/lib/renderDrawing';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';

export type DrawingCanvasProps = {
	// The drawing on the canvas, with every line drawn so far.
	drawing: PictionaryDrawing;
	// Called with the drawing after every change, also while a line is being drawn.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

type DrawingTool = 'pen' | 'marker' | 'eraser';

// One tool in the player's hand: its name for screen readers, its icon, and the line it draws, as a fraction of the
// canvas width.
type DrawingToolItem = {
	label: string;
	icon: IconName;
	lineWidth: number;
};

// The tools, in the order the toolbar shows them: the pen draws a line, the marker a thick one, and the eraser draws
// with the paper's colour, wider still.
const DRAWING_TOOLS: Record<DrawingTool, DrawingToolItem> = {
	pen: {
		label: 'Pen',
		icon: 'edit',
		lineWidth: 0.012,
	},
	marker: {
		label: 'Stift',
		icon: 'highlighter',
		lineWidth: 0.024,
	},
	eraser: {
		label: 'Gum',
		icon: 'eraser',
		lineWidth: 0.036,
	},
};

const TOOL_ORDER = Object.keys(DRAWING_TOOLS) as DrawingTool[];

// One colour of the pen and the marker (#rrggbb), with its name for screen readers.
type PenColor = {
	label: string;
	color: string;
};

// The colour in hand at the start.
const BLACK = '#1f1620';

// The colours, in the order the toolbar shows them.
const PEN_COLORS: PenColor[] = [
	{
		label: 'Zwart',
		color: BLACK,
	},
	{
		label: 'Roodbruin',
		color: '#a9573f',
	},
	{
		label: 'Blauw',
		color: '#3e4c8c',
	},
	{
		label: 'Groen',
		color: '#4f7a5a',
	},
	{
		label: 'Geel',
		color: '#f5c24a',
	},
];

// Points closer together than this, as a fraction of the canvas width, add nothing to a line.
const MIN_POINT_DISTANCE = 0.002;

// Where the pointer is, as fractions of the canvas width.
const getCanvasPoint = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
	const box = event.currentTarget.getBoundingClientRect();

	return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.width];
};

type DrawingToolsProps = {
	// The tool in hand.
	tool: DrawingTool;
	// The colour the pen and the marker draw with (#rrggbb).
	color: string;
	// Whether the drawing has a line to undo or clear.
	canUndo: boolean;
	// Called with the tool picked.
	onToolChange: (tool: DrawingTool) => void;
	// Called with the colour picked.
	onColorChange: (color: string) => void;
	// Takes the last line back.
	onUndo: () => void;
	// Wipes the whole drawing.
	onClear: () => void;
};

// The toolbar on the paper: the tools, the colours, undo and clear. On a phone it leaves the marker out, for room.
const DrawingTools = ({
	tool,
	color,
	canUndo,
	onToolChange,
	onColorChange,
	onUndo,
	onClear,
}: DrawingToolsProps) => (
	<div
		className="drawing-canvas-tools"
		role="toolbar"
		aria-label="Tekengereedschap"
	>
		<div className="drawing-canvas-group">
			{TOOL_ORDER.map((toolName) => (
				<Button
					key={toolName}
					variant="text"
					icon={DRAWING_TOOLS[toolName].icon}
					ariaLabel={DRAWING_TOOLS[toolName].label}
					ariaPressed={toolName === tool}
					className={toolName === 'marker' ? 'is-hidden' : undefined}
					onClick={() => onToolChange(toolName)}
				/>
			))}
		</div>
		<div className="drawing-canvas-group">
			{PEN_COLORS.map((penColor) => (
				<Interactive
					key={penColor.color}
					className="drawing-canvas-color"
					ariaLabel={penColor.label}
					ariaPressed={penColor.color === color}
					onClick={() => onColorChange(penColor.color)}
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
				variant="text"
				icon="undo"
				ariaLabel="Ongedaan maken"
				disabled={!canUndo}
				onClick={onUndo}
			/>
			<Button
				variant="text"
				icon="trash"
				ariaLabel="Alles wissen"
				disabled={!canUndo}
				onClick={onClear}
			/>
		</div>
	</div>
);

type DrawingPaperProps = {
	// The drawing on the paper, with every line drawn so far.
	drawing: PictionaryDrawing;
	// The colour of a new line (#rrggbb).
	color: string;
	// The thickness of a new line, as a fraction of the canvas width.
	lineWidth: number;
	// Called with the drawing after every change, also while a line is being drawn.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

// The paper itself: a line follows the pointer, and two fingers zoom in, with "100%" to show the whole drawing again.
const DrawingPaper = ({
	drawing,
	color,
	lineWidth,
	onDrawingChange,
}: DrawingPaperProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const size = useDrawingCanvas(canvasRef, drawing, 'fill');
	const { zoom, resetZoom, addFinger, moveFinger, removeFinger } = usePinchZoom();
	const { steps, live } = drawing;
	// The canvas's shape now, kept with the drawing so other screens show it the same.
	const aspect = size.width > 0 ? size.height / size.width : drawing.aspect;
	const isZoomed = zoom.scale > 1;
	// The canvas grows from its top-left corner and moves by fractions of its own size (see usePinchZoom.ts).
	const zoomTransform = isZoomed
		? `translate(${zoom.x * 100}%, ${zoom.y * 100}%) scale(${zoom.scale})`
		: undefined;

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

		const [x, y] = getCanvasPoint(event);

		// The canvas keeps the pointer while the line is drawn, also when it leaves the canvas.
		event.currentTarget.setPointerCapture(event.pointerId);
		onDrawingChange({
			aspect,
			steps,
			live: {
				color,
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

		const [x, y] = getCanvasPoint(event);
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

		if (wasPinching || !live) {
			return;
		}

		onDrawingChange({
			...drawing,
			steps: [...steps, live],
			live: null,
		});
	};

	return (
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
					value="100%"
					ariaLabel="Hele tekening tonen"
					onClick={resetZoom}
				/>
			)}
		</div>
	);
};

/**
 * DrawingCanvas is the paper the player draws on, on this device's screen, with a finger, a pen or the mouse; on it the
 * tools: the pen, the marker and the eraser, five colours, undo and clear. Two fingers zoom in on the paper and move
 * it, for the details; "100%" shows the whole drawing again.
 */
const DrawingCanvas = ({
	drawing,
	onDrawingChange,
}: DrawingCanvasProps) => {
	const [tool, setTool] = useState<DrawingTool>('pen');
	const [color, setColor] = useState(BLACK);
	const { steps } = drawing;

	// A colour picked while the eraser is in hand puts the pen back, so the next line shows it.
	const handleColorChange = (nextColor: string) => {
		setColor(nextColor);

		if (tool === 'eraser') {
			setTool('pen');
		}
	};

	return (
		<div className="drawing-canvas">
			<DrawingPaper
				drawing={drawing}
				color={tool === 'eraser' ? PAPER_COLOR : color}
				lineWidth={DRAWING_TOOLS[tool].lineWidth}
				onDrawingChange={onDrawingChange}
			/>
			<DrawingTools
				tool={tool}
				color={color}
				canUndo={steps.length > 0}
				onToolChange={setTool}
				onColorChange={handleColorChange}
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
