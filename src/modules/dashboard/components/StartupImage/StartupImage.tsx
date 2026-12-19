// StartupImage is what an iPhone shows the moment the installed app opens: the first picture of SplashScreen, which takes
// over from it without a jump, so both have the same places and sizes. The build draws it with next/og, which reads
// inline styles only, so no stylesheet and no Media: the colours are the values of theme.scss written out, and a picture
// is drawn as a background, from an address next/og can read.

import { GOLD_LINE_DRAWINGS } from '@/materials/basics/GoldLines/GoldLines';

export type StartupImageProps = {
	// The size of the screen in CSS pixels; a screen with more pixels draws everything that many times larger.
	width: number;
	height: number;
	// How many real pixels one CSS pixel is. Defaults to 1.
	density?: number;
	// Amelia, as SplashStage shows her, fading out at the bottom: a data: address of a PNG in the build (next/og reads no
	// WebP), her photo in Storybook.
	mascotUrl: string;
	// DAC's logo: a data: address in the build, its path in Storybook.
	logoUrl: string;
};

// theme.scss: --splash-background, --tint-yellow, --rank-stand-staff-stage-light, --control, --metal-gold-text-on-light,
// --color-on-light and the large shadow of --shadow-xlarge.
const BACKGROUND = 'radial-gradient(75% 52% at 50% 44%, #fff9ea 0%, #faf0d2 52%, #f4e4bd 100%)';
const BUTTER = '#faf0d2';
const LIGHT = 'rgba(255, 253, 240, 0.95)';
const WHITE = '#ffffff';
const GOLD = '#8a6410';
const INK = '#1f1620';
const SHADOW = 'rgba(20, 12, 20, 0.45)';

// The sizes of SplashStage.scss and SplashScreen.scss, in CSS pixels.
const CIRCLE = 220;
const MASCOT = 250;
const GLOW = 380;
const LOGO = 40;
const FOOT = 64;
const BRAND = 236;
// How far down the middle of the scene stands.
const MIDDLE = 0.44;

const StartupImage = ({
	width,
	height,
	density = 1,
	mascotUrl,
	logoUrl,
}: StartupImageProps) => {
	const { width: linesWidth, height: linesHeight, raysPath, rings } = GOLD_LINE_DRAWINGS.splash;
	const centerX = (width * density) / 2;
	const centerY = height * density * MIDDLE;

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
					background: `radial-gradient(circle, ${LIGHT}, rgba(255, 253, 240, 0) 70%)`,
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
					left: centerX - (MASCOT * density) / 2,
					top: centerY - 134 * density,
					width: MASCOT * density,
					height: MASCOT * density,
					backgroundImage: `url(${mascotUrl})`,
					backgroundSize: '100% 100%',
				}}
			/>
			<div
				style={{
					display: 'flex',
					position: 'absolute',
					left: centerX - (BRAND * density) / 2,
					bottom: FOOT * density,
					width: BRAND * density,
					alignItems: 'center',
					gap: 8 * density,
					fontSize: 16 * density,
					letterSpacing: -0.08 * density,
				}}
			>
				<div
					style={{
						display: 'flex',
						width: LOGO * density,
						height: LOGO * density,
						backgroundImage: `url(${logoUrl})`,
						backgroundSize: '100% 100%',
					}}
				/>
				Dutch Anime Community
			</div>
		</div>
	);
};

export default StartupImage;
