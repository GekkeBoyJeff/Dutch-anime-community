'use client';

// Swiper is a row of slides you swipe, drag or step through with buttons, with a counter. A video slide opens in a
// VideoLightbox. The sliding itself comes from the Embla Carousel library.

// 'use client' makes this component also run in the browser: the current slide and the open video are React state.

import useEmblaCarousel from 'embla-carousel-react';
import { useCallback, useEffect, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import VideoLightbox from '@/materials/components/VideoLightbox/VideoLightbox';

// One slide: an image, optionally a link or a video that opens in a lightbox, with a caption.
export type SwiperSlide = {
	// The image, or the still shown before a video plays.
	imageUrl?: string;
	// What the image shows, for screen readers.
	alt?: string;
	// The heading in the caption.
	title?: string;
	// A line under the heading.
	text?: string;
	// Makes the whole slide a link. Ignored on a video slide.
	url?: string;
	// The address of a video file, which makes it a video slide.
	videoSrc?: string;
};

// The texts a screen reader reads out. Every one is optional and falls back to English.
export type SwiperTranslations = {
	// The position of a slide. Defaults to '2 of 5'.
	slideLabel?: (position: SlidePosition) => string;
	// The play button of a video slide with a title. Defaults to 'Play ' and the title: 'Play Trailer'.
	playLabel?: (title: string) => string;
	// The play button of a video slide without a title. Defaults to 'Play video'.
	playFallbackLabel?: string;
	// The word between the two numbers of the counter. Defaults to 'of'.
	counterSeparatorLabel?: string;
	// The previous button. Defaults to 'Previous'.
	prevLabel?: string;
	// The next button. Defaults to 'Next'.
	nextLabel?: string;
};

// A slide's number (from 1) and the number of slides.
export type SlidePosition = {
	// The slide's number, from 1.
	index: number;
	// How many slides there are.
	total: number;
};

export type SwiperProps = {
	// The slides.
	items?: SwiperSlide[];
	// The shape of each slide, as a CSS aspect ratio. Defaults to '16 / 9'.
	ratio?: string;
	// How round the corners are. Defaults to 'm'.
	rounded?: 's' | 'm' | 'l' | 'xl' | 'full';
	// Shows the "2 / 5" counter between the buttons. Defaults to true.
	hasCounter?: boolean;
	// Goes back to the first slide after the last. Defaults to true.
	isLooping?: boolean;
	// The name a screen reader reads for the whole carousel. Defaults to 'Swiper'.
	ariaLabel?: string;
	// The screen-reader texts, to translate them. Each one left out keeps its English default.
	translations?: SwiperTranslations;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const DEFAULT_TRANSLATIONS: Required<SwiperTranslations> = {
	slideLabel: ({ index, total }) => `${index} of ${total}`,
	playLabel: (title) => `Play ${title}`,
	playFallbackLabel: 'Play video',
	counterSeparatorLabel: 'of',
	prevLabel: 'Previous',
	nextLabel: 'Next',
};

// A slide is as wide as the swiper, at most the page's content.
const SLIDE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 1248,
};

const Swiper = ({
	items = [],
	ratio = '16 / 9',
	rounded = 'm',
	hasCounter = true,
	isLooping = true,
	ariaLabel = 'Swiper',
	translations,
	className,
}: SwiperProps) => {
	const texts = { ...DEFAULT_TRANSLATIONS, ...translations };
	// emblaRef goes on the element Embla moves; embla is its API (scroll, events), there once that element is on the page.
	const [emblaRef, embla] = useEmblaCarousel({
		loop: isLooping,
		align: 'start',
	});
	const [selected, setSelected] = useState(0);
	const [canPrev, setCanPrev] = useState(false);
	const [canNext, setCanNext] = useState(false);
	const [activeVideo, setActiveVideo] = useState<SwiperSlide | null>(null);
	const [isDragging, setIsDragging] = useState(false);

	const handleScrollPrev = useCallback(() => embla?.scrollPrev(), [embla]);
	const handleScrollNext = useCallback(() => embla?.scrollNext(), [embla]);

	// Keep the counter, the buttons and the drag cursor in step with the carousel.
	useEffect(() => {
		if (!embla) {
			return undefined;
		}

		const sync = () => {
			setSelected(embla.selectedScrollSnap());
			setCanPrev(embla.canScrollPrev());
			setCanNext(embla.canScrollNext());
		};

		const grab = () => setIsDragging(true);
		const release = () => setIsDragging(false);

		sync();
		embla.on('select', sync);
		embla.on('reInit', sync);
		embla.on('pointerDown', grab);
		embla.on('pointerUp', release);

		// React runs this when embla changes or the swiper leaves the page, so no listener is left behind.
		return () => {
			embla.off('select', sync);
			embla.off('reInit', sync);
			embla.off('pointerDown', grab);
			embla.off('pointerUp', release);
		};
	}, [embla]);

	if (items.length === 0) {
		return null;
	}

	const frameStyle = ratio ? { aspectRatio: ratio } : undefined;

	// aria-roledescription makes a screen reader say "carousel" and "slide" instead of "region" and "group".
	return (
		<section
			className={classNames('swiper', `is-rounded-${rounded}`, className)}
			aria-roledescription="carousel"
			aria-label={ariaLabel}
		>
			<div className={classNames('swiper-viewport', isDragging && 'is-dragging')} ref={emblaRef}>
				<div className="swiper-track">
					{items.map((slide, index) => {
						const isVideo = Boolean(slide.videoSrc);
						const isLink = !isVideo && Boolean(slide.url);
						const isPlain = !isVideo && !isLink;
						const playLabel = slide.title ? texts.playLabel(slide.title) : texts.playFallbackLabel;
						const positionLabel = texts.slideLabel({
							index: index + 1,
							total: items.length,
						});

						return (
							<div
								key={index}
								className="swiper-slide"
								role="group"
								aria-roledescription="slide"
								aria-label={positionLabel}
							>
								<div className="swiper-frame" style={frameStyle}>
									{isVideo && (
										<Interactive
											className="swiper-play"
											onClick={() => setActiveVideo(slide)}
											ariaLabel={playLabel}
										>
											{slide.imageUrl && (
												<Media
													type="image"
													src={slide.imageUrl}
													alt={slide.alt}
													size={SLIDE_SIZE}
													ratio="16by10"
												/>
											)}
											<span className="swiper-play-icon" aria-hidden="true" />
										</Interactive>
									)}
									{isLink && (
										<Interactive url={slide.url} className="swiper-link">
											{slide.imageUrl && (
												<Media
													type="image"
													src={slide.imageUrl}
													alt={slide.alt}
													size={SLIDE_SIZE}
													ratio="16by10"
												/>
											)}
										</Interactive>
									)}
									{isPlain && slide.imageUrl && (
										<Media
											type="image"
											src={slide.imageUrl}
											alt={slide.alt}
											size={SLIDE_SIZE}
											ratio="16by10"
										/>
									)}
								</div>

								{(slide.title || slide.text) && (
									<div className="body is-caption">
										{slide.title && (
											<Content
												element="p"
												className="swiper-caption-title"
												value={slide.title}
											/>
										)}
										{slide.text && (
											<Content
												element="p"
												className="swiper-caption-text"
												value={slide.text}
											/>
										)}
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			<div className="swiper-controls">
				<Interactive
					className="swiper-control is-prev"
					onClick={handleScrollPrev}
					disabled={!canPrev}
					ariaLabel={texts.prevLabel}
				>
					<span aria-hidden="true">&#8249;</span>
				</Interactive>

				{/* aria-live: a screen reader reads the new number out when the slide changes. */}
				{hasCounter && (
					<p className="content swiper-counter" aria-live="polite">
						<Content element="span" value={String(selected + 1)} />
						<span aria-hidden="true"> / </span>
						<VisuallyHidden value={texts.counterSeparatorLabel} />
						<Content element="span" value={String(items.length)} />
					</p>
				)}

				<Interactive
					className="swiper-control is-next"
					onClick={handleScrollNext}
					disabled={!canNext}
					ariaLabel={texts.nextLabel}
				>
					<span aria-hidden="true">&#8250;</span>
				</Interactive>
			</div>

			<VideoLightbox
				open={Boolean(activeVideo)}
				onClose={() => setActiveVideo(null)}
				src={activeVideo?.videoSrc}
				poster={activeVideo?.imageUrl}
				title={activeVideo?.title}
			/>
		</section>
	);
};

export default Swiper;
