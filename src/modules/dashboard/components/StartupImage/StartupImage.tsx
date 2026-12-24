import { GOLD_LINE_DRAWINGS } from '@/materials/basics/GoldLines/GoldLines';

export type StartupImageProps = {
	// The size of the screen in CSS pixels; a screen with more pixels draws everything that many times larger.
	width: number;
	height: number;
	// How many real pixels one CSS pixel is. Defaults to 1.
	density?: number;
	// Amelia, as SplashStage shows her: a data: address of a PNG in the build (next/og reads no WebP), her photo in Storybook.
	mascotUrl: string;
	// DAC's logo, the one of the dashboard's top bar: a data: address in the build, its path in Storybook.
	logoUrl: string;
};

// theme.scss: --splash-background, --tint-yellow, --control, --metal-gold-text-on-light, --color-on-light and the large
// shadow of --shadow-xlarge; SplashStage.scss: the white glow behind Amelia.
const BACKGROUND = 'radial-gradient(75% 52% at 50% 44%, #fff9ea 0%, #faf0d2 52%, #f4e4bd 100%)';
const BUTTER = '#faf0d2';
const LIGHT = 'rgba(255, 255, 255, 0.95)';
const WHITE = '#ffffff';
const GOLD = '#8a6410';
const INK = '#1f1620';
const SHADOW = 'rgba(31, 22, 32, 0.45)';

// The sizes of SplashStage.scss and SplashScreen.scss, in CSS pixels.
const CIRCLE = 220;
const MASCOT = 272;
// Where Amelia stands: how far her middle is right of the circle's, and how far she goes on below its edge.
const MASCOT_SHIFT = 13;
const MASCOT_DEPTH = 28;
// The room around the circle she may stick out into, above it and beside it.
const WINDOW_TOP = 96;
const WINDOW_SIDE = 48;
const GLOW = 380;
// The logo is wider than it is high; the row it stands in is as high as the square it has on the page.
const LOGO_WIDTH = 40;
const LOGO_HEIGHT = 31;
const BRAND_HEIGHT = 40;
const FOOT = 64;
const BRAND = 236;

// How high above the bottom of the screen the middle of the scene stands, as in SplashStage.scss. An iPhone starts the page
// below its status bar but this picture at the very top, so on a tall screen the place may not depend on the height.
const getMiddleAboveBottom = (width: number, height: number) => (width / height <= 0.52 ? width * 1.21 : height * 0.56);

// The outline Amelia is seen through: everything above the middle of the circle, and the circle itself below it.
const buildWindowPath = (density: number) => {
	const radius = (CIRCLE / 2) * density;
	const left = WINDOW_SIDE * density;
	const middle = WINDOW_TOP * density + radius;

	return `M 0 0 H ${2 * (left + radius)} V ${middle} H ${left + 2 * radius} A ${radius} ${radius} 0 0 1 ${left} ${middle} H 0 Z`;
};

/**
 * StartupImage is what an iPhone shows the moment the installed app opens: the first picture of SplashScreen, which
 * takes over from it without a jump, so both have the same places and sizes. The build draws it with next/og, which
 * reads inline styles only, so no stylesheet and no Media: the colours are the values of theme.scss written out, and a
 * picture is drawn as a background, from an address next/og can read.
 */
const StartupImage = ({
	width,
	height,
	density = 1,
	mascotUrl,
	logoUrl,
}: StartupImageProps) => {
	const { width: linesWidth, height: linesHeight, raysPath, rings } = GOLD_LINE_DRAWINGS.splash;
	const centerX = (width * density) / 2;
	const centerY = (height - getMiddleAboveBottom(width, height)) * density;

	return (
		<div
			style={{
				display: 'flex',
				position: 'relative',
				width: width * density,
				height: height * density,
				overflow: 'hidden',
				background: BACKGROUND,
				color: INK,
				fontFamily: 'Geist',
				fontWeight: 700,
			}}
		>
			<div
				style={{
					display: 'flex',
					position: 'absolute',
					left: centerX - (GLOW * density) / 2,
					top: centerY - (GLOW * density) / 2,
					width: GLOW * density,
					height: GLOW * density,
					background: `radial-gradient(circle, ${LIGHT}, rgba(255, 255, 255, 0) 70%)`,
				}}
			/>
			<svg
				width={linesWidth * density}
				height={linesHeight * density}
				viewBox={`${linesWidth / -2} ${linesHeight / -2} ${linesWidth} ${linesHeight}`}
				style={{
					position: 'absolute',
					left: centerX - (linesWidth * density) / 2,
					top: centerY - (linesHeight * density) / 2,
				}}
			>
				<path
					d={raysPath}
					fill="none"
					stroke={GOLD}
					strokeOpacity={0.13}
				/>
				{rings.map((radius, index) => (
					<circle
						key={radius}
						r={radius}
						fill="none"
						stroke={GOLD}
						strokeOpacity={0.15}
						strokeDasharray={index % 2 === 1 ? '2 7' : undefined}
					/>
				))}
			</svg>
			<div
				style={{
					display: 'flex',
					position: 'absolute',
					left: centerX - (CIRCLE * density) / 2,
					top: centerY - (CIRCLE * density) / 2,
					width: CIRCLE * density,
					height: CIRCLE * density,
					borderRadius: CIRCLE * density,
					background: `radial-gradient(circle at 50% 38%, ${WHITE}, ${WHITE} 62%, ${BUTTER})`,
					boxShadow: [
						`0 0 0 ${density}px ${GOLD}`,
						`0 0 0 ${10 * density}px rgba(255, 255, 255, 0.5)`,
						`0 ${40 * density}px ${80 * density}px ${-30 * density}px ${SHADOW}`,
					].join(', '),
				}}
			/>
			<div
				style={{
					display: 'flex',
					position: 'absolute',
					left: centerX - (CIRCLE / 2 + WINDOW_SIDE) * density,
					top: centerY - (CIRCLE / 2 + WINDOW_TOP) * density,
					width: (CIRCLE + 2 * WINDOW_SIDE) * density,
					height: (CIRCLE + WINDOW_TOP) * density,
					clipPath: `path('${buildWindowPath(density)}')`,
				}}
			>
				<div
					style={{
						display: 'flex',
						position: 'absolute',
						left: (CIRCLE / 2 + WINDOW_SIDE + MASCOT_SHIFT - MASCOT / 2) * density,
						top: (CIRCLE + WINDOW_TOP + MASCOT_DEPTH - MASCOT) * density,
						width: MASCOT * density,
						height: MASCOT * density,
						backgroundImage: `url(${mascotUrl})`,
						backgroundSize: '100% 100%',
					}}
				/>
			</div>
			<div
				style={{
					display: 'flex',
					position: 'absolute',
					left: centerX - (BRAND * density) / 2,
					bottom: FOOT * density,
					width: BRAND * density,
					height: BRAND_HEIGHT * density,
					alignItems: 'center',
					gap: 8 * density,
					fontSize: 16 * density,
					letterSpacing: -0.08 * density,
				}}
			>
				<div
					style={{
						display: 'flex',
						width: LOGO_WIDTH * density,
						height: LOGO_HEIGHT * density,
						backgroundImage: `url(${logoUrl})`,
						backgroundSize: `${LOGO_WIDTH * density}px ${LOGO_HEIGHT * density}px`,
					}}
				/>
				Dutch Anime Community
			</div>
		</div>
	);
};

export default StartupImage;
