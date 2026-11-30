// MediaText is the "Tekst met beeld" block: a heading, text and buttons on one side and a picture on the other, stacked
// on a phone. Such as Amelia introducing herself at the top of her page, who she is with a card of facts beside her
// portrait, or the closing call ("Kom erbij.") above the footer with a small Amelia beside it.

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import type { GalleryTint } from '@/materials/contentBlocks/Gallery/Gallery';

// The head of the text, at the top of the text column.
export type MediaTextHeading = {
	// A word above the title, usually the word from the menu: 'Amelia'. Defaults to none.
	label?: string;
	// One short sentence with a full stop: 'Kom erbij.'.
	title: string;
	// One or two sentences under the title, in larger type. Defaults to none.
	intro?: string;
};

export type MediaTextProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The head of the text (see MediaTextHeading).
	heading: MediaTextHeading;
	// The heading level of the title: 1 when the block opens the page (the Amelia page), so its title is the page's only
	// <h1> and its picture loads at once; 2 for a section lower on a page. The page sets it from the block's place
	// (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// Running text under the intro, as HTML: paragraphs, bold and links. Defaults to none.
	text?: string;
	// Facts under the text, each a label with what it says, on a card. Defaults to none.
	items?: Fact[];
	// The buttons at the bottom of the text, the main one first. Buttons without a variant are 'primary'. Defaults to
	// none.
	actions?: Action[];
	// The picture beside the text. Defaults to none.
	media?: MediaProps;
	// How large the picture is: 'large' takes half of the row and stacks under the text on a smaller screen; 'small'
	// shows it at its own size in a quarter of the row, and only from the desktop width up, because a smaller screen has
	// no room beside the text. Defaults to 'large'.
	mediaSize?: 'large' | 'small';
	// For a cut-out drawing (a picture with a see-through background) in a large frame: the soft colour behind it. The
	// drawing is then shown whole, standing at the bottom of the frame. Leave it out for a photo, which fills the frame.
	mediaTint?: GalleryTint;
	// Puts the picture before the text: on the left from the desktop width up, and above the text on a smaller screen.
	// Defaults to false.
	isReversed?: boolean;
};

// A large picture spans the row on a phone and a tablet and takes half of it on a computer: square, wide, then 4 by 3.
const PICTURE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 616,
};
const PICTURE_RATIO: Responsive<MediaRatio> = {
	default: '1by1',
	tablet: '16by10',
	desktop: '4by3',
};

const MediaText = ({
	colorset = 'light',
	heading,
	level = 2,
	text,
	items = [],
	actions = [],
	media,
	mediaSize = 'large',
	mediaTint,
	isReversed = false,
}: MediaTextProps) => {
	const isSmall = mediaSize === 'small';
	// The picture keeps to the right edge of the row; reversed, the text does.
	const mediaOffset = isSmall ? 9 : 6;

	return (
		<Section
			element={level === 1 ? 'header' : 'section'}
			colorset={colorset}
			size={level === 1 ? 's' : 'm'}
			className={classNames('media-text', isReversed && 'is-reversed')}
		>
			<Container>
				<Columns className="media-text-row">
					<Column
						span={{
							default: 12,
							tablet: 8,
							desktop: 5,
						}}
						offset={isReversed ? { desktop: 7 } : undefined}
					>
						{heading.label && (
							<p className="media-text-label">{heading.label}</p>
						)}
						<Title
							value={heading.title}
							size={1}
							element={`h${level}`}
						/>
						{heading.intro && (
							<Content
								value={heading.intro}
								size="large"
								className="media-text-intro"
							/>
						)}
						{text && (
							<Content
								value={text}
								size="standard"
								className="media-text-text"
							/>
						)}
						{items.length > 0 && (
							<FactList
								items={items}
								className="media-text-facts"
							/>
						)}
						<Actions
							actions={actions}
							className="media-text-actions"
						/>
					</Column>

					{media?.src && (
						<Column
							span={isSmall ? 3 : {
								default: 12,
								desktop: 6,
							}}
							offset={isReversed ? undefined : { desktop: mediaOffset }}
							className={classNames('media-text-media', isSmall && 'is-small')}
						>
							{isSmall ? (
								<Media
									variant="plain"
									src={media.src}
									alt={media.alt}
									// A small picture keeps its own shape inside a square of this size.
									size={296}
									ratio="1by1"
									className="media-text-small-picture"
								/>
							) : (
								<Media
									{...media}
									size={PICTURE_SIZE}
									ratio={PICTURE_RATIO}
									mode={mediaTint ? 'fit' : media.mode}
									crop={mediaTint ? '50% 100%' : media.crop}
									isEager={level === 1}
									className={classNames('media-text-picture', mediaTint && `is-${mediaTint}`)}
								/>
							)}
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default MediaText;
