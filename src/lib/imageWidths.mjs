// What: the widths every image is kept in besides its original, and the name of the file at each width.
// Why: a browser picks the smallest file that is sharp enough for the space an image takes, so each image exists in a
// few widths. The files are made where the image comes from (an upload in the dashboard: uploadImage.ts; an image in
// public/media: scripts/makeImageWidths.mjs), and the site points at them through the image loader (getImageUrl.ts).
// All of them, and next.config.mjs, read the widths and the names from here. The database cannot import this file: the
// checks that keep a Pictionary picture a hint shows (private.is_pictionary_picture_used) and the delete policy of the
// media bucket know a width by the same "-<width>" before the extension, so a change to that name changes those
// checks too. A .mjs file, like breakpoints.mjs, because next.config.mjs and the
// script are plain JavaScript.
// Use: getImageWidthPath('/media/dac-meetup.webp', 640) → '/media/dac-meetup-640.webp'

// From a logo-sized image to an image across a large screen. The two smallest serve avatars and icons; next.config.mjs
// passes them to Next.js as `imageSizes` and the rest as `deviceSizes`.
export const IMAGE_WIDTHS = [96, 192, 384, 640, 960, 1280, 1920];

// The file of an image at one width: its name with the width before the extension. The JSDoc types tell TypeScript what
// this plain JavaScript takes and gives.
/** @type {(path: string, width: number) => string} */
export const getImageWidthPath = (path, width) => path.replace(/(\.[a-z0-9]+)$/i, `-${width}$1`);

// Every file of an image: the original and each width, to remove or copy them together.
/** @type {(path: string) => string[]} */
export const getImagePaths = (path) => [path, ...IMAGE_WIDTHS.map((width) => getImageWidthPath(path, width))];
