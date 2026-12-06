// What: makes the picture of a round's drawing to keep, square for Discord and socials: the drawing on a white sheet,
// the anime it was, what was drawn and how fast it was guessed, and DAC's stamp with the event and the day; and
// downloads it as a PNG.
// Why: a drawing made at the stand is a memory to share, and the stamp says where it was made. It is drawn on a canvas
// in the browser, with the page's own colours and font, so no server is needed.
// Use: await downloadDrawing({ drawing, title, drawnTexts: ['Een kraai'], guessedAfterSeconds: 52, eventName, day },
// pageElement); pageElement is an element inside the page's colours, such as the game's sheet.

import { getDrawingSize, renderDrawing } from './renderDrawing';
import type { PictionaryDrawing } from './renderDrawing';
import { formatRoundTime } from './savedRound';

export type DrawingPicture = {
	drawing: PictionaryDrawing;
	// The anime it was.
	title: string;
	// The hints drawn, in Dutch, in the order they were drawn; empty when the player drew something they knew.
	drawnTexts: string[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	eventName: string | null;
	// The day, as the stamp shows it: "Zaterdag 21 november 2026".
	day: string;
};

// The picture's size, its margin, and the white sheet the drawing sits on, in pixels.
const PICTURE_SIZE = 1080;
const MARGIN = 72;
const SHEET_HEIGHT = 560;
const SHEET_PADDING = 32;
const SHEET_RADIUS = 32;
const LOGO_SIZE = 96;

// A hint's first word in a sentence: "Een kraai" becomes "een kraai", a name stays a name.
const ARTICLE = /^(Een|De|Het) /;

const toSentenceText = (text: string): string => text.replace(ARTICLE, (article) => article.toLowerCase());

// "een kraai en een volleybal", "a, b en c".
const AND_LIST_FORMAT = new Intl.ListFormat('nl-NL', { type: 'conjunction' });

const loadImage = (url: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
	const image = new Image();

	image.onload = () => resolve(image);
	image.onerror = reject;
	image.src = url;
});

// The largest font size up to `size` at which a text fits in `width`.
const fitFontSize = (context: CanvasRenderingContext2D, text: string, font: string, size: number, width: number): number => {
	let fontSize = size;

	context.font = `300 ${fontSize}px ${font}`;

	while (fontSize > 40 && context.measureText(text).width > width) {
		fontSize -= 4;
		context.font = `300 ${fontSize}px ${font}`;
	}

	return fontSize;
};

export const downloadDrawing = async (picture: DrawingPicture, pageElement: HTMLElement): Promise<void> => {
	const style = getComputedStyle(pageElement);
	const colors = {
		page: style.getPropertyValue('--page').trim(),
		sheet: style.getPropertyValue('--background').trim(),
		text: style.getPropertyValue('--color').trim(),
		secondary: style.getPropertyValue('--color-secondary').trim(),
	};
	const font = style.fontFamily;
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');

	if (!context) {
		return;
	}

	canvas.width = PICTURE_SIZE;
	canvas.height = PICTURE_SIZE;
	context.fillStyle = colors.page;
	context.fillRect(0, 0, PICTURE_SIZE, PICTURE_SIZE);
	context.fillStyle = colors.sheet;
	context.beginPath();
	context.roundRect(MARGIN, MARGIN, PICTURE_SIZE - MARGIN * 2, SHEET_HEIGHT, SHEET_RADIUS);
	context.fill();

	// The drawing, as large as fits on the sheet in its own shape.
	const room = getDrawingSize(PICTURE_SIZE - (MARGIN + SHEET_PADDING) * 2, SHEET_HEIGHT - SHEET_PADDING * 2, picture.drawing.aspect);
	const drawingCanvas = document.createElement('canvas');
	const drawingContext = drawingCanvas.getContext('2d', { willReadFrequently: true });

	drawingCanvas.width = Math.round(room.width);
	drawingCanvas.height = Math.round(room.height);

	if (drawingContext) {
		renderDrawing(drawingContext, picture.drawing.steps, drawingCanvas.width);
		context.drawImage(drawingCanvas, (PICTURE_SIZE - room.width) / 2, MARGIN + (SHEET_HEIGHT - room.height) / 2);
	}

	const textWidth = PICTURE_SIZE - MARGIN * 2;
	const drawnLine = picture.drawnTexts.length > 0 ? `Getekend: ${AND_LIST_FORMAT.format(picture.drawnTexts.map(toSentenceText))}` : 'Zelf bedacht';
	const guessedLine = picture.guessedAfterSeconds === null ? 'niet geraden' : `geraden in ${formatRoundTime(picture.guessedAfterSeconds)}`;
	let line = MARGIN + SHEET_HEIGHT + 64;

	context.textBaseline = 'alphabetic';
	context.fillStyle = colors.secondary;
	context.font = `400 30px ${font}`;
	context.fillText('Anime Pictionary · Het was', MARGIN, line);
	line += 88;
	context.fillStyle = colors.text;
	context.font = `300 ${fitFontSize(context, picture.title, font, 84, textWidth)}px ${font}`;
	context.fillText(picture.title, MARGIN, line);
	line += 56;
	context.fillStyle = colors.secondary;
	context.font = `400 30px ${font}`;
	context.fillText(`${drawnLine} · ${guessedLine}`, MARGIN, line, textWidth);

	// DAC's stamp in the bottom corner: the logo, the event and the day. The logo is wider than tall, so it fills the width
	// of its square place and sits in the middle of its height.
	const logo = await loadImage('/media/dac-logo-cutout.svg');
	const stampTop = PICTURE_SIZE - MARGIN - LOGO_SIZE;
	const logoHeight = LOGO_SIZE * (logo.naturalHeight / logo.naturalWidth);

	context.drawImage(logo, MARGIN, stampTop + (LOGO_SIZE - logoHeight) / 2, LOGO_SIZE, logoHeight);
	context.fillStyle = colors.text;
	context.font = `500 32px ${font}`;
	context.fillText(picture.eventName ?? 'Dutch Anime Community', MARGIN + LOGO_SIZE + 24, stampTop + 42);
	context.fillStyle = colors.secondary;
	context.font = `400 28px ${font}`;
	context.fillText(picture.day, MARGIN + LOGO_SIZE + 24, stampTop + 82);

	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

	if (!blob) {
		return;
	}

	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');

	link.href = url;
	link.download = `anime-pictionary-${picture.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
	link.click();
	URL.revokeObjectURL(url);
};
