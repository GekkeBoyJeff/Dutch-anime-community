// ShareCard is the image a shared link shows for a page, an event or a post without a photo of its own: like a poster,
// its title in coloured blocks on DAC's ink, what it is in a green block above it, the site's name in dim blocks along
// the top and the bottom, and Amelia waving and the logo as stickers, 1200 × 630. The build draws it into a PNG with
// next/og, which reads inline styles only, so no stylesheet and no Media; with <img> barred by ESLint, a picture is
// drawn as a background. So its colours are the values of theme.scss written out, its type is Geist Bold, and the
// pictures come in as addresses next/og can read.

import { SHARE_CARD_BLOCK } from '@/lib/content/fitShareCardTitle';

export type ShareCardProps = {
	// The title of the page, event or post, in its lines: each line gets a block of its own (fitShareCardTitle splits
	// it).
	titleLines: string[];
	// The size of the title's type in pixels, as large as fits (fitShareCardTitle picks it).
	titleSize: number;
	// What it is, above the title ("Con", "Meetup", "Nieuws"). Defaults to none, for a page.
	label?: string;
	// The middle of DAC's logo, without its ring of text, in ink: a data: address in the build, its path in Storybook.
	logoUrl: string;
	// Amelia, DAC's mascot, waving, as a sticker with a white edge, leaning to the right: a data: address of a PNG in the
	// build (next/og reads no WebP and turns no background), her photo in Storybook.
	mascotUrl: string;
};

// The size of a share card, the one Open Graph asks for.
export const SHARE_CARD_SIZE = {
	width: 1200,
	height: 630,
};

// theme.scss: --color-on-light, --background-dark-raised, --background-light, --primary, and colours of --metal-opal.
const INK = '#1f1620';
const RAISED = '#3a2c3c';
const CREAM = '#fbf8f1';
const YELLOW = '#f5c24a';
const LILAC = '#c9b8ff';
const PINK = '#f7d6ec';
const GREEN = '#6fd0a4';
const BLUE = '#4fb8d6';
const STICKER_EDGE = '#ffffff';
// The site's name along the edges, dimmed so it is there without competing with the title.
const DIM_TEXT = 'rgba(251, 248, 241, 0.2)';

// The blocks of the title take these colours in turn, from the first line down.
const LINE_COLOURS = [YELLOW, CREAM, LILAC, PINK];
// The title, its label and the rows along the edges lean to the left; Amelia's sticker leans the other way itself.
const LEAN = 'rotate(-3deg)';
const EDGE_ROW = ['Dutch Anime Community', 'DAC', 'Dutch Anime Community'];

const LOGO_STICKER_SIZE = 156;
const LOGO_WIDTH = 96;
const LOGO_HEIGHT = 74;
const MASCOT_SIZE = 440;

type SparkleProps = {
	// Its colour, inside the white edge.
	colour: string;
	// Where it stands on the card, in pixels from the left and the top.
	left: number;
	top: number;
	// How wide it is, in pixels.
	size: number;
};

// A four-pointed sparkle in `colour` with a white edge.
const Sparkle = ({
	colour,
	left,
	top,
	size,
}: SparkleProps) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		style={{
			position: 'absolute',
			left,
			top,
		}}
	>
		<path
			d="M12 1C13 8.5 15.5 11 23 12C15.5 13 13 15.5 12 23C11 15.5 8.5 13 1 12C8.5 11 11 8.5 12 1Z"
			fill={colour}
			stroke={STICKER_EDGE}
			strokeWidth={2.4}
			strokeLinejoin="round"
		/>
	</svg>
);

type EdgeRowProps = {
	// Where the row starts, in pixels from the card's left and top: outside the card, so its edges cut it off.
	left: number;
	top: number;
};

// A row of the site's name in dim blocks, leaning.
const EdgeRow = ({
	left,
	top,
}: EdgeRowProps) => (
	<div
		style={{
			display: 'flex',
			position: 'absolute',
			left,
			top,
			gap: 16,
			transform: LEAN,
		}}
	>
		{EDGE_ROW.map((name, index) => (
			<div
				// The row never changes order.
				key={index}
				style={{
					display: 'flex',
					padding: '8px 22px',
					borderRadius: 14,
					background: RAISED,
					color: DIM_TEXT,
					fontSize: 58,
					lineHeight: 1,
					whiteSpace: 'nowrap',
				}}
			>
				{name}
			</div>
		))}
	</div>
);

const ShareCard = ({
	titleLines,
	titleSize,
	label,
	logoUrl,
	mascotUrl,
}: ShareCardProps) => (
	<div
		style={{
			display: 'flex',
			position: 'relative',
			width: SHARE_CARD_SIZE.width,
			height: SHARE_CARD_SIZE.height,
			overflow: 'hidden',
			background: INK,
			color: INK,
			fontFamily: 'Geist',
			fontWeight: 700,
		}}
	>
		<EdgeRow
			left={-70}
			top={-24}
		/>
		<EdgeRow
			left={-150}
			top={566}
		/>

		<div
			style={{
				display: 'flex',
				position: 'absolute',
				left: 60,
				top: 13,
				height: SHARE_CARD_SIZE.height - 13,
				flexDirection: 'column',
				alignItems: 'flex-start',
				justifyContent: 'center',
				transform: LEAN,
			}}
		>
			{label && (
				<div
					style={{
						display: 'flex',
						marginBottom: 20,
						padding: '10px 16px',
						borderRadius: 10,
						background: GREEN,
						fontSize: 28,
						lineHeight: 1,
					}}
				>
					{label}
				</div>
			)}
			{titleLines.map((line, index) => (
				<div
					// The lines never change order.
					key={index}
					style={{
						display: 'flex',
						marginTop: index === 0 ? 0 : SHARE_CARD_BLOCK.gap * titleSize,
						padding: `${((SHARE_CARD_BLOCK.height - 1) / 2) * titleSize}px ${SHARE_CARD_BLOCK.padding * titleSize}px`,
						borderRadius: 0.16 * titleSize,
						background: LINE_COLOURS[index % LINE_COLOURS.length],
						fontSize: titleSize,
						lineHeight: 1,
						whiteSpace: 'nowrap',
					}}
				>
					{line}
				</div>
			))}
		</div>

		<div
			style={{
				display: 'flex',
				position: 'absolute',
				left: 776,
				top: 218,
				width: MASCOT_SIZE,
				height: MASCOT_SIZE,
				backgroundImage: `url(${mascotUrl})`,
				backgroundSize: `${MASCOT_SIZE}px ${MASCOT_SIZE}px`,
			}}
		/>
		<div
			style={{
				display: 'flex',
				position: 'absolute',
				left: 994,
				top: 54,
				width: LOGO_STICKER_SIZE,
				height: LOGO_STICKER_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
				border: `6px solid ${STICKER_EDGE}`,
				borderRadius: LOGO_STICKER_SIZE / 2,
				background: YELLOW,
			}}
		>
			<div
				style={{
					width: LOGO_WIDTH,
					height: LOGO_HEIGHT,
					backgroundImage: `url(${logoUrl})`,
					backgroundSize: `${LOGO_WIDTH}px ${LOGO_HEIGHT}px`,
				}}
			/>
		</div>
		<Sparkle
			colour={YELLOW}
			left={776}
			top={136}
			size={50}
		/>
		<Sparkle
			colour={BLUE}
			left={1122}
			top={244}
			size={32}
		/>
	</div>
);

export default ShareCard;
