// What: the decorator that measures every picture in a story for the panel "Beeldmaten": the width its `sizes` asks at
// this screen width, the width it is drawn, and the file a visitor's browser takes for each; and that points at one
// picture when the panel asks.
// Why: Media's `size` must match how wide a picture is drawn on every screen; too small loads a blurred file, too large
// loads bytes nobody sees. The browser itself resolves `sizes` here. The files are picked from the site's own widths
// (imageWidths.mjs, as next.config.mjs gives them to next/image), not from the srcset Storybook writes: Storybook's
// Next.js plugin leaves out the site's image options and lists Next's default widths.
// Use: decorators: [withImageSizes] in preview.tsx; the panel asks for a measurement at a width and shows the answer.

import type { Decorator } from '@storybook/nextjs-vite';
import { useChannel } from 'storybook/preview-api';

import { IMAGE_WIDTHS } from '../src/lib/imageWidths.mjs';
import { hasImageWidths, IMAGE_SHAPE } from '../src/materials/basics/Media/Media';

import { DENSITIES, IMAGE_SIZES_REQUEST, IMAGE_SIZES_RESULT, IMAGE_SIZES_SHOW } from './imageSizesChannel';
import type { ImageSizesMeasurement, MeasuredPicture } from './imageSizesChannel';

// How long to wait once the story has the width asked, so its layout settles before it is measured.
const SETTLE_MS = 300;

// How long "Toon" keeps its outline around a picture.
const SHOW_MS = 2000;

// The classes of the layout around a part (a column, a section, the site's frame, Media itself), skipped when naming
// where a picture sits.
const LAYOUT_CLASS = /^(column|columns|container|section|site-frame|media)(-|$)/;

// The pictures of the story, in the order the panel numbers them.
const getImages = (): HTMLImageElement[] => [...document.querySelectorAll<HTMLImageElement>('#storybook-root figure.media img')];

// The width a CSS length comes to on this screen, such as 'min(312px, calc(100vw - 2rem))', worked out by the browser.
const resolveLength = (length: string): number => {
	const probe = document.createElement('div');
	probe.style.position = 'absolute';
	probe.style.visibility = 'hidden';
	probe.style.inlineSize = length;
	document.body.append(probe);
	const width = probe.offsetWidth;
	probe.remove();

	return width;
};

// The width a `sizes` attribute asks for on this screen: the first entry whose media condition holds, or the last one,
// which has none. The entries are split on the commas outside brackets.
const getAskedWidth = (sizes: string): number => {
	const entries: string[] = [];
	let depth = 0;
	let current = '';

	for (const character of sizes) {
		if (character === '(') {
			depth += 1;
		}

		if (character === ')') {
			depth -= 1;
		}

		if (character === ',' && depth === 0) {
			entries.push(current.trim());
			current = '';
		} else {
			current += character;
		}
	}

	entries.push(current.trim());

	for (const entry of entries) {
		const [, query, length] = entry.match(/^(\([^)]*\))\s+(.+)$/) ?? [];

		if (!query || !length) {
			return resolveLength(entry);
		}

		if (window.matchMedia(query).matches) {
			return resolveLength(length);
		}
	}

	return 0;
};

// The file the browser takes for a width: the narrowest of the site's widths that is at least that wide, or the widest.
const pickFile = (width: number): number => IMAGE_WIDTHS.find((candidate) => candidate >= width) ?? IMAGE_WIDTHS.at(-1) ?? 0;

// The width a picture is drawn, from its layout (offsetWidth, without the tilt or scale of a print): its frame, or the
// picture itself without a frame. When it fills its box and crops, it is drawn as wide as its own shape needs to
// cover that box; before it has loaded, that shape is Media's guess.
const getDrawnWidth = (image: HTMLImageElement, figure: HTMLElement): number => {
	const box = figure.classList.contains('is-plain') ? image : figure.querySelector<HTMLElement>('.media-frame') ?? image;

	if (!figure.classList.contains('is-fill')) {
		return box.offsetWidth;
	}

	const shape = image.naturalWidth > 0 ? image.naturalWidth / image.naturalHeight : IMAGE_SHAPE;

	return Math.max(box.offsetWidth, box.offsetHeight * shape);
};

