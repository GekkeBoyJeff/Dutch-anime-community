// What: Geist Bold for the pictures the build draws with next/og and sharp: its file, and the fonts next/og asks for.
// Why: the share cards and the startup images are drawn in the same type. A TTF, because next/og reads no WOFF2, which is
// what the site loads.
// Use: new ImageResponse(<ShareCard … />, { …SHARE_CARD_SIZE, fonts: PICTURE_FONTS })

import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const PICTURE_FONT_FILE = path.join(process.cwd(), 'src', 'design-system', 'Geist-Bold.ttf');

export const PICTURE_FONTS = [
	{
		name: 'Geist',
		data: await readFile(PICTURE_FONT_FILE),
		weight: 700 as const,
		style: 'normal' as const,
	},
];
