'use client';

import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';

import { PAPER_COLOR } from './renderDrawing';
import type { PictionaryDrawing } from './renderDrawing';
import { useDrawingCanvas } from './useDrawingCanvas';

// The paper the player draws on, on this device's screen, with a finger, a pen or the mouse; under it the tools: three
// thicknesses, the pen colours (the first four on a phone), the bucket to fill an area, the eraser, undo and clear.

export type DrawingCanvasProps = {
	drawing: PictionaryDrawing;
	// Called with the drawing after every change, also while a line is being drawn.
	onDrawingChange: (drawing: PictionaryDrawing) => void;
};

type DrawingTool = 'pen' | 'fill' | 'eraser';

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
		value: 0.012,
	},
	{
		name: 'thick',
		label: 'Dikke lijn',
		value: 0.024,
	},
];

// The pen colours; a phone shows the first PHONE_COLOR_COUNT.
const PEN_COLORS = [
	{
		label: 'Zwart',
		value: '#1f1620',
	},
	{
		label: 'Wit',
		value: '#ffffff',
	},
	{
		label: 'Rood',
		value: '#b8372e',
	},
	{
		label: 'Blauw',
		value: '#2f5da8',
	},
	{
		label: 'Geel',
		value: '#f2c14e',
	},
	{
		label: 'Groen',
		value: '#4e7b5a',
	},
	{
		label: 'Oranje',
		value: '#e07b39',
	},
	{
		label: 'Paars',
		value: '#7b5cb0',
	},
	{
		label: 'Roze',
		value: '#e58fb0',
	},
	{
		label: 'Bruin',
		value: '#a65a3a',
	},
];
const PHONE_COLOR_COUNT = 4;

// Points closer together than this, as a fraction of the canvas width, add nothing to a line.
const MIN_POINT_DISTANCE = 0.002;

const DrawingCanvas = ({
	drawing,
	onDrawingChange,
}: DrawingCanvasProps) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const size = useDrawingCanvas(canvasRef, drawing, 'fill');
	const [tool, setTool] = useState<DrawingTool>('pen');
	const [lineWidth, setLineWidth] = useState(LINE_WIDTHS[1]?.value ?? 0);
	const [color, setColor] = useState(PEN_COLORS[0]?.value ?? PAPER_COLOR);
	const { steps, live } = drawing;

	// Where the pointer is, as fractions of the canvas width.
	const getPoint = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
		const box = event.currentTarget.getBoundingClientRect();

		return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.width];
	};

	// The canvas's shape now, kept with the drawing so other screens show it the same.
	const aspect = size.width > 0 ? size.height / size.width : drawing.aspect;

	const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
		const [x, y] = getPoint(event);

		if (tool === 'fill') {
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
			return;
		}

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
		if (!live) {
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

	const handlePointerUp = () => {
		if (!live) {
			return;
		}

		onDrawingChange({
			...drawing,
			steps: [...steps, live],
			live: null,
		});
	};

	const handleColorPick = (value: string) => {
		setColor(value);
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
					}}
					aria-label="Tekenvel"
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
				/>
			</div>
			<div
				className="drawing-canvas-tools"
				role="toolbar"
				aria-label="Tekengereedschap"
			>
				<div className="drawing-canvas-group">
					{LINE_WIDTHS.map((width) => (
						<Interactive
							key={width.name}
							className={classNames('drawing-canvas-width', `is-${width.name}`)}
							ariaLabel={width.label}
							ariaPressed={width.value === lineWidth}
							onClick={() => setLineWidth(width.value)}
						>
							<span className="drawing-canvas-dot" />
						</Interactive>
					))}
				</div>
				<div className="drawing-canvas-group">
					{PEN_COLORS.map((penColor, index) => (
						<Interactive
							key={penColor.value}
							className={classNames('drawing-canvas-color', index >= PHONE_COLOR_COUNT && 'is-hidden')}
							ariaLabel={penColor.label}
							ariaPressed={penColor.value === color && tool !== 'eraser'}
							onClick={() => handleColorPick(penColor.value)}
						>
							<span
								className="drawing-canvas-swatch"
								style={{ backgroundColor: penColor.value }}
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
						onClick={() => setTool(tool === 'fill' ? 'pen' : 'fill')}
					/>
					<Button
						variant={tool === 'eraser' ? 'secondary' : 'text'}
						size="small"
						icon="eraser"
						ariaLabel="Gum"
						ariaPressed={tool === 'eraser'}
						onClick={() => setTool(tool === 'eraser' ? 'pen' : 'eraser')}
					/>
					<Button
						variant="text"
						size="small"
						icon="undo"
						ariaLabel="Ongedaan maken"
						disabled={steps.length === 0}
						onClick={() => onDrawingChange({
							...drawing,
							steps: steps.slice(0, -1),
						})}
					/>
					<Button
						variant="text"
						size="small"
						icon="trash"
						ariaLabel="Alles wissen"
						disabled={steps.length === 0}
						onClick={() => onDrawingChange({
							...drawing,
							steps: [],
						})}
					/>
				</div>
			</div>
		</div>
	);
};

export default DrawingCanvas;
