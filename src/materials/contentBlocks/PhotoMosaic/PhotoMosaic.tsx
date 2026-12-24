'use client';

// 'use client' makes this component also run in the browser: which photo the viewer shows is React state.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import PhotoViewer from '@/materials/components/PhotoViewer/PhotoViewer';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type PhotoMosaicProps = {
	// The section's colour, one of the colorsets. Defaults to Plum ('dark').
	colorset?: Colorset;
	// The head of the block (see SectionHeadProps): 'Foto’s' and 'Zo ziet de stand eruit.'. Its title's size defaults to
	// 2.
	heading: SectionHeadProps;
	// The photos from Media, in order. Five show; the viewer shows all of them.
	items: MediaProps[];
	// The heading level of the block's title: 1 when the block opens the page, 2 lower on a page. The page sets it from
	// the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
};

// How many photos the block shows; the rest are in the viewer.
const SHOWN = 5;

// The large photo takes half the width from the tablet up; the small ones a quarter. A phone shows them in a row that
// scrolls.
const LARGE_SIZE: MediaSize = {
	default: 250,
	tablet: 400,
	desktop: 640,
};
const SMALL_SIZE: MediaSize = {
	default: 180,
	tablet: 200,
	desktop: 320,
};
// The shape each photo's frame has, so the browser loads a file that is sharp enough: tall on a phone, square on a
// tablet, wide on a desktop.
const LARGE_RATIO: Responsive<MediaRatio> = {
	default: '4by5',
	tablet: '1by1',
	desktop: '4by3',
};
const SMALL_RATIO: Responsive<MediaRatio> = {
	default: '2by3',
	tablet: '1by1',
	desktop: '4by3',
};

// How many of the 12 columns a photo takes from the tablet up: the large one half and a small one a quarter; with three
// photos the large one 7 and the two beside it 5.
const getPhotoSpan = (isLarge: boolean, isThree: boolean) => {
	if (isLarge) {
		return isThree ? 7 : 6;
	}

	return isThree ? 5 : 3;
};

/**
 * PhotoMosaic is the "Foto's" block: a set of photos in the colour set the editor picks, plum unless chosen. Five show,
 * one large and four small; with more, the last says how many more there are and opens every photo in the viewer
 * (PhotoViewer), as does the button "Alle 24 foto's". With three there is one large and two beside it. A photo opens
 * large in the viewer straight away. On a phone the photos scroll sideways. A consumer sets the height of a row of
 * photos from the tablet up with --photo-mosaic-row.
 */
const PhotoMosaic = ({
	colorset = 'dark',
	heading,
	items,
	level = 2,
}: PhotoMosaicProps) => {
	const [isViewerOpen, setIsViewerOpen] = useState(false);
	// The photo the viewer shows large; none for all of them in its grid.
	const [shownPhoto, setShownPhoto] = useState<number>();
	const withPhoto = items.filter((photo) => photo.src);
	const photos = withPhoto.slice(0, SHOWN);
	const moreCount = withPhoto.length - photos.length;
	// Three photos stand as one large and two beside it; five as one large and four small.
	const isThree = photos.length === 3;

	const openViewer = (photo?: number) => {
		setShownPhoto(photo);
		setIsViewerOpen(true);
	};

	return (
		<Section
			colorset={colorset}
			size="m"
			className="photo-mosaic"
		>
			<Container>
				<div className="photo-mosaic-head">
					<SectionHead
						size={2}
						{...heading}
						level={level}
					/>
					{moreCount > 0 && (
						<Button
							variant="outline"
							value={`Alle ${withPhoto.length} foto’s`}
							onClick={() => openViewer()}
						/>
					)}
				</div>

				<Columns
					scroll={{
						default: 50,
					}}
				>
					{photos.map((photo, index) => {
						const isLarge = index === 0;
						const isMore = moreCount > 0 && index === photos.length - 1;

						return (
							<Column
								// The photos have no id of their own and never change order.
								key={index}
								span={{
									default: 12,
									tablet: getPhotoSpan(isLarge, isThree),
								}}
								className={classNames('photo-mosaic-item', isLarge && 'is-large')}
							>
								<Interactive
									ariaLabel={isMore ? `Nog ${moreCount} foto’s bekijken` : `Foto ${index + 1} bekijken`}
									onClick={() => openViewer(isMore ? undefined : index)}
								>
									<Media
										{...photo}
										size={isLarge ? LARGE_SIZE : SMALL_SIZE}
										ratio={isLarge ? LARGE_RATIO : SMALL_RATIO}
									/>
									{isMore ? (
										<span
											className="photo-mosaic-more"
											aria-hidden="true"
										>
											<Title
												value={`+${moreCount}`}
												size={3}
												element="span"
											/>
											<span className="body is-small">foto’s</span>
										</span>
									) : (
										<span
											className="photo-mosaic-open"
											aria-hidden="true"
										>
											<Icon name="expand" />
										</span>
									)}
								</Interactive>
							</Column>
						);
					})}
				</Columns>
			</Container>

			<PhotoViewer
				open={isViewerOpen}
				onOpenChange={setIsViewerOpen}
				title={heading.title}
				items={withPhoto}
				value={shownPhoto}
				onValueChange={setShownPhoto}
			/>
		</Section>
	);
};

export default PhotoMosaic;
