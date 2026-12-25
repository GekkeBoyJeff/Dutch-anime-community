'use client';

// 'use client' makes this component also run in the browser: the current slide is React state. The slides come in as
// children, so a page rendered on the server can still fill them.

import useEmblaCarousel from 'embla-carousel-react';
import { Children, useEffect, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';
import type { SectionHeadLink } from '@/materials/components/SectionHead/SectionHead';

export type SwiperProps = {
	// The slides: each child is one slide.
	children: ReactNode;
	// The title in the head, an h2 in the look of the heading of a part of a page, as an inset card's head has it: "Op
	// de planning". Defaults to none: no head, and the buttons stand under the row.
	title?: string;
	// A text link with an arrow in the head, beside the title, to the rest of what the row shows ("Alles"). Defaults to
	// none.
	link?: SectionHeadLink;
	// What a screen reader calls the whole row. Defaults to the title; without a title give one, such as the title of the
	// section around it.
	ariaLabel?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

type SwiperButtonsProps = {
	// Whether there is a slide before the current one, and one after it.
	canPrev: boolean;
	canNext: boolean;
	// What the buttons do: one slide back or on.
	onPrev: () => void;
	onNext: () => void;
};

// The two round buttons, "Vorige" and "Volgende", under the row or in the head.
const SwiperButtons = ({
	canPrev,
	canNext,
	onPrev,
	onNext,
}: SwiperButtonsProps) => (
	<div className="swiper-buttons">
		<Button
			variant="secondary"
			icon="arrow-left"
			ariaLabel="Vorige"
			onClick={onPrev}
			disabled={!canPrev}
		/>
		<Button
			variant="secondary"
			icon="arrow-right"
			ariaLabel="Volgende"
			onClick={onNext}
			disabled={!canNext}
		/>
	</div>
);

/**
 * Swiper is a row of slides (each child is one) that you swipe, drag or step through one at a time, with a dash per
 * slide and two round buttons under it; the arrow keys work too, and the sliding comes from the Embla Carousel library.
 * With a title it opens with a head: the title, a link beside it, and from the laptop width the two buttons beside the
 * link instead of under the row, where only the dashes stay below that width.
 * The consumer's stylesheet sets --swiper-slide-size (how wide a slide is: the full width by default, less lets the
 * next one peek in), --swiper-bleed (how far the row runs on past its right edge, such as to the edge of the section)
 * and --swiper-off-opacity (how faint the slides beside the current one are: 0.45 by default, 1 when several stand side
 * by side as equals). The dashes take --swiper-dash-length (2rem, 4rem from the tablet width),
 * --swiper-dash-active-length (the current one's: as long as the others by default), --swiper-dash-thickness (2px by
 * default; as thick as they are long, they are dots) and --swiper-dashes-align (where they stand under the row: at the
 * start by default, or center).
 */
const Swiper = ({
	children,
	title,
	link,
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

	const handleScrollPrev = () => embla?.scrollPrev();
	const handleScrollNext = () => embla?.scrollNext();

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
			className={classNames('swiper', title && 'has-head', className)}
			aria-roledescription="carousel"
			aria-label={ariaLabel ?? title}
			onKeyDown={handleKeyDown}
		>
			{title && (
				<div className="swiper-head">
					<Title
						text={title}
						size="part"
						element="h2"
					/>
					<div className="swiper-head-end">
						{link && (
							<Link
								value={link.value}
								url={link.url}
								icon="arrow-right"
							/>
						)}
						<SwiperButtons
							canPrev={canPrev}
							canNext={canNext}
							onPrev={handleScrollPrev}
							onNext={handleScrollNext}
						/>
					</div>
				</div>
			)}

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

				{!title && (
					<SwiperButtons
						canPrev={canPrev}
						canNext={canNext}
						onPrev={handleScrollPrev}
						onNext={handleScrollNext}
					/>
				)}
			</div>

			<p
				className="sr-only"
				aria-live="polite"
			>
				{`${selected + 1} van ${slides.length}`}
			</p>
		</section>
	);
};

export default Swiper;
