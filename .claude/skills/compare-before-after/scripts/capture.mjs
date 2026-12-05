// What: opens pages in Chrome at three widths and saves, per page and width, the computed style and the box of every
// element, and a screenshot of the whole page.
// Why: "it should look the same" is no proof. Two captures, one before and one after a change, show exactly which
// element changed and how (diff.mjs), and the screenshots show it to the eye (side-by-side.mjs).
// Use: node capture.mjs <out folder> <url> [<url> …]
//      A Storybook story is http://localhost:6006/iframe.html?id=<story-id>&viewMode=story. Set CHROME_PATH when Chrome
//      is not in /Applications.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium } from 'playwright-core';

const [outDir, ...urls] = process.argv.slice(2);
const WIDTHS = [390, 1024, 1440];
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// A short name for the files of one page: the story id, or the path of the address.
const getPageName = (url) => {
	const address = new URL(url);
	const storyId = address.searchParams.get('id');

	if (storyId) {
		return storyId;
	}

	return address.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home';
};

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });

for (const width of WIDTHS) {
	// Reduced motion: moving parts stand still, so two captures can be compared. The mouse stays in the corner, so no
	// hover shows up as a change.
	const context = await browser.newContext({
		viewport: { width, height: 900 },
		reducedMotion: 'reduce',
	});
	const page = await context.newPage();

	for (const url of urls) {
		const name = getPageName(url);

		await page.goto(url, { waitUntil: 'networkidle' });
		// Lazy pictures and fonts settle a moment after the network is quiet.
		await page.waitForTimeout(800);

		const elements = await page.evaluate(() => {
			const root = document.querySelector('#storybook-root') ?? document.body;
			const rows = [];

			for (const element of root.querySelectorAll('*')) {
				const computed = getComputedStyle(element);
				const props = {};

				for (const property of computed) {
					props[property] = computed.getPropertyValue(property);
				}

				const box = element.getBoundingClientRect();
				rows.push({
					path: `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`,
					box: [box.x, box.y, box.width, box.height].map(Math.round).join(','),
					props,
				});
			}

			return rows;
		});

		writeFileSync(join(outDir, `${name}-${width}.json`), JSON.stringify(elements));
		// The site scrolls inside .page-frame-scroll, not the window, so a full-page screenshot would stop at the first
		// screen. Only for the screenshot, the page grows to its whole height; the styles saved above are as they were.
		await page.addStyleTag({
			content: 'body:has(.page-frame) { block-size: auto; overflow: visible; } .page-frame-scroll { overflow: visible; }',
		});
		await page.screenshot({
			path: join(outDir, `${name}-${width}.png`),
			fullPage: true,
		});
		console.log(`captured ${name} at ${width}: ${elements.length} elements`);
	}

	await context.close();
}

await browser.close();
