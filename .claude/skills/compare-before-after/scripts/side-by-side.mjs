// What: puts two screenshots next to each other in one image.
// Why: a difference the numbers of diff.mjs show (a gap 8 pixels smaller, a line that moved) is judged faster by eye
// with before and after side by side.
// Use: node side-by-side.mjs <before.png> <after.png> <out.png>
import { readFileSync } from 'node:fs';

import { chromium } from 'playwright-core';

const [left, right, out] = process.argv.slice(2);
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const toDataUrl = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`;

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1600, height: 600 } });

await page.setContent(`
	<body style="margin: 0; display: flex; gap: 16px; align-items: flex-start; background: #888;">
		<img src="${toDataUrl(left)}" style="width: 792px;">
		<img src="${toDataUrl(right)}" style="width: 792px;">
	</body>
`);
await page.screenshot({
	path: out,
	fullPage: true,
});
await browser.close();
console.log(`saved ${out}`);
