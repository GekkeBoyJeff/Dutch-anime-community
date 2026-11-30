// MediaGrid is the "Beelden met tekst" block: a head above photos in a row of four, each with a title and a sentence
// under it, and notes under the photos when there are any. Such as what DAC brings to a con ("Voor cons en partners")
// or what a donation pays for (Steun DAC). A phone swipes through the photos, a tablet shows two to a row.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One photo with its title and text.
export type MediaGridItem = {
	// The photo. It is cropped to the same shape as the others. Defaults to none.
	media?: MediaProps;
	// What shows when there is no photo (see PhotoPlaceholder): a TV for something online. Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// What it is: 'Een DAC-stand'.
	title: string;
	// One or two sentences on it. Defaults to none.
	text?: string;
};

// A note under the photos, such as how much the team gets.
export type MediaGridNote = {
	// A short figure in front of the note: '€0'. Leave it out to show the icon instead.
	figure?: string;
	// An icon in front of the note, when it has no figure.
	icon?: IconName;
	// The note in a few words: 'Voor het team'.
	title: string;
	// One or two sentences. Defaults to none.
	text?: string;
};

export type MediaGridProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head above the photos (see SectionHeadProps): a word above the title, one sentence with a full stop and an
	// intro. Defaults to none.
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The photos, four in a row on a desktop. Defaults to none.
	items?: MediaGridItem[];
	// The notes under the photos, two in a row from the tablet up. Defaults to none.
	notes?: MediaGridNote[];
};

// The largest a photo is drawn: a column of the grid, measured on the site.
const IMAGE_SIZE: MediaSize = {
	default: 544,
	tablet: 576,
	desktop: 296,
};

const MediaGrid = ({
	colorset = 'white',
	heading,
	level = 2,
	items = [],
	notes = [],
}: MediaGridProps) => {
	return (
		<Section
			colorset={colorset}
			className="media-grid"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
						className="media-grid-head"
					/>
				)}

				<Columns
					scroll={{
						default: 77,
					}}
					className="media-grid-items"
				>
					{items.map((item) => (
						<Column
							key={item.title}
							span={{
								default: 12,
								tablet: 6,
								desktop: 3,
							}}
						>
							{item.media?.src ? (
								<Media
									{...item.media}
									size={IMAGE_SIZE}
									ratio="4by3"
								/>
							) : (
								<PhotoPlaceholder
									name={item.placeholder}
									size={IMAGE_SIZE}
									ratio="4by3"
								/>
							)}
							<Title
								value={item.title}
								size={4}
								element="h3"
								className="media-grid-title"
							/>
							{item.text && (
								<Content
									value={item.text}
									size="small"
									className="media-grid-text"
								/>
							)}
						</Column>
					))}
				</Columns>

				{notes.length > 0 && (
					<Columns className="media-grid-notes">
						{notes.map((note) => (
							<Column
								key={note.title}
								span={{
									default: 12,
									tablet: 6,
								}}
								className="media-grid-note"
							>
								{note.figure && (
									<span className="media-grid-note-figure">{note.figure}</span>
								)}
								{!note.figure && note.icon && (
									<span className="media-grid-note-icon">
										<Icon name={note.icon} />
									</span>
								)}
								<div>
									<Title
										value={note.title}
										size={4}
										element="h3"
									/>
									{note.text && (
										<p className="media-grid-note-text">{note.text}</p>
									)}
								</div>
							</Column>
						))}
					</Columns>
				)}
			</Container>
		</Section>
	);
};

export default MediaGrid;
