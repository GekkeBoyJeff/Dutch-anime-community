// What: makes the picture of a round's drawing to keep, square for Discord and socials: on the cream of the page, the
// logo with the game's name, the drawing on a slightly tilted white card with the anime's title and how it ended, Amelia
// peeking over the card, and the event and the day; and downloads it as a PNG.
// Why: a drawing made at the stand is a memory to share, and the foot says where it was made. It is drawn on a canvas in
// the browser, with the page's own colours and font, so no server is needed.
// Use: await downloadDrawing({ drawing, title, guessedAfterSeconds: 52, eventName, day }, pageElement); pageElement is
// an element inside the page's colours, such as the game's sheet.

import { makeAddressPart } from '@/lib/loadContent';
import type { Colorset } from '@/materials/basics/Section/Section';

import { getDrawingSize, renderDrawing } from './renderDrawing';
import type { PictionaryDrawing } from './renderDrawing';
import { formatRoundTime } from './savedRound';

export type DrawingPicture = {
	drawing: PictionaryDrawing;
	// The anime it was.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The event of the stamp; null puts "Dutch Anime Community" in its place.
	eventName: string | null;
	// The day, as the foot shows it: "Zaterdag 21 november 2026".
	day: string;
};

// The colour roles of the ground (GROUND_COLORSET) and of the white card, and the font.
type PictureStyle = {
	font: string;
	ground: string;
	onGround: string;
	background: string;
	tag: string;
	color: string;
	colorSecondary: string;
	border: string;
};

// The anime's title as the caption shows it: its font size, and its lines.
type CardTitle = {
	size: number;
	lines: string[];
};

// The size of the drawing on the card, as getDrawingSize gives it.
type DrawingSize = {
	width: number;
	height: number;
};

// The card in the middle under the head: its left edge, its size, the drawing on it and the caption's title.
type CardPlace = {
	left: number;
	width: number;
	height: number;
	drawing: DrawingSize;
	title: CardTitle;
};

// The colour set of the picture's ground (the cream of the page), and the logo that reads on it.
const GROUND_COLORSET: Colorset = 'secondary';
const LOGO_URL = '/media/dac-logo-cutout.svg';
// The picture's size and margin, in pixels.
const PICTURE_SIZE = 1080;
const MARGIN = 56;
// The head on top: DAC's logo with the game's name, its font size, and the space between them.
const HEAD_LOGO_SIZE = 64;
const HEAD_SIZE = 32;
const HEAD_GAP = 20;
// Amelia peeking over the card's right corner: her size, the share of her height (her hands) that lies over the card,
// and how far in from the card's right edge.
const AMELIA_SIZE = 150;
const AMELIA_GRIP = 0.09;
const AMELIA_INSET = 12;
// The card: its corners, a slight tilt, and its narrowest width for an upright drawing (taller than MAT_ASPECT times its
// width, as on a phone), which then sits on a mat, so the title has room under it.
const CARD_RADIUS = 32;
const CARD_TILT = (-2 * Math.PI) / 180;
const CARD_MIN_WIDTH = 520;
const MAT_ASPECT = 1.15;
// The card's shadow, the deep layer of --shadow-large: a canvas draws one shadow without spread, so the token cannot be
// used as it is.
const CARD_SHADOW = {
	offsetY: 24,
	blur: 48,
	color: 'rgba(31, 22, 32, 0.28)',
};
// The caption under the drawing: its padding, and the line of how it ended under the title.
const CAPTION_PADDING = 40;
const OUTCOME_SIZE = 28;
const OUTCOME_GAP = 16;
// The title: 56 px on one line; a longer one goes on two lines, and gets smaller down to 36 px when that is not enough.
const TITLE_SIZE = 56;
const TITLE_MIN_SIZE = 36;
const TITLE_STEP = 4;
const TITLE_LINE_HEIGHT = 1.15;
const TITLE_MAX_LINES = 2;
// The foot under the card: its font sizes, the baselines of its two lines, its height, and the space above it.
const FOOT_NAME_SIZE = 32;
const FOOT_DAY_SIZE = 28;
const FOOT_NAME_BASELINE = 32;
const FOOT_DAY_BASELINE = 74;
const FOOT_HEIGHT = 84;
const FOOT_GAP = 48;
// The line between the drawing and its caption.
const LINE_WIDTH = 2;
const CARD_TOP = MARGIN + AMELIA_SIZE * (1 - AMELIA_GRIP);
// Twice the margin on each side, so the tilted card's corners stay clear of the edge.
const CARD_MAX_WIDTH = PICTURE_SIZE - MARGIN * 4;
const CARD_MAX_HEIGHT = PICTURE_SIZE - MARGIN - FOOT_HEIGHT - FOOT_GAP - CARD_TOP;

