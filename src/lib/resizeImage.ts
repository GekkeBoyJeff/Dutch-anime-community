// What: redraws an image in the browser so it fits inside a width and a height, saved as WebP, or as JPEG in a browser
// that cannot write WebP (Safari; a PNG, which may be see-through, then stays a PNG).
// Why: a photo from a phone is often 3 to 8 MB, and the site has no server that could make it smaller afterwards (it is
// a static export), so the browser does it before the upload. uploadImage() makes an image's widths with it; a receipt
// is made smaller with it, large enough to read the small print.
// Use: const receipt = await resizeImage(file, 2000, 2000);
//      const imageAt640 = await resizeImage(image, 640, Infinity, image.type);

// From 0 to 1. At 0.8 an image is hard to tell from the original.
const QUALITY = 0.8;
// Only these are redrawn. An SVG is sharp at any size already, a GIF may move, and a PDF or HEIC goes up as it is.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// The ending of a file's name for each type.
const EXTENSIONS: Record<string, string> = {
	'image/webp': 'webp',
	'image/jpeg': 'jpg',
	'image/png': 'png',
};

// canvas.toBlob reports through a callback; this waits for it.
const writeCanvas = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => {
	canvas.toBlob(resolve, type, QUALITY);
});

// Returns the image redrawn at most maxWidth wide and maxHeight high, never larger than it is, as a file whose name
// ends in its type (holiday.png → holiday.webp). `type` asks for one format, so the widths of an image share the format
// of its original; without it, the best one the browser writes. A file that is no image, or that the browser cannot
// read (a damaged one, or another format under a .jpg name), comes back as it is.
export const resizeImage = async (file: File, maxWidth: number, maxHeight: number, type?: string): Promise<File> => {
	if (!IMAGE_TYPES.includes(file.type)) {
		return file;
	}

	// The canvas drops the file's rotation note (EXIF), so a phone photo is turned upright while it is read.
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	} catch {
		return file;
	}

	const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	// A browser that cannot write WebP hands back a PNG without saying so. JPEG is the next best, but it has no
	// transparency, so a PNG stays a PNG.
	let resized = await writeCanvas(canvas, type ?? 'image/webp');
	if (!type && resized?.type !== 'image/webp') {
		resized = await writeCanvas(canvas, file.type === 'image/png' ? 'image/png' : 'image/jpeg');
	}

	if (!resized) {
		return file;
	}

	const name = file.name.replace(/\.[^.]+$/, '');

	return new File([resized], `${name}.${EXTENSIONS[resized.type] ?? 'webp'}`, { type: resized.type });
};