// The part a picture sits in, by the first two classes around it that are not layout: 'post-card-print › post-card'.
const getPart = (figure: HTMLElement): string => {
	const classes: string[] = [];
	let element = figure.parentElement;

	while (element && classes.length < 2 && element.id !== 'storybook-root') {
		const name = element.classList[0];

		if (name && !LAYOUT_CLASS.test(name)) {
			classes.push(name);
		}

		element = element.parentElement;
	}

	return classes.join(' › ') || 'de story zelf';
};

// The picture's file, without the width the loader adds: 'dac-meetup.webp'.
const getFileName = (image: HTMLImageElement): string => {
	const path = new URL(image.getAttribute('src') ?? '', window.location.href).pathname;

	return decodeURIComponent(path.split('/').at(-1) ?? '').replace(/-\d+(\.[a-z0-9]+)$/i, '$1');
};

const measurePicture = (image: HTMLImageElement, index: number): MeasuredPicture | undefined => {
	const figure = image.closest<HTMLElement>('figure.media');

	if (!figure || figure.offsetWidth === 0) {
		return undefined;
	}

	const picture = {
		index,
		part: getPart(figure),
		file: getFileName(image),
		drawn: Math.round(getDrawnWidth(image, figure)),
	};
	const sizes = image.getAttribute('sizes');

	// Without `sizes` the browser loads the file as it is: the whole picture, when it is one that has widths.
	if (!sizes) {
		return hasImageWidths(image.getAttribute('src') ?? '') ? {
			...picture,
			isWithoutSize: true,
		} : picture;
	}

	const asked = getAskedWidth(sizes);

	return {
		...picture,
		asked,
		files: {
			asked: DENSITIES.map((density) => pickFile(asked * density)),
			needed: DENSITIES.map((density) => pickFile(picture.drawn * density)),
		},
	};
};

const measurePictures = (): ImageSizesMeasurement => ({
	width: window.innerWidth,
	pictures: getImages()
		.map(measurePicture)
		.filter((picture) => picture !== undefined),
});

// "Toon": scrolls the picture into view and draws an outline around it for a moment.
const showPicture = (index: number) => {
	const figure = getImages()[index]?.closest<HTMLElement>('figure.media');

	if (!figure) {
		return;
	}

	figure.scrollIntoView({ block: 'center' });
	figure.style.outline = '3px solid #d6247c';
	figure.style.outlineOffset = '2px';
	window.setTimeout(() => {
		figure.style.outline = '';
		figure.style.outlineOffset = '';
	}, SHOW_MS);
};

// Measures once the story has the width asked (at once, or after the resize that brings it), and sends the answer.
// Without a width it measures at the width the story has.
const answerAt = (width: number | undefined, answer: (measurement: ImageSizesMeasurement) => void) => {
	const measureSoon = () => window.setTimeout(() => answer(measurePictures()), SETTLE_MS);

	if (width === undefined || window.innerWidth === width) {
		measureSoon();
		return;
	}

	const handleResize = () => {
		if (window.innerWidth === width) {
			window.removeEventListener('resize', handleResize);
			measureSoon();
		}
	};

	window.addEventListener('resize', handleResize);
};

export const withImageSizes: Decorator = (Story) => {
	// eslint-disable-next-line react-hooks/rules-of-hooks -- Storybook's own useChannel, allowed in a decorator
	const emit = useChannel({
		[IMAGE_SIZES_REQUEST]: (width?: number) => answerAt(width, (measurement) => emit(IMAGE_SIZES_RESULT, measurement)),
		[IMAGE_SIZES_SHOW]: showPicture,
	});

	return <Story />;
};