const loadImage = (url: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
	const image = new Image();

	image.onload = () => resolve(image);
	image.onerror = reject;
	image.src = url;
});

const readPictureStyle = (pageElement: HTMLElement): PictureStyle => {
	const computed = getComputedStyle(pageElement);
	const read = (name: string) => computed.getPropertyValue(name).trim();
	// The ground's roles come from its own colour set, which the page does not use on an element of its own: a short-lived
	// element in that set gives them.
	const groundElement = document.createElement('div');

	groundElement.dataset.colorset = GROUND_COLORSET;
	pageElement.append(groundElement);

	const groundStyle = getComputedStyle(groundElement);
	const ground = groundStyle.getPropertyValue('--background').trim();
	const onGround = groundStyle.getPropertyValue('--color').trim();

	groundElement.remove();

	return {
		font: computed.fontFamily,
		ground,
		onGround,
		background: read('--background'),
		tag: read('--tag'),
		color: read('--color'),
		colorSecondary: read('--color-secondary'),
		border: read('--border'),
	};
};

// The words of a text in lines no wider than `width`, at the context's font.
const wrapWords = (context: CanvasRenderingContext2D, text: string, width: number): string[] => {
	const lines: string[] = [];
	let line = '';

	for (const word of text.split(' ')) {
		const longer = line ? `${line} ${word}` : word;

		if (line && context.measureText(longer).width > width) {
			lines.push(line);
			line = word;
		} else {
			line = longer;
		}
	}

	return line ? [...lines, line] : lines;
};

// The largest title on two lines in `width`, or null when even the smallest size needs more.
const fitTitle = (context: CanvasRenderingContext2D, text: string, width: number, font: string): CardTitle | null => {
	for (let size = TITLE_SIZE; size >= TITLE_MIN_SIZE; size -= TITLE_STEP) {
		context.font = `300 ${size}px ${font}`;

		const lines = wrapWords(context, text, width);

		if (lines.length <= TITLE_MAX_LINES) {
			return {
				size,
				lines,
			};
		}
	}

	return null;
};

// A title too long for two lines at the smallest size: the first two lines, the second ending in "…".
const cutTitle = (context: CanvasRenderingContext2D, text: string, width: number, font: string): CardTitle => {
	context.font = `300 ${TITLE_MIN_SIZE}px ${font}`;

	const [first = '', ...rest] = wrapWords(context, text, width);
	let second = rest.join(' ');

	while (second && context.measureText(`${second}…`).width > width) {
		second = second.slice(0, -1);
	}

	return {
		size: TITLE_MIN_SIZE,
		lines: [first, `${second.trimEnd()}…`],
	};
};

const getCaptionHeight = (lineCount: number, titleSize: number): number => CAPTION_PADDING * 2 + lineCount * titleSize * TITLE_LINE_HEIGHT + OUTCOME_GAP + OUTCOME_SIZE;

// The drawing as large as it can be in its own shape, with a caption of `lineCount` lines of title under it.
const getDrawingRoom = (aspect: number, lineCount: number): DrawingSize => getDrawingSize(CARD_MAX_WIDTH, CARD_MAX_HEIGHT - getCaptionHeight(lineCount, TITLE_SIZE), aspect);

// As wide as the drawing; an upright one gets a wider card, with a mat beside it.
const getCardWidth = (drawing: DrawingSize): number => {
	const isUpright = drawing.height > drawing.width * MAT_ASPECT;

	return isUpright ? Math.max(drawing.width, CARD_MIN_WIDTH) : drawing.width;
};

