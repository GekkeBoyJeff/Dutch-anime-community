// What: puts images in Storage and takes them out. uploadImage uploads an image to a public bucket (the media library,
// event photos, the logos of conventions) at most 2000 pixels large, together with the image in each width of IMAGE_WIDTHS, under a random name,
// and returns the path of the image itself. storePickedImage
// gives the path for what an image field holds (PickedImage), uploading a file just picked. removeImage removes an
// image with its widths. uploadReceipt uploads a receipt or an invoice into the private bucket receipts, and
// removeReceipt removes one.
// Why: the site shows each image in the width that fits the space it takes (next/image, getImageUrl.js), so every
// width must exist. The site has no server that could make them later, so the browser makes them before the upload.
// A random name means an image nobody has used yet cannot be guessed. Every form that stores or replaces an image does
// it the same way, and a file nothing points at any more is removed: it is shown nowhere, and a receipt can hold
// personal data.
// Use: const path = await uploadImage('media', file); // '3f2a….webp', with '3f2a…-640.webp' and the others beside it
//      const path = await storePickedImage('event-photos', draft.photo); // the new path, the kept one, or null
//      await removeImage('event-photos', oldPath); // once no row points at it
//      const path = await uploadReceipt(`${memberId}/`, file); // '12/3f2a….jpg' in the bucket receipts
//      await removeReceipt(oldPath); // once no row points at it

import { getSupabase } from '@/data/supabase';
import { getImagePaths, getImageWidthPath, IMAGE_WIDTHS } from '@/lib/imageWidths.mjs';
import { resizeImage } from '@/lib/resizeImage';

// The public buckets whose images have widths.
type ImageBucket = 'media' | 'event-photos' | 'convention-logos';

// An image in a form's image field: one already in Storage, or a file just picked that is not uploaded yet.
export type PickedImage = {
	// Where the stored image is in its bucket. Defaults to none: a file was just picked.
	path?: string;
	// The file just picked, uploaded when the form is saved. Defaults to none: the image is already stored.
	file?: File;
	// What the field shows: the stored image's address, or a preview of the picked file made in the browser.
	previewUrl: string;
};

// Large enough for an image across a large screen at twice its sharpness.
const LONGEST_SIDE = 2000;

export const uploadImage = async (bucket: ImageBucket, file: File): Promise<string> => {
	const storage = getSupabase().storage.from(bucket).throwOnError();
	const image = await resizeImage(file, LONGEST_SIDE, LONGEST_SIDE);
	const extension = image.name.split('.').pop()?.toLowerCase() ?? 'webp';
	const path = `${crypto.randomUUID()}.${extension}`;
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

	try {
		for (const upload of uploads) {
			await storage.upload(upload.path, upload.file, { contentType: upload.file.type });
		}
	} catch (error) {
		// The caller never gets the path of an image that is only partly there, so it is taken out here.
		await removeImage(bucket, path);
		throw error;
	}

	return path;
};

// The path a row points at for what an image field holds: a file just picked is uploaded (uploadImage), an image already
// stored keeps its path, and an empty field gives null.
export const storePickedImage = async (bucket: ImageBucket, picked: PickedImage | undefined): Promise<string | null> => {
	if (picked?.file) {
		return uploadImage(bucket, picked.file);
	}

	return picked?.path ?? null;
};

// Removes an image with its widths, once no row points at it: the one a save replaced, the one a failed save had just
// uploaded, or the part of one that did go up before its upload failed. Its error is not checked: no row points at the file, and a file left in Storage is shown nowhere, so
// saying the save or the removal failed would be wrong.
export const removeImage = async (bucket: ImageBucket, path: string): Promise<void> => {
	await getSupabase().storage.from(bucket).remove(getImagePaths(path));
};

// A receipt is a picture or a pdf of at most 10 MB, as the receipts bucket allows.
export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

// Uploads a receipt or an invoice into a folder of the private bucket receipts and returns its path. A photo is made
// smaller first, still large enough to read the small print; a PDF goes up as it is. It has no widths: the bucket is
// private, and the dashboard opens a receipt through a signed link.
export const uploadReceipt = async (folder: string, file: File): Promise<string> => {
	const receipt = await resizeImage(file, 2000, 2000);
	const extension = receipt.name.split('.').pop()?.toLowerCase() ?? 'jpg';
	const path = `${folder}${crypto.randomUUID()}.${extension}`;

	await getSupabase().storage.from('receipts').throwOnError().upload(path, receipt, { contentType: receipt.type });

	return path;
};

// Removes one receipt or invoice from the private bucket receipts, once no row points at it. It has no widths, and its
// error is not checked, for the reason removeImage gives.
export const removeReceipt = async (path: string): Promise<void> => {
	await getSupabase().storage.from('receipts').remove([path]);
};
