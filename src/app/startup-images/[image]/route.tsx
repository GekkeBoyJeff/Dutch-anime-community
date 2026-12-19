// The startup images of the installed app on an iPhone: one PNG for every size of iPhone (IPHONE_SCREENS), drawn during the
// build from StartupImage, so they always match the splash screen. The root layout links them.

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ImageResponse } from 'next/og';
import sharp from 'sharp';

import { PICTURE_FONTS } from '@/lib/pictureFont';
import { buildStartupImageName, IPHONE_SCREENS } from '@/lib/startupImages';
import StartupImage from '@/modules/dashboard/components/StartupImage/StartupImage';

type StartupImageRouteContext = {
	// The image's file name, such as 390x844-3.png.
	params: Promise<{ image: string }>;
};

// The site is a static export: every image is written once, during the build, and no other address exists.
export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => IPHONE_SCREENS.map((screen) => ({ image: buildStartupImageName(screen) }));

const MEDIA = path.join(process.cwd(), 'public', 'media');
// Amelia's size on the screen with the most pixels: 250 CSS pixels, three real ones each.
const MASCOT_SIZE = 750;
// Her lower edge fades out, as in SplashStage.scss.
const FADE = `<svg xmlns="http://www.w3.org/2000/svg" width="${MASCOT_SIZE}" height="${MASCOT_SIZE}"><defs><linearGradient id="fade" x2="0" y2="1"><stop offset="0.72"/><stop offset="0.97" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#fade)"/></svg>`;

// next/og draws a picture only from a full or a data: address, and reads no WebP: the logo goes in as it is, Amelia as a
// PNG with her lower edge faded.
const loadPictures = async () => {
	const [logo, mascot] = await Promise.all([
		readFile(path.join(MEDIA, 'dac-logo.svg')),
		sharp(path.join(MEDIA, 'amelia-knuffel-960.webp'))
			.resize(MASCOT_SIZE, MASCOT_SIZE, {
				fit: 'contain',
				background: 'transparent',
			})
			.composite([{
				input: Buffer.from(FADE),
				blend: 'dest-in',
			}])
			.png()
			.toBuffer(),
	]);

	return {
		logoUrl: `data:image/svg+xml;base64,${logo.toString('base64')}`,
		mascotUrl: `data:image/png;base64,${mascot.toString('base64')}`,
	};
};

// The pictures are the same on every image, so the build makes them once.
const PICTURES = await loadPictures();

export const GET = async (_request: Request, { params }: StartupImageRouteContext) => {
	const { image } = await params;
	const screen = IPHONE_SCREENS.find((each) => buildStartupImageName(each) === image);

	if (!screen) {
		throw new Error(`No iPhone has the startup image ${image}.`);
	}

	const { width, height, density } = screen;
	const png = new ImageResponse(
		<StartupImage
			{...screen}
			{...PICTURES}
		/>,
		{
			width: width * density,
			height: height * density,
			fonts: PICTURE_FONTS,
		},
	);
	const smallPng = await sharp(Buffer.from(await png.arrayBuffer())).png({ compressionLevel: 9 }).toBuffer();

	return new Response(new Uint8Array(smallPng), { headers: { 'Content-Type': 'image/png' } });
};
