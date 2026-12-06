// What: uploads an image to a public bucket (the media library, event photos, the banners of team cards) at most 2000
// pixels large, together with the image in each width of IMAGE_WIDTHS, under a random name, in a folder when the bucket
// keeps one per member. Returns the path of the image itself.
// Why: the site shows each image in the width that fits the space it takes (next/image, getImageUrl.ts), so every
// width must exist. The site has no server that could make them later, so the browser makes them before the upload.
// A random name means an image nobody has used yet cannot be guessed.
// Use: const path = await uploadImage('media', file); // '3f2a….webp', with '3f2a…-640.webp' and the others beside it
//      const path = await uploadImage('card-banners', file, '12/'); // '12/3f2a….webp', in member 12's own folder

import { getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import { resizeImage } from '@/lib/resizeImage';
import { getSupabase } from '@/lib/supabase';

// Large enough for an image across a large screen at twice its sharpness.
const LONGEST_SIDE = 2000;

export const uploadImage = async (bucket: 'media' | 'event-photos' | 'card-banners', file: File, folder = ''): Promise<string> => {
	const storage = getSupabase().storage.from(bucket);
	const image = await resizeImage(file, LONGEST_SIDE, LONGEST_SIDE);
	const extension = image.name.split('.').pop()?.toLowerCase() ?? 'webp';
	const path = `${folder}${crypto.randomUUID()}.${extension}`;
	const uploads = [{ path, file: image }];

	// A file resizeImage gave back as it is (an SVG, a GIF) has no widths: Media shows it whole. The widths are drawn in
	// the format of the image, so the name of each tells the truth.
	if (image !== file) {
		for (const width of IMAGE_WIDTHS) {
			uploads.push({
				path: getImageWidthPath(path, width),
				file: await resizeImage(image, width, Infinity, image.type),
			});
		}
	}

	for (const upload of uploads) {
		const { error } = await storage.upload(upload.path, upload.file, { contentType: upload.file.type });

		if (error) {
			throw error;
		}
	}

	return path;
};
