'use client';

// Media is every picture or video on the site and in the dashboard: a <figure> with one picture or one video, in a
// frame whose shape you give it, or a picture at its own size without a frame (a logo, an illustration). A video shows
// its poster (the picture until it plays) and either plays at once, muted, or waits for the play button.

// A consumer places and sizes Media on its root, `.media` nested in the consumer's own classes, and never styles
// Media's inner classes. A plain picture fills its root, and a root without a size of its own takes the size of the
// picture. Inside, a consumer changes only these custom properties; each one not set keeps Media's own look:
// --media-radius (the corners of the frame, or of a plain picture), --media-background (behind a picture with clear
// parts, and while it loads) and, for a framed picture, --media-block-size (a fixed height instead of the shape).

// 'use client' makes this component also run in the browser: pressing the play button of a video is React state.

// The picture itself is next/image. It writes the <img> with a srcset of the image's widths (src/lib/imageWidths.mjs)
// and lets the browser take the smallest file that is sharp enough; the image loader (src/lib/getImageUrl.ts) gives
// the file of each width. Every picture goes through Media, so this is the one place that decides how pictures load.
import Image from 'next/image';
import { useState } from 'react';
import type { CSSProperties } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses, getBreakpointValues } from '@/lib/responsive';
import type { Breakpoint, Responsive } from '@/lib/responsive';
import Interactive from '@/materials/basics/Interactive/Interactive';

// The shape of a frame, as width by height: '16by9' is 16 wide and 9 high. Each has a class in Media.scss
// ($media-ratios in _tokens.scss).
export type MediaRatio = '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';

// The largest width a picture takes on the screen, in CSS pixels: one number, or one per screen width from the phone
// up, such as { default: 360, tablet: 720, desktop: 1080 }.
export type MediaSize = number | {
	default: number;
	tablet?: number;
	desktop?: number;
};

// The props of one picture or video. Other components (a card, the hero) take a `MediaProps` for their picture and
// hand it to <Media/> with their own size and ratio.
export type MediaProps = {
	// A picture or a video file. Defaults to 'image'.
	type?: 'image' | 'video';
	// The address of the picture or the video.
	src: string;
	// What it shows, for screen readers; empty for a decorative picture. Defaults to ''.
	alt?: string;
	// framed shows it in a frame of the shape below; plain shows a picture at its own size without a frame, for a logo or
	// an illustration. A video is always framed. Defaults to 'framed'.
	variant?: 'framed' | 'plain';
	// The frame's shape, or for a plain picture the shape of the file: one for every screen width, or one per screen
	// such as { default: '1by1', tablet: '16by9' }. Defaults to '16by10'.
	ratio?: Responsive<MediaRatio>;
	// The largest width the picture takes per screen width. With it the browser loads the smallest width of the image
	// that is sharp enough; a plain picture needs it for its width and height. Defaults to none: the file as it is.
	size?: MediaSize;
	// fill crops the picture to fill the frame, or a plain picture's root; fit shows all of it. Defaults to 'fill'.
	mode?: 'fill' | 'fit';
	// The point that stays in view when the frame crops, as a CSS object-position: one for every screen width, or one
	// per screen. Defaults to the top centre, '50% 0%', where faces usually are.
	crop?: Responsive<string>;
	// For a video: the picture shown until the video plays. Without autoplay it carries a play button, and the video
	// loads only when that is pressed. Defaults to none.
	poster?: string;
	// For a video: plays as soon as it can, muted and looping (browsers only allow autoplay without sound); the poster
	// shows until it starts. Defaults to false.
	autoplay?: boolean;
	// One line of text under the frame. Defaults to none.
	caption?: string;
	// Loads at once and ahead of other pictures, instead of when scrolled into view; only for the first picture on a
	// page. Defaults to false.
	isEager?: boolean;
	// Loads with the page and draws in the same frame as it, without fading in: for a small picture that is usually in
	// the browser's cache already, such as a face, so it never blinks when you go to another page. Defaults to false.
	isInstant?: boolean;
	// Extra classes on the figure, for the consumer's own placement. Defaults to none.
	className?: string;
};

