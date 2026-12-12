// The share cards: one PNG per address of the site (loadSiteAddresses), drawn from ShareCard during the build. A page,
// event or post with a photo of its own shows that photo when shared, so its card is made but not used. A route
// handler, not an opengraph-image file next to each page, because Next.js does not allow one inside the optional
// catch-all route of the pages ([[...slug]]).

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ImageResponse } from 'next/og';
import sharp from 'sharp';

import { loadSiteAddresses } from '@/data/content/livePage';
import { buildShareCardName } from '@/lib/content/buildContentUrls';
import ShareCard, { SHARE_CARD_SIZE } from '@/materials/components/ShareCard/ShareCard';

type ShareCardRouteContext = {
	// The card's file name, such as home.png.
	params: Promise<{ card: string }>;
};

// The site is a static export: every card is written once, during the build, and no other address exists. The Supabase
// client asks for fresh data on every fetch, which a static route handler may not do (force-static is not enough here,
// as it is for the pages); force-cache lets it read during the build.
export const dynamic = 'force-static';
export const dynamicParams = false;
export const fetchCache = 'force-cache';

export const generateStaticParams = async () => (await loadSiteAddresses()).map((address) => ({ card: buildShareCardName(address.path) }));

// next/og draws a picture only from a full or a data: address, and reads no WebP: the logo goes in as it is, Amelia as
// a PNG made from her photo.
const loadPictures = async () => {
	const media = path.join(process.cwd(), 'public', 'media');
	const [logo, mascot] = await Promise.all([
		readFile(path.join(media, 'dac-logo-white.svg')),
		sharp(path.join(media, 'amelia-zwaait-640.webp')).png().toBuffer(),
	]);

	return {
		logoUrl: `data:image/svg+xml;base64,${logo.toString('base64')}`,
		mascotUrl: `data:image/png;base64,${mascot.toString('base64')}`,
	};
};

export const GET = async (_request: Request, { params }: ShareCardRouteContext) => {
	const { card } = await params;
	const [addresses, pictures] = await Promise.all([loadSiteAddresses(), loadPictures()]);
	const address = addresses.find((each) => buildShareCardName(each.path) === card);

	if (!address) {
		throw new Error(`No address of the site has the share card ${card}.`);
	}

	return new ImageResponse(
		<ShareCard
			title={address.title}
			label={address.label}
			logoUrl={pictures.logoUrl}
			mascotUrl={pictures.mascotUrl}
		/>,
		SHARE_CARD_SIZE,
	);
};
