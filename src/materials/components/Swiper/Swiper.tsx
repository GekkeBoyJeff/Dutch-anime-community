'use client';

// Swiper is a row of slides you swipe, drag or step through one at a time, with the next slide peeking in at the edge.
// Under the row, a dash per slide shows where you are, and two round buttons go back and on; the arrow keys do the
// same. Each child is one slide, whatever it holds. The sliding itself comes from the Embla Carousel library.
//
// The consumer sets two sizes in its own stylesheet: --swiper-slide-size, how wide a slide is (the full width by
// default; less lets the next one peek in), and --swiper-bleed, how far the row runs on past its right edge, such as
// to the edge of the section (none by default).

// 'use client' makes this component also run in the browser: the current slide is React state. The slides come in as
// children, so a page rendered on the server can still fill them.

import useEmblaCarousel from 'embla-carousel-react';
import { Children, useCallback, useEffect, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';

export type SwiperProps = {
	// The slides: each child is one slide.
	children: ReactNode;
	// What a screen reader calls the whole row, such as the title of the section around it.
	ariaLabel: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Swiper = ({
	children,
	ariaLabel,
	className,
}: SwiperProps) => {
	const slides = Children.toArray(children);
	// emblaRef goes on the element Embla moves; embla is its API (scroll, events), there once that element is on the page.
	// containScroll off: every slide, also the last, stops at the left edge, so the dashes match the slides one to one.
	const [emblaRef, embla] = useEmblaCarousel({
		align: 'start',
		containScroll: false,
	});
	const [selected, setSelected] = useState(0);
	const [canPrev, setCanPrev] = useState(false);
	const [canNext, setCanNext] = useState(false);
	const [isDragging, setIsDragging] = useState(false);

	const handleScrollPrev = useCallback(() => embla?.scrollPrev(), [embla]);
	const handleScrollNext = useCallback(() => embla?.scrollNext(), [embla]);

	const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		if (event.key === 'ArrowLeft') {
			handleScrollPrev();
		}

		if (event.key === 'ArrowRight') {
			handleScrollNext();
		}
	};

	// Keep the dashes, the buttons and the drag cursor in step with the row.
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

	if (slides.length === 0) {
		return null;
	}

	// aria-roledescription makes a screen reader say "carousel" and "slide" instead of "region" and "group".
	// The keys work while the focus is on a button or on something inside a slide.
	return (
		<section
			className={classNames('swiper', className)}
			aria-roledescription="carousel"
			aria-label={ariaLabel}
			onKeyDown={handleKeyDown}
		>
			<div
				className={classNames('swiper-viewport', isDragging && 'is-dragging')}
				ref={emblaRef}
			>
				<div className="swiper-track">
					{slides.map((slide, index) => (
						<div
							// The slides have no id of their own and keep their order.
							key={index}
							className={classNames('swiper-slide', index !== selected && 'is-off')}
							role="group"
							aria-roledescription="slide"
							aria-label={`${index + 1} van ${slides.length}`}
						>
							{slide}
						</div>
					))}
				</div>
			</div>

			<div className="swiper-controls">
				<div
					className="swiper-dashes"
					aria-hidden="true"
				>
					{slides.map((_, index) => (
						<span
							// One dash per slide, in the same order.
							key={index}
							className={classNames('swiper-dash', index === selected && 'is-active')}
						/>
					))}
				</div>

				{/* aria-live: a screen reader reads the new position out when the slide changes. */}
				<p
					className="sr-only"
					aria-live="polite"
				>
					{`${selected + 1} van ${slides.length}`}
				</p>

				<div className="swiper-buttons">
					<Button
						variant="secondary"
						icon="arrow-left"
						ariaLabel="Vorige"
						onClick={handleScrollPrev}
						disabled={!canPrev}
					/>
					<Button
						variant="secondary"
						icon="arrow-right"
						ariaLabel="Volgende"
						onClick={handleScrollNext}
						disabled={!canNext}
					/>
				</div>
			</div>
		</section>
	);
};

export default Swiper;
