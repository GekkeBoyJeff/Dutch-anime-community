// GoldLines is the drawing of thin gold lines behind a member card or a photo: rays from the middle, rings around it,
// every second one dotted, and a few small stars. Behind a member card it is large and moves softly all the time;
// behind a print it is small and stands still. It stands in the middle of the nearest positioned element, behind what
// that holds, so that element, or one around it, needs `isolation: isolate`. A screen reader skips it.

import { classNames } from '@/lib/classNames';

// What the lines stand behind: a member card, or a photo drawn as a print.
export type GoldLinesVariant = 'card' | 'print';

export type GoldLinesProps = {
	// What the lines stand behind (see GoldLinesVariant). The card's lines have one size at every width; the print's are
	// as wide as what holds them, unless whoever places them sets an inline-size on the root class. Defaults to 'card'.
	variant?: GoldLinesVariant;
};

// A drawing, measured from its middle.
type LineDrawing = {
	width: number;
	height: number;
	// The rays as one line.
	raysPath: string;
	// How far each ring stands from the middle.
	rings: number[];
	// Where each star stands, and how large it is beside STAR_PATH.
	stars: { x: number; y: number; scale: number }[];
};

// A star with four points, 16 wide. It is drawn in a group that puts it in its place: the stylesheet moves the star with
// `transform`, which would otherwise take the place of its position.
const STAR_PATH = 'M0 -8C0.96 -0.96 0.96 -0.96 8 0C0.96 0.96 0.96 0.96 0 8C-0.96 0.96 -0.96 0.96 -8 0C-0.96 -0.96 -0.96 -0.96 0 -8Z';

// Every ray as one line, `step` degrees apart, each from `from` to `to` from the middle.
const buildRaysPath = (step: number, from: number, to: number): string => {
	let path = '';

	for (let degrees = 0; degrees < 360; degrees += step) {
		const angle = degrees * Math.PI / 180;
		const x = Math.cos(angle);
		const y = Math.sin(angle);

		path += `M${(x * from).toFixed(1)} ${(y * from).toFixed(1)}L${(x * to).toFixed(1)} ${(y * to).toFixed(1)}`;
	}

	return path;
};

const DRAWINGS: Record<GoldLinesVariant, LineDrawing> = {
	card: {
		width: 1600,
		height: 1000,
		raysPath: buildRaysPath(6, 250, 1100),
		rings: [300, 352, 430, 540],
		stars: [
			{
				x: -430,
				y: -250,
				scale: 1.75,
			},
			{
				x: 470,
				y: -210,
				scale: 1.25,
			},
			{
				x: -610,
				y: 120,
				scale: 1.125,
			},
			{
				x: 560,
				y: 170,
				scale: 2,
			},
			{
				x: -250,
				y: 330,
				scale: 1,
			},
			{
				x: 300,
				y: -330,
				scale: 0.875,
			},
		],
	},
	print: {
		width: 420,
		height: 420,
		raysPath: buildRaysPath(8, 60, 260),
		rings: [76, 104, 140, 186],
		stars: [
			{
				x: -150,
				y: -70,
				scale: 1,
			},
			{
				x: -60,
				y: -150,
				scale: 0.75,
			},
			{
				x: 120,
				y: -120,
				scale: 0.625,
			},
		],
	},
};

const GoldLines = ({ variant = 'card' }: GoldLinesProps) => {
	const { width, height, raysPath, rings, stars } = DRAWINGS[variant];

	return (
		<svg
			className={classNames('gold-lines', `is-${variant}`)}
			viewBox={`${width / -2} ${height / -2} ${width} ${height}`}
			aria-hidden="true"
		>
			<path
				className="gold-lines-rays"
				d={raysPath}
			/>
			{rings.map((radius, index) => (
				<circle
					key={radius}
					className={classNames('gold-lines-ring', index % 2 === 1 && 'is-dotted')}
					r={radius}
				/>
			))}
			{stars.map(({ x, y, scale }) => (
				<g
					key={`${x}-${y}`}
					transform={`translate(${x} ${y}) scale(${scale})`}
				>
					<path
						className="gold-lines-star"
						d={STAR_PATH}
					/>
				</g>
			))}
		</svg>
	);
};

export default GoldLines;
