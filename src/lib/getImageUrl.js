// What: the image loader of next/image (images.loaderFile in next.config.mjs): the address of an image at one width.
// Why: next/image lists an image at several widths in its srcset and asks this function for the file of each. The site
// is a static export without the image server of Next.js, so the widths are files made ahead of time
// (imageWidths.mjs); this gives the one for the width asked.
// Use: next/image calls it for every picture Media shows with a size. A picture without widths (an SVG, a Discord
// avatar) is passed as `unoptimized`, which skips the loader.

// 'use client': next/image calls the loader in the browser too.
'use client';

import type { ImageLoaderProps } from 'next/image';

import { getImageWidthPath } from '@/lib/imageWidths.mjs';

const getImageUrl = ({ src, width }: ImageLoaderProps): string => getImageWidthPath(src, width);

export default getImageUrl;
