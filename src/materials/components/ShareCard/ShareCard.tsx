// ShareCard is the image a shared link shows for a page, an event or a post without a photo of its own: its title in
// large type on DAC's plum, what it is above it, the logo and the site's name below, and Amelia waving at the side,
// 1200 × 630. The build draws it into a PNG with next/og, which reads inline styles only and draws a picture only as a
// background: no stylesheet, no Media, no <img>. So its colours are the values of theme.scss written out, its type is
// next/og's own Geist (the site's typeface), and the two pictures come in as addresses next/og can read.

import { SITE_NAME } from '@/lib/buildSiteUrl';

export type ShareCardProps = {
	// The title of the page, event or post.
	title: string;
	// What it is, above the title ("Meetup", "Nieuws"). Defaults to none, for a page.
	label?: string;
	// The white DAC logo: a data: address in the build, its path in Storybook.
	logoUrl: string;
	// Amelia, DAC's mascot, waving: a data: address of a PNG in the build (next/og reads no WebP), her photo in Storybook.
	mascotUrl: string;
};

// The size of a share card, the one Open Graph asks for.
export const SHARE_CARD_SIZE = {
	width: 1200,
	height: 630,
};

// theme.scss: --background-dark, --color-on-dark, --primary.
const PLUM = '#2e2130';
const CREAM = '#fbf8f1';
const YELLOW = '#f5c24a';

const LOGO_SIZE = 88;
const MASCOT_SIZE = 460;

const ShareCard = ({ title, label, logoUrl, mascotUrl }: ShareCardProps) => (
	<div
		style={{
			display: 'flex',
			position: 'relative',
			width: SHARE_CARD_SIZE.width,
			height: SHARE_CARD_SIZE.height,
			background: PLUM,
			color: CREAM,
		}}
	>
		<div
			style={{
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'space-between',
				width: SHARE_CARD_SIZE.width - MASCOT_SIZE + 40,
				padding: 80,
			}}
		>
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					gap: 24,
				}}
			>
				{label && (
					<div
						style={{
							fontSize: 32,
							color: YELLOW,
						}}
					>
						{label}
					</div>
				)}
				<div
					style={{
						fontSize: 72,
						lineHeight: 1.1,
					}}
				>
					{title}
				</div>
			</div>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: 24,
				}}
			>
				<div
					style={{
						width: LOGO_SIZE,
						height: LOGO_SIZE,
						backgroundImage: `url(${logoUrl})`,
						backgroundSize: `${LOGO_SIZE}px ${LOGO_SIZE}px`,
					}}
				/>
				<div
					style={{
						fontSize: 32,
						color: YELLOW,
					}}
				>
					{SITE_NAME}
				</div>
			</div>
		</div>
		<div
			style={{
				position: 'absolute',
				right: 0,
				bottom: 0,
				width: MASCOT_SIZE,
				height: MASCOT_SIZE,
				backgroundImage: `url(${mascotUrl})`,
				backgroundSize: `${MASCOT_SIZE}px ${MASCOT_SIZE}px`,
			}}
		/>
	</div>
);

export default ShareCard;
