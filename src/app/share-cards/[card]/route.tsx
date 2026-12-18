// The share cards: one JPEG per address of the site (loadSiteAddresses), made during the build. A page, event or post
// with a photo of its own gets that photo, cut to the card's size; any other address a poster drawn from ShareCard. A
// JPEG, also of a photo, because WhatsApp does not always show a WebP, the format the site's photos are in. A route
// handler, not an opengraph-image file next to each page, because Next.js does not allow one inside the optional
// catch-all route of the pages ([[...slug]]).

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ImageResponse } from 'next/og';
import sharp from 'sharp';

import { buildShareCardName, SHARE_CARD_SIZE } from '@/lib/urls/buildContentUrls';
import ShareCard from '@/modules/content/components/ShareCard/ShareCard';
import { loadSiteAddresses, type SiteAddress } from '@/modules/content/data/livePage';
import { loadShareCardPhoto } from '@/modules/content/data/shareCardPhotos';
import { fitShareCardTitle } from '@/modules/content/lib/fitShareCardTitle';

type ShareCardRouteContext = {
	// The card's file name, such as home.jpg.
	params: Promise<{ card: string }>;
};

// The site is a static export: every card is written once, during the build, and no other address exists. The Supabase
// client asks for fresh data on every fetch, which a static route handler may not do (force-static is not enough here,
// as it is for the pages); force-cache lets it read during the build.
export const dynamic = 'force-static';
export const dynamicParams = false;
export const fetchCache = 'force-cache';

export const generateStaticParams = async () => (await loadSiteAddresses()).map((address) => ({ card: buildShareCardName(address.path) }));

// Geist Bold, everything on the card: a TTF, because next/og reads no WOFF2, which is what the site loads.
const FONT_FILE = path.join(process.cwd(), 'src', 'design-system', 'Geist-Bold.ttf');
const MEDIA = path.join(process.cwd(), 'public', 'media');
// The type size a line is measured at; its width divided by it is the width at a size of 1 pixel.
const MEASURE_SIZE = 200;
// A card is a JPEG, because WhatsApp shows a link's image large only when the file is small. next/og draws the poster as
// a PNG, saved at a quality where its letters stay sharp (4:4:4 keeps the colour of every pixel at their edges), about
// a third of the PNG's size; a photo has no letters, so it is saved as photos usually are, at about 150 KB.
const POSTER_JPEG_OPTIONS = {
	quality: 88,
	mozjpeg: true,
	chromaSubsampling: '4:4:4',
} as const;
const PHOTO_JPEG_OPTIONS = {
	quality: 80,
	mozjpeg: true,
	chromaSubsampling: '4:2:0',
} as const;
// How far Amelia's white edge reaches, in pixels of her 640 photo, and how far she leans to the right, in degrees.
const STICKER_EDGE = 22;
const STICKER_LEAN = 6;

// A line comes back in many of a title's splits, so each is measured once.
const measuredWidths = new Map<string, number>();

// The width of `text` in Geist Bold at a type size of 1 pixel. sharp draws the text with the font file, as wide as its
// letters reach; it reads Pango markup, so &, < and > are written as entities.
const measureWidth = async (text: string) => {
	const measured = measuredWidths.get(text);

	if (measured !== undefined) {
		return measured;
	}

	const markup = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
	const { width = 0 } = await sharp({
		text: {
			text: markup,
			fontfile: FONT_FILE,
			font: `Geist Bold ${MEASURE_SIZE}`,
			// At 72 dots per inch, Pango's point size is the size in pixels.
			dpi: 72,
		},
	}).metadata();
	const widthPerPixel = width / MEASURE_SIZE;
	measuredWidths.set(text, widthPerPixel);

	return widthPerPixel;
};

// Amelia as a sticker: her photo on a white shape a little larger than her, made from her own outline (blurred, then
// cut off sharp: two steps, because sharp orders the steps of one pipeline itself), leaning to the right. The lean is
// in the picture, because next/og does not turn a background. A PNG, because next/og reads no WebP.
const makeMascotSticker = async () => {
	const photo = await sharp(path.join(MEDIA, 'amelia-zwaait-640.webp'))
		.extend({
			top: STICKER_EDGE,
			bottom: STICKER_EDGE,
			left: STICKER_EDGE,
			right: STICKER_EDGE,
			background: {
				r: 0,
				g: 0,
				b: 0,
				alpha: 0,
			},
		})
		.png()
		.toBuffer();
	const { width = 0, height = 0 } = await sharp(photo).metadata();
	const blurredOutline = await sharp(photo).extractChannel('alpha').blur(STICKER_EDGE / 2).toBuffer();
	const outline = await sharp(blurredOutline).threshold(1).toBuffer();
	const edge = await sharp({
		create: {
			width,
			height,
			channels: 3,
			background: '#ffffff',
		},
	}).joinChannel(outline).png().toBuffer();

	const sticker = await sharp(edge).composite([{ input: photo }]).png().toBuffer();

	return sharp(sticker)
		.rotate(STICKER_LEAN, {
			background: {
				r: 0,
				g: 0,
				b: 0,
				alpha: 0,
			},
		})
		.png()
		.toBuffer();
};

// next/og draws a picture only from a full or a data: address: the logo goes in as it is, Amelia as a sticker.
const loadPictures = async () => {
	const [logo, mascot] = await Promise.all([
		readFile(path.join(MEDIA, 'dac-logo-cutout.svg')),
		makeMascotSticker(),
	]);

	return {
		logoUrl: `data:image/svg+xml;base64,${logo.toString('base64')}`,
		mascotUrl: `data:image/png;base64,${mascot.toString('base64')}`,
	};
};

// The font and the pictures are the same on every poster, so the build reads and makes them once.
const FONT = await readFile(FONT_FILE);
const PICTURES = await loadPictures();

// The poster of an address without a photo: its title as large as fits, its kind above it, Amelia and the logo.
const makePosterCard = async (address: SiteAddress) => {
	const title = await fitShareCardTitle(address.title, Boolean(address.label), measureWidth);
	const png = new ImageResponse(
		<ShareCard
			titleLines={title.lines}
			titleSize={title.size}
			label={address.label}
			logoUrl={PICTURES.logoUrl}
			mascotUrl={PICTURES.mascotUrl}
		/>,
		{
			...SHARE_CARD_SIZE,
			fonts: [
				{
					name: 'Geist',
					data: FONT,
					weight: 700,
					style: 'normal',
				},
			],
		},
	);

	return sharp(Buffer.from(await png.arrayBuffer())).jpeg(POSTER_JPEG_OPTIONS).toBuffer();
};

// A photo as a share card: made as large as the card covers, the middle kept and the rest cut off, on white where it
// is see-through, because a JPEG cannot be.
const makePhotoCard = async (url: string) => sharp(await loadShareCardPhoto(url))
	.resize({
		...SHARE_CARD_SIZE,
		fit: 'cover',
	})
	.flatten({ background: '#ffffff' })
	.jpeg(PHOTO_JPEG_OPTIONS)
	.toBuffer();

export const GET = async (_request: Request, { params }: ShareCardRouteContext) => {
	const { card } = await params;
	const addresses = await loadSiteAddresses();
	const address = addresses.find((each) => buildShareCardName(each.path) === card);

	if (!address) {
		throw new Error(`No address of the site has the share card ${card}.`);
	}

	const jpeg = address.imageUrl ? await makePhotoCard(address.imageUrl) : await makePosterCard(address);

	return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg' } });
};
