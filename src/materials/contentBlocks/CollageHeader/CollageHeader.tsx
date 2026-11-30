// CollageHeader is the "Kop met fotocollage" block: the head of a page with the words in the middle and a collage of
// photos floating around them, as on Over DAC. The photos drift with a CSS animation that stops when the visitor asks
// for less motion.

import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';

export type CollageHeaderProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The word from the menu: 'Over DAC'.
	label?: string;
	// One sentence with a full stop: 'Gemaakt door vrijwilligers, sinds 2019.'.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// One or two sentences under the title.
	intro?: string;
	// The buttons under the intro: 'Word lid' (primary) and 'Wie wat doet' (outline).
	actions?: Action[];
	// Six photos of the community: the first three float on the left, the last three on the right. A tablet shows
	// the first two of each side, a phone three in a row above the words (the first, the second and the fourth).
	items?: MediaProps[];
	// An image that peeks up from the bottom edge under the buttons, from the tablet up: Amelia, the DAC mascot.
	mascotUrl?: string;
};

// The shape of each floating photo, by its place, as a CSS aspect ratio: the bottom photo of each side is wider.
const IMAGE_RATIOS: MediaRatio[] = ['4by3', '4by3', '16by10', '4by3', '4by3', '16by10'];

// The little stars between the photos, from the tablet up.
const SPARKLE_COUNT = 4;

// The largest a photo of the collage is drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 312,
	tablet: 264,
	desktop: 240,
};

const CollageHeader = ({
	colorset = 'white',
	label,
	title,
	level = 1,
	intro,
	actions = [],
	items = [],
	mascotUrl,
}: CollageHeaderProps) => {
	return (
		<Section
			element="header"
			colorset={colorset}
			size="s"
			className="collage-header"
		>
			<Container className="collage-header-stage">
				<div className="collage-header-photos">
					{items.slice(0, IMAGE_RATIOS.length).map((photo, index) => (
						<div
							key={photo.src ?? index}
							className="collage-header-print"
						>
							<Media
								{...photo}
								// Only the first photo goes first: fetching all of them at once would hold back the one
								// a visitor sees first. The others are in view too, so they load right after.
								isEager={index === 0}
								size={IMAGE_SIZE}
								ratio={IMAGE_RATIOS[index]}
							/>
						</div>
					))}
					{Array.from({ length: SPARKLE_COUNT }, (_, index) => (
						<Icon
							key={index}
							name="sparkle"
							className="collage-header-sparkle"
						/>
					))}
				</div>

				<Columns>
					<Column
						span={{
							default: 12,
							tablet: 8,
							desktop: 6,
						}}
						offset={{
							tablet: 2,
							desktop: 3,
						}}
						className="collage-header-text"
					>
						{label && (
							<p className="body is-caption collage-header-label">{label}</p>
						)}
						<Title
							value={title}
							size={1}
							element={`h${level}`}
						/>
						{intro && (
							<Content
								value={intro}
								size="large"
								className="collage-header-intro"
							/>
						)}
						<Actions
							actions={actions}
							className="collage-header-actions"
						/>
					</Column>
				</Columns>
			</Container>

			{mascotUrl && (
				<Media
					variant="plain"
					src={mascotUrl}
					alt=""
					size={128}
					ratio="1by1"
					className="collage-header-mascot"
				/>
			)}
		</Section>
	);
};

export default CollageHeader;
