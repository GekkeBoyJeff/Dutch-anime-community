// What: makes the picture under the closing of every answer from "Berichten": DAC's leaves (the logo of the navigation,
// public/media/dac-logo-cutout.svg) and "Dutch Anime Community" in Geist Bold, dark on DAC's yellow, as a PNG at twice
// the size it is shown. It writes the PNG in base64 into supabase/functions/mail-sync/mailBanner.ts, which mail-sync
// puts inside every answer, and as public/media/mail-banner.png, which the dashboard shows where it previews a mail.
// Why: a mail app shows no SVG and often holds back a picture from the web, so the picture travels inside the mail, and
// a deployed Edge Function carries its code, not a file beside it. The yellow ground keeps it readable in a mail app with
// a dark theme, where a dark logo on a clear ground disappears.
// Use: npm run mail-banner, after the logo, the name or the yellow changes; then npm run images. GitHub deploys
// mail-sync after the merge.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

const ROOT = process.cwd();
const LOGO_FILE = path.join(ROOT, 'public', 'media', 'dac-logo-cutout.svg');
const FONT_FILE = path.join(ROOT, 'src', 'design-system', 'Geist-Bold.ttf');
const OUT_FILE = path.join(ROOT, 'supabase', 'functions', 'mail-sync', 'mailBanner.ts');
const PREVIEW_FILE = path.join(ROOT, 'public', 'media', 'mail-banner.png');

const NAME = 'Dutch Anime Community';
// DAC's yellow and the ink on it: --primary and --color-on-light in src/design-system/theme.scss.
const YELLOW = '#f5c24a';
const INK = '#1f1620';
const LOGO_COLOUR = '#2f302f';

// Sizes in pixels of the PNG, which the mail shows at half.
const HEIGHT = 160;
const RADIUS = 24;
const PADDING = 40;
const GAP = 28;
const MARK_HEIGHT = 92;
const TYPE_SIZE = 40;

const logoSvg = readFileSync(LOGO_FILE, 'utf8').replaceAll(LOGO_COLOUR, INK);
const mark = await sharp(Buffer.from(logoSvg), { density: 300 }).resize({ height: MARK_HEIGHT }).png().toBuffer();
const markSize = await sharp(mark).metadata();

const name = await sharp({
	text: {
		text: `<span foreground="${INK}">${NAME}</span>`,
		font: `Geist Bold ${TYPE_SIZE}`,
		fontfile: FONT_FILE,
		rgba: true,
		dpi: 72,
	},
}).png().toBuffer();
const nameSize = await sharp(name).metadata();

// An even width, so the picture is shown at exactly half its pixels.
const width = 2 * Math.ceil((PADDING + markSize.width + GAP + nameSize.width + PADDING) / 2);
const ground = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}"><rect width="${width}" height="${HEIGHT}" rx="${RADIUS}" fill="${YELLOW}"/></svg>`;

const banner = await sharp(Buffer.from(ground))
	.composite([
		{
			input: mark,
			left: PADDING,
			top: Math.round((HEIGHT - markSize.height) / 2),
		},
		{
			input: name,
			left: PADDING + markSize.width + GAP,
			top: Math.round((HEIGHT - nameSize.height) / 2),
		},
	])
	.png({
		compressionLevel: 9,
		palette: true,
	})
	.toBuffer();

const file = `// What: the picture under the closing of an answer: DAC's leaves and "${NAME}" on DAC's yellow,
// a PNG of ${width} by ${HEIGHT} pixels in base64, shown at half that size. mail-sync puts it inside the mail.
// Why: written by scripts/buildMailBanner.mjs (npm run mail-banner), because a deployed Edge Function carries its code,
// not a file beside it; make it again with that script, never by hand.
// Use: attachments: [{ filename: 'dutch-anime-community.png', content: MAIL_BANNER_PNG, encoding: 'base64', cid }]

export const MAIL_BANNER_WIDTH = ${Math.round(width / 2)};
export const MAIL_BANNER_HEIGHT = ${HEIGHT / 2};
export const MAIL_BANNER_PNG = '${banner.toString('base64')}';
`;

writeFileSync(OUT_FILE, file);
writeFileSync(PREVIEW_FILE, banner);
console.log(`${OUT_FILE}: ${width} by ${HEIGHT} pixels, ${banner.length} bytes`);
