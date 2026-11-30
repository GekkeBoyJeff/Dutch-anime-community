// Gallery is the "Galerij" block of the Amelia page: drawings of Amelia, the DAC mascot, made by members, each on a
// soft colour with a line under it.

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The soft colour behind a drawing with a see-through background.
export type GalleryTint = 'blue' | 'purple' | 'orange' | 'green';

// One drawing in the gallery.
export type GalleryItem = {
	// The drawing. It is shown whole, standing at the bottom of its frame.
	media: MediaProps;
	// The colour of the frame behind it. Defaults to purple.
	tint?: GalleryTint;
	// A line under it: what it shows, or where it is used: 'Het portret op de stand'.
	caption?: string;
};

export type GalleryProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The head of the section (see SectionHeadProps): a word above the title, one sentence with a full stop ('Amelia,
	// zoals je haar ziet.') and an intro beside it, such as where to share your own drawing.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The drawings, three in a row from a tablet up and a row to swipe through on a phone.
	items?: GalleryItem[];
};

// The largest a picture is drawn, measured on the site: tall on a phone and a tablet, square on a computer.
const PICTURE_SIZE: MediaSize = {
	default: 520,
	tablet: 384,
	desktop: 400,
};
const PICTURE_RATIO: Responsive<MediaRatio> = {
	default: '4by5',
	desktop: '1by1',
};

const Gallery = ({
	colorset = 'light',
	heading,
	level = 2,
	items = [],
}: GalleryProps) => {
	return (
		<Section
			colorset={colorset}
			className="gallery"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="gallery-head"
				/>

				<Columns
					scroll={{
						default: 74,
					}}
				>
					{items.map((item) => (
						<Column
							key={item.media.src}
							span={{
								default: 12,
								tablet: 4,
							}}
						>
							<Media
								{...item.media}
								mode="fit"
								crop="50% 100%"
								caption={item.caption}
								size={PICTURE_SIZE}
								ratio={PICTURE_RATIO}
								className={classNames('gallery-picture', `is-${item.tint ?? 'purple'}`)}
							/>
						</Column>
					))}
				</Columns>
			</Container>
		</Section>
	);
};

export default Gallery;