const toCardPlace = (drawing: DrawingSize, title: CardTitle): CardPlace => {
	const width = getCardWidth(drawing);

	return {
		left: (PICTURE_SIZE - width) / 2,
		width,
		height: drawing.height + getCaptionHeight(title.lines.length, title.size),
		drawing,
		title,
	};
};

// The card in the middle under the head. The title stays on one line at full size when it fits; otherwise it takes two
// lines, which take room from the drawing, and only then gets smaller, or is cut.
const getCardPlace = (context: CanvasRenderingContext2D, picture: DrawingPicture, font: string): CardPlace => {
	const oneLine = getDrawingRoom(picture.drawing.aspect, 1);

	context.font = `300 ${TITLE_SIZE}px ${font}`;

	if (context.measureText(picture.title).width <= getCardWidth(oneLine) - CAPTION_PADDING * 2) {
		return toCardPlace(oneLine, {
			size: TITLE_SIZE,
			lines: [picture.title],
		});
	}

	const twoLines = getDrawingRoom(picture.drawing.aspect, TITLE_MAX_LINES);
	const textWidth = getCardWidth(twoLines) - CAPTION_PADDING * 2;

	return toCardPlace(twoLines, fitTitle(context, picture.title, textWidth, font) ?? cutTitle(context, picture.title, textWidth, font));
};

const drawHead = (context: CanvasRenderingContext2D, logo: HTMLImageElement, style: PictureStyle, place: CardPlace): void => {
	const logoHeight = HEAD_LOGO_SIZE * (logo.naturalHeight / logo.naturalWidth);
	const middle = (MARGIN + CARD_TOP) / 2;

	context.drawImage(logo, place.left, middle - logoHeight / 2, HEAD_LOGO_SIZE, logoHeight);
	context.fillStyle = style.onGround;
	context.font = `500 ${HEAD_SIZE}px ${style.font}`;
	context.textAlign = 'left';
	context.textBaseline = 'middle';
	context.fillText('Anime Pictionary', place.left + HEAD_LOGO_SIZE + HEAD_GAP, middle);
};

// The foot under the card, on the card's left edge: the event (or DAC) and the day; with an event, DAC's name on the
// card's right edge.
const drawFoot = (context: CanvasRenderingContext2D, picture: DrawingPicture, style: PictureStyle, place: CardPlace): void => {
	const top = PICTURE_SIZE - MARGIN - FOOT_HEIGHT;

	context.fillStyle = style.onGround;
	context.textAlign = 'left';
	context.textBaseline = 'alphabetic';
	context.font = `500 ${FOOT_NAME_SIZE}px ${style.font}`;
	context.fillText(picture.eventName ?? 'Dutch Anime Community', place.left, top + FOOT_NAME_BASELINE);
	context.font = `400 ${FOOT_DAY_SIZE}px ${style.font}`;
	context.fillText(picture.day, place.left, top + FOOT_DAY_BASELINE);

	if (picture.eventName) {
		context.textAlign = 'right';
		context.font = `500 ${FOOT_DAY_SIZE}px ${style.font}`;
		context.fillText('Dutch Anime Community', place.left + place.width, top + FOOT_NAME_BASELINE);
	}
};

// The card and Amelia on it are turned a little around the card's middle.
const tiltCard = (context: CanvasRenderingContext2D, place: CardPlace): void => {
	const middleX = place.left + place.width / 2;
	const middleY = CARD_TOP + place.height / 2;

	context.translate(middleX, middleY);
	context.rotate(CARD_TILT);
	context.translate(-middleX, -middleY);
};

