// What: draws the picture an edition of a con gets when nobody uploads one: the logo of its convention in the light shade
// of its colour, or without a logo its letters in light on the dark shade.
// Why: an edition always has a picture in the agenda and on the site. Drawn as a photo like any other, it is uploaded in
// every width and shows wherever a photo of an event does, without any of those places knowing about conventions.
// Use: const picture = await drawConventionPicture({ shortName, colour, logoUrl });

import type { PickedImage } from '@/data/uploadImage';
import type { Enums } from '@/types/database.types';

// 16 by 10, as the picture of an event stands in the agenda.
const WIDTH = 1600;
const HEIGHT = 1000;

// How much of the picture the logo may take: the rest is the colour around it.
const LOGO_WIDTH = WIDTH * 0.56;
const LOGO_HEIGHT = HEIGHT * 0.62;

// The letters, and the widest they may become before they get smaller.
const LETTER_SIZE = 360;
const LETTERS_WIDTH = WIDTH * 0.7;

// What a convention's picture is made of.
type ConventionMark = {
	// Its short name ("DCC").
	shortName: string;
	colour: Enums<'convention_colour'>;
	// The address of its logo. Defaults to none: its letters are drawn.
	logoUrl?: string;
};

// The logo, read across origins so the browser lets the canvas be saved with it. decode() waits until it can be drawn.
const loadLogo = async (url: string): Promise<HTMLImageElement> => {
	const logo = new Image();
	logo.crossOrigin = 'anonymous';
	logo.src = url;
	await logo.decode();

	return logo;
};

// Draws the picture, and returns it as an image field holds a file just picked. Its preview is the picture itself in text form (a data
// address), so it also shows from the copy of the page's data that the dashboard keeps on the device.
export const drawConventionPicture = async ({ shortName, colour, logoUrl }: ConventionMark): Promise<PickedImage> => {
	// A logo that does not load leaves the letters, which the steps then show, instead of keeping the steps closed.
	const logo = logoUrl ? await loadLogo(logoUrl).catch(() => undefined) : undefined;
	const canvas = document.createElement('canvas');
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const context = canvas.getContext('2d');

	if (!context) {
		throw new Error('This browser cannot draw a picture.');
	}

	// The colours and the font of the design system, read from the page.
	const tokens = getComputedStyle(document.documentElement);
	context.fillStyle = tokens.getPropertyValue(logo ? `--tint-${colour}` : `--tint-${colour}-text`).trim();
	context.fillRect(0, 0, WIDTH, HEIGHT);

	if (logo) {
		const scale = Math.min(LOGO_WIDTH / logo.naturalWidth, LOGO_HEIGHT / logo.naturalHeight);
		const width = logo.naturalWidth * scale;
		const height = logo.naturalHeight * scale;

		context.drawImage(logo, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
	} else {
		context.fillStyle = tokens.getPropertyValue('--color-on-dark').trim();
		const fonts = tokens.getPropertyValue('--font-default');
		context.font = `600 ${LETTER_SIZE}px ${fonts}, system-ui, sans-serif`;
		// The browser only loads a font once something uses it, and a canvas draws in another one until then. Only the
		// typeface is waited for, as next/font makes the fallback after it from Arial, which not every computer has; a
		// font that does not load leaves the letters in another font instead of keeping the steps closed.
		const [typeface] = fonts.split(',');
		await document.fonts.load(`600 ${LETTER_SIZE}px ${typeface}`, shortName).catch(() => undefined);
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.fillText(shortName, WIDTH / 2, HEIGHT / 2, LETTERS_WIDTH);
	}

	const blob = await new Promise<Blob | null>((resolve) => {
		canvas.toBlob(resolve, 'image/png');
	});

	if (!blob) {
		throw new Error('The picture could not be drawn.');
	}

	return {
		file: new File([blob], 'conventie.png', { type: blob.type }),
		previewUrl: canvas.toDataURL('image/webp'),
	};
};
