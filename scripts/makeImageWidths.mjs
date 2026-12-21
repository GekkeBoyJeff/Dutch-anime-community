// What: makes every image in public/media in each width of IMAGE_WIDTHS (src/lib/imageWidths.mjs), next to it:
// dac-meetup.webp → dac-meetup-96.webp … dac-meetup-1920.webp. A width file whose image is gone is removed.
// Why: the site's image loader (src/lib/getImageUrl.ts) points a browser at the width it needs, so that file must
// exist. An image uploaded in the dashboard gets its widths at the upload (uploadImage.ts); an image in the repository
// gets them here. The files go into git, like the image itself.
// Use: after adding an image to public/media, or replacing one under a new name (public/.htaccess lets a browser keep a
// picture for a year): npm run images

import { readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import sharp from 'sharp';

import { getImageWidthPath, IMAGE_WIDTHS } from '../src/lib/imageWidths.mjs';

const FOLDER = 'public/media';
// From 0 to 100. At 75 an image is hard to tell from the original, at a fraction of its size.
const QUALITY = 75;
// An SVG is sharp at any size and a GIF may move: they stay as they are.
const IMAGE_FILE = /\.(webp|jpe?g|png)$/i;
// A file this script made: a name ending in a dash and a number, also a width that IMAGE_WIDTHS no longer has, so
// it is removed instead of taken for an image. An image's own name therefore never ends in a dash and a number
// (dcc-2024-groep.webp is fine, dcc-2024.webp is not).
const WIDTH_FILE = /-\d+\.[a-z0-9]+$/i;

const names = await readdir(FOLDER);
const images = names.filter((name) => IMAGE_FILE.test(name) && !WIDTH_FILE.test(name));
const madeNames = new Set();

for (const image of images) {
	// A width file keeps the format of its image, so its name tells the truth: 'jpg' is called 'jpeg' in sharp.
	const format = image.split('.').pop().toLowerCase().replace('jpg', 'jpeg');

	for (const width of IMAGE_WIDTHS) {
		const name = getImageWidthPath(image, width);
		madeNames.add(name);
		// Never wider than the image itself: a narrower image is saved at its own width under this name, so every width
		// the loader can ask for exists.
		await sharp(join(FOLDER, image))
			.resize({
				width,
				withoutEnlargement: true,
			})
			.toFormat(format, { quality: QUALITY })
			.toFile(join(FOLDER, name));
	}
}

const leftOver = names.filter((name) => WIDTH_FILE.test(name) && !madeNames.has(name));
for (const name of leftOver) {
	await unlink(join(FOLDER, name));
}

console.log(`makeImageWidths: ${images.length} images in ${IMAGE_WIDTHS.length} widths; ${leftOver.length} old width files removed.`);