// The white card with its shadow, and the drawing on top of it: edge to edge, so a line drawn up to the edge of the
// screen reaches the edge of the card; an upright drawing narrower than the card sits in the middle of a light mat, so
// its edges still show.
const drawCard = (context: CanvasRenderingContext2D, drawing: PictionaryDrawing, style: PictureStyle, place: CardPlace): void => {
	const card = new Path2D();
	// The drawing gets a canvas of its own: renderDrawing paints its whole canvas white, and a bucket fill reads every
	// pixel of it.
	const drawingCanvas = document.createElement('canvas');
	const drawingContext = drawingCanvas.getContext('2d', { willReadFrequently: true });

	card.roundRect(place.left, CARD_TOP, place.width, place.height, CARD_RADIUS);
	drawingCanvas.width = Math.round(place.drawing.width);
	drawingCanvas.height = Math.round(place.drawing.height);

	if (drawingContext) {
		renderDrawing(drawingContext, drawing.steps, drawingCanvas.width);
	}

	context.save();
	context.shadowColor = CARD_SHADOW.color;
	context.shadowBlur = CARD_SHADOW.blur;
	context.shadowOffsetY = CARD_SHADOW.offsetY;
	context.fillStyle = style.background;
	context.fill(card);
	context.restore();
	context.save();
	context.clip(card);
	context.fillStyle = style.tag;
	context.fillRect(place.left, CARD_TOP, place.width, place.drawing.height);
	context.drawImage(drawingCanvas, place.left + (place.width - place.drawing.width) / 2, CARD_TOP, place.drawing.width, place.drawing.height);
	context.restore();
};

// The caption under a thin line: the title on its lines, and how it ended.
const drawCaption = (context: CanvasRenderingContext2D, picture: DrawingPicture, style: PictureStyle, place: CardPlace): void => {
	const top = CARD_TOP + place.drawing.height;
	const textLeft = place.left + CAPTION_PADDING;
	const lineHeight = place.title.size * TITLE_LINE_HEIGHT;
	const outcome = picture.guessedAfterSeconds === null ? 'Niet geraden' : `Geraden in ${formatRoundTime(picture.guessedAfterSeconds)}`;

	context.fillStyle = style.border;
	context.fillRect(place.left, top, place.width, LINE_WIDTH);
	context.fillStyle = style.color;
	context.font = `300 ${place.title.size}px ${style.font}`;
	context.textAlign = 'left';
	context.textBaseline = 'top';
	place.title.lines.forEach((line, index) => context.fillText(line, textLeft, top + CAPTION_PADDING + index * lineHeight));
	context.fillStyle = style.colorSecondary;
	context.font = `400 ${OUTCOME_SIZE}px ${style.font}`;
	context.fillText(outcome, textLeft, top + CAPTION_PADDING + place.title.lines.length * lineHeight + OUTCOME_GAP);
};

// Amelia peeking over the card's right corner, her hands over its top edge; past the head's words, so a narrow card has
// her over its corner instead of over the game's name.
const drawAmelia = (context: CanvasRenderingContext2D, amelia: HTMLImageElement, style: PictureStyle, place: CardPlace): void => {
	context.font = `500 ${HEAD_SIZE}px ${style.font}`;

	const headEnd = place.left + HEAD_LOGO_SIZE + HEAD_GAP * 2 + context.measureText('Anime Pictionary').width;
	const left = Math.max(place.left + place.width - AMELIA_INSET - AMELIA_SIZE, headEnd);

	context.drawImage(amelia, left, MARGIN, AMELIA_SIZE, AMELIA_SIZE);
};

export const downloadDrawing = async (picture: DrawingPicture, pageElement: HTMLElement): Promise<void> => {
	const style = readPictureStyle(pageElement);
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');

	if (!context) {
		return;
	}

	const [logo, amelia] = await Promise.all([loadImage(LOGO_URL), loadImage('/media/amelia-gluurt.webp')]);
	const place = getCardPlace(context, picture, style.font);

	canvas.width = PICTURE_SIZE;
	canvas.height = PICTURE_SIZE;
	context.fillStyle = style.ground;
	context.fillRect(0, 0, PICTURE_SIZE, PICTURE_SIZE);
	drawHead(context, logo, style, place);
	drawFoot(context, picture, style, place);
	context.save();
	tiltCard(context, place);
	drawCard(context, picture.drawing, style, place);
	drawCaption(context, picture, style, place);
	drawAmelia(context, amelia, style, place);
	context.restore();

	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

	if (!blob) {
		return;
	}

	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');

	link.href = url;
	link.download = `anime-pictionary-${makeAddressPart(picture.title)}.png`;
	link.click();
	URL.revokeObjectURL(url);
};
