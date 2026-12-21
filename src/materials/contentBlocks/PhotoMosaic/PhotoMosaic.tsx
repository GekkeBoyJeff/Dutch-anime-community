'use client';

// PhotoMosaic is the "Foto's" block: a set of photos on plum, so they stand out. Five show, one large and four small;
// with more, the last says how many more there are and opens the viewer, as does the button "Alle 24 foto's". With
// three photos there is one large and two beside it, and every photo shows. Every photo opens the viewer (PhotoViewer).
// On a phone the photos scroll sideways.

// 'use client' makes this component also run in the browser: which photo the viewer shows is React state.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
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
	// The head of the block (see SectionHeadProps): 'Foto’s' and 'Zo ziet de stand eruit.'.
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
	default: 320,
	tablet: 560,
	desktop: 640,
};
const SMALL_SIZE: MediaSize = {
	default: 320,
	tablet: 280,
	desktop: 320,
};
const RATIO: Responsive<MediaRatio> = {
	default: '4by3',
};

const PhotoMosaic = ({
	colorset = 'dark',
	heading,
	items,
	level = 2,
}: PhotoMosaicProps) => {
	const [shownPhoto, setShownPhoto] = useState<number>();
	const photos = items.filter((photo) => photo.src).slice(0, SHOWN);
	const moreCount = items.length - photos.length;

	return (
		<Section
			colorset={colorset}
			size="m"
			className="photo-mosaic"
		>
			<Container>
				<div className="photo-mosaic-head">
					<SectionHead
						{...heading}
						level={level}
					/>
					{moreCount > 0 && (
						<Button
							variant="outline"
							value={`Alle ${items.length} foto’s`}
							onClick={() => setShownPhoto(0)}
						/>
					)}
				</div>

				<ul className={classNames('photo-mosaic-grid', `has-${photos.length}`)}>
					{photos.map((photo, index) => {
						const isMore = moreCount > 0 && index === photos.length - 1;

						return (
							<li
								// The photos have no id of their own and never change order.
								key={index}
								className={classNames('photo-mosaic-item', index === 0 && 'is-large', isMore && 'is-more')}
							>
								<Interactive
									ariaLabel={isMore ? `Nog ${moreCount} foto’s bekijken` : `Foto ${index + 1} bekijken`}
									onClick={() => setShownPhoto(index)}
								>
									<Media
										{...photo}
										size={index === 0 ? LARGE_SIZE : SMALL_SIZE}
										ratio={RATIO}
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
							</li>
						);
					})}
				</ul>
			</Container>

			<PhotoViewer
				open={shownPhoto !== undefined}
				onOpenChange={(open) => {
					if (!open) {
						setShownPhoto(undefined);
					}
				}}
				items={items}
				value={shownPhoto ?? 0}
				onValueChange={setShownPhoto}
			/>
		</Section>
	);
};

export default PhotoMosaic;