const DEFAULT_RATIO: MediaRatio = '16by10';
const DEFAULT_CROP = '50% 0%';
// Most photos are landscape, 3 by 2. In a frame narrower than that (a square, a portrait card) the browser scales such
// a photo up until it is as high as the frame, so it needs a file wider than the frame.
export const IMAGE_SHAPE = 3 / 2;

// Whether the picture exists in the widths of imageWidths.mjs: an image of the site itself or in a public bucket of our
// Supabase project. An SVG is sharp at any size, a GIF may move, and a picture from elsewhere (a Discord avatar) has
// no widths: those are shown as they are.
export const hasImageWidths = (src: string): boolean => {
	if (/\.(svg|gif)$/i.test(src)) {
		return false;
	}

	if (src.startsWith('/') && !src.startsWith('//')) {
		return true;
	}

	return /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/[^?#]+$/.test(src);
};

// A ratio as width divided by height: '16by9' → 1.78.
const getRatioValue = (ratio: MediaRatio): number => {
	// Every ratio is two numbers around 'by', so both are there.
	const [width, height] = ratio.split('by').map(Number) as [number, number];

	return width / height;
};

// The width a picture takes on a phone: the one number, or the phone's width of a size per screen width.
const getPhoneSize = (size: MediaSize): number => (typeof size === 'number' ? size : size.default);

// The picture's `sizes`: per screen width, how wide a file the browser should take, never wider than the screen minus
// the page's margins (2rem). The widest screen comes first, because the browser takes the first condition that holds:
// '(min-width: 80rem) min(1248px, calc(100vw - 2rem)), (min-width: 48rem) min(1168px, …), min(704px, …)'.
// The screen's width sits inside calc(): next/image reads a bare '100vw' in `sizes` as a picture across the whole
// screen and then leaves every width under 384 out of the srcset, so a face of 72 pixels would load a file of 384.
const buildSizes = (size: MediaSize, ratio: Responsive<MediaRatio>, isFramed: boolean): string => {
	const sizes = getBreakpointValues(size, getPhoneSize(size));
	const ratios = getBreakpointValues(ratio, DEFAULT_RATIO);

	const buildFileWidth = (breakpoint: Breakpoint): string => {
		const scale = isFramed ? Math.max(1, IMAGE_SHAPE / getRatioValue(ratios[breakpoint])) : 1;
		const width = Math.round(sizes[breakpoint] * scale);

		return scale === 1 ? `min(${width}px, calc(100vw - 2rem))` : `min(${width}px, calc((100vw - 2rem) * ${scale.toFixed(2)}))`;
	};

	return [
		`(min-width: ${breakpoints.desktop}) ${buildFileWidth('desktop')}`,
		`(min-width: ${breakpoints.tablet}) ${buildFileWidth('tablet')}`,
		buildFileWidth('default'),
	].join(', ');
};

// A picture fades in once it has loaded (Media.scss reads data-loading). One that is complete when it mounts, from the
// browser's cache or loaded before the page woke up in the browser, gets no load event any more, so it shows at once;
// before the page wakes up nothing is hidden, so a picture never waits for the JavaScript. The attribute is set on the
// element itself, outside React, so a render never brings it back.
const fadeInWhenLoaded = (image: HTMLImageElement | null) => {
	if (!image || image.complete) {
		return;
	}

	image.dataset.loading = '';
	const show = () => {
		delete image.dataset.loading;
	};

	image.addEventListener('load', show, { once: true });
	image.addEventListener('error', show, { once: true });
};

// Until the play button is pressed only the poster loads, so no video file is downloaded before someone asks for it.
const Media = ({
	type = 'image',
	src,
	alt = '',
	variant = 'framed',
	ratio = DEFAULT_RATIO,
	size,
	mode = 'fill',
	crop = DEFAULT_CROP,
	poster,
	autoplay = false,
	caption,
	isEager = false,
	isInstant = false,
	className,
}: MediaProps) => {
	const [isPlaying, setIsPlaying] = useState(false);

	const handlePlay = () => {
		setIsPlaying(true);
	};

	// A picture whose photo an editor took out in the page editor ("Weghalen") is stored without an address. There is
	// nothing to show then, and an <img> without one would draw an empty frame.
	if (!src) {
		return null;
	}

	const isPlain = variant === 'plain' && type === 'image';
	const loading = isEager || isInstant ? 'eager' : 'lazy';
	const decoding = isInstant ? 'sync' : undefined;
	const imageRef = isInstant ? undefined : fadeInWhenLoaded;
	// The first picture on a page is usually the largest thing a visitor sees first. Without a hint the browser fetches
	// it at low priority until it has laid out the page; 'high' fetches it before the other pictures.
	const fetchPriority = isEager ? 'high' : undefined;
	const crops = getBreakpointValues(crop, DEFAULT_CROP);
	// The crop point per screen width as CSS variables, which Media.scss reads into object-position.
	const cropStyle = {
		'--media-crop': crops.default,
		'--media-crop-tablet': crops.tablet,
		'--media-crop-desktop': crops.desktop,
	} as CSSProperties;
	// A picture with widths for the frame or the poster; without a size or without widths, the file as it is.
	const framedSizes = size ? buildSizes(size, ratio, mode === 'fill') : undefined;
	const hasPlayButton = type === 'video' && !autoplay && Boolean(poster) && !isPlaying;

	// A plain picture keeps its own shape: next/image takes its width and height from the size and the ratio, and keeps
	// that space on the page before the file arrives. A plain picture without a size (a receipt, a photo whose shape
	// nobody knows) has no width and height to give, so it is a bare <img> at its own size.
	if (isPlain) {
		const width = size ? getPhoneSize(size) : 0;
		const height = Math.round(width / getRatioValue(getBreakpointValues(ratio, DEFAULT_RATIO).default));

		return (
			<figure className={classNames('media', 'is-plain', `is-${mode}`, className)}>
				{size ? (
					<Image
						src={src}
						alt={alt}
						className="media-asset"
						width={width}
						height={height}
						sizes={buildSizes(size, ratio, false)}
						unoptimized={!hasImageWidths(src)}
						loading={loading}
						decoding={decoding}
						fetchPriority={fetchPriority}
						ref={imageRef}
					/>
				) : (
					// eslint-disable-next-line @next/next/no-img-element -- no width and height for next/image, see above.
					<img
						src={src}
						alt={alt}
						className="media-asset"
						loading={loading}
						decoding={decoding}
						fetchPriority={fetchPriority}
						ref={imageRef}
					/>
				)}
				{caption && (
					<figcaption className="body is-caption media-caption">{caption}</figcaption>
				)}
			</figure>
		);
	}

	return (
		<figure className={classNames('media', `is-${mode}`, className)}>
			<div className={classNames('media-frame', buildResponsiveClasses('is', ratio))}>
				{type === 'image' && (
					<Image
						src={src}
						alt={alt}
						className="media-asset"
						fill
						sizes={framedSizes}
						unoptimized={!framedSizes || !hasImageWidths(src)}
						style={cropStyle}
						loading={loading}
						decoding={decoding}
						fetchPriority={fetchPriority}
						ref={imageRef}
					/>
				)}

				{hasPlayButton && poster && (
					<>
						<Image
							src={poster}
							alt={alt}
							className="media-asset"
							fill
							sizes={framedSizes}
							unoptimized={!framedSizes || !hasImageWidths(poster)}
							style={cropStyle}
							loading={loading}
							decoding={decoding}
							fetchPriority={fetchPriority}
							ref={imageRef}
						/>
						<Interactive
							icon="play"
							value="Video afspelen"
							onClick={handlePlay}
						/>
					</>
				)}

				{type === 'video' && !hasPlayButton && (
					<video
						src={src}
						poster={poster}
						className="media-asset"
						style={cropStyle}
						controls={!autoplay}
						// Without playsInline an iPhone opens the video full screen as soon as it plays.
						playsInline
						autoPlay={autoplay || isPlaying}
						muted={autoplay}
						loop={autoplay}
					/>
				)}
			</div>

			{caption && (
				<figcaption className="body is-caption media-caption">{caption}</figcaption>
			)}
		</figure>
	);
};

export default Media;
