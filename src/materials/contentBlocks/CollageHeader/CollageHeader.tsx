// CollageHeader is the "Kop met fotocollage" block: the head of a page with the words in the middle and a collage of
// photos floating around them, as on Over DAC; a photo with a title is a square print with a caption under it, as the faces
// of the team on Het team (TeamCollageHeader). The photos drift with a CSS animation that stops when the visitor asks
// for less motion.

import { classNames } from '@/lib/classNames';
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

// One photo of the collage.
export type CollageHeaderPhoto = MediaProps & {
	// The bold word under a square photo: the first name of the person on it, 'Yuki'. Defaults to none: the photo keeps
	// the shape of its place and has nothing under it.
	title?: string;
	// The words beside the title, from the tablet up: their role, 'Oyabun'. Defaults to none.
	detail?: string;
};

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
	// Six photos of the community, or of the people of the team with their name under each: the first three float on
	// the left, the last three on the right. A tablet shows the first two of each side, a phone three in a row above
	// the words (the first, the second and the fourth). Defaults to none.
	items?: CollageHeaderPhoto[];
	// An image that peeks up from the bottom edge under the buttons, from the tablet up: Amelia, the DAC mascot.
	mascotUrl?: string;
};

// The shape of each floating photo, by its place, as a CSS aspect ratio: the bottom photo of each side is wider.
const IMAGE_RATIOS: MediaRatio[] = ['4by3', '4by3', '16by10', '4by3', '4by3', '16by10'];

// The little stars between the photos, from the tablet up.
const SPARKLE_COUNT = 4;

// The largest a photo of the collage is drawn, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 286,
	tablet: 241,
	desktop: 221,
};

// The largest a square photo with a title is drawn.
const SQUARE_IMAGE_SIZE: MediaSize = {
	default: 96,
	tablet: 116,
	desktop: 176,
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
			<Container>
				<div className="collage-header-photos">
					{items.slice(0, IMAGE_RATIOS.length).map(({ title, detail, ...media }, index) => (
						<div
							key={media.src ?? index}
							className={classNames('collage-header-print', title && 'has-title')}
						>
							<Media
								{...media}
								// Only the first photo goes first: fetching all of them at once would hold back the one
								// a visitor sees first. The others are in view too, so they load right after.
								isEager={index === 0}
								size={title ? SQUARE_IMAGE_SIZE : IMAGE_SIZE}
								ratio={title ? '1by1' : IMAGE_RATIOS[index]}
							/>
							{title && (
								<p className="collage-header-caption">
									<span className="body is-small collage-header-name">{title}</span>
									{detail && (
										<span className="body is-caption collage-header-detail">{detail}</span>
									)}
								</p>
							)}
						</div>
					))}
					{Array.from({ length: SPARKLE_COUNT }, (_, index) => (
						<Icon
							key={index}
							name="sparkle"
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
							/>
						)}
						<Actions actions={actions} />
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
				/>
			)}
		</Section>
	);
};

export default CollageHeader;
