// What: opens pages in Chrome at three widths and saves, per page and width, the computed style, the box and the text of
// every element, and a screenshot of the whole page. It also captures what opens over a story in a portal (a dialog, a
// choice list), can take steps on a page first to open it, and can sign in to the dashboard as the route tests do.
// Every page opens in a browser context of its own, and the address it came from is written as <origin>.
// Why: "it should look the same" is no proof. Two captures, one before and one after a change, show exactly which
// element changed and how (diff.mjs), and the screenshots show it to the eye (side-by-side.mjs).
// Use: node capture.mjs <out folder> [--sign-in <rank> [--role <internal role>]…] <url> [<step>…] [<url> [<step>…]]…
//      Run it from the repository folder: signed in, it reads the route tests there. A Storybook story is
//      http://localhost:6006/iframe.html?id=<story-id>&viewMode=story. Set CHROME_PATH when Chrome is not in /Applications.
//      The steps after a url run on it in that order, at every width, before it is captured:
//        --click <selector>  clicks the first element it finds: CSS, or Playwright's role=combobox, text=Opslaan …
//        --press <key>       presses a key: Escape, ArrowDown, Enter …
//        --wait <selector>   waits until the first element it finds is visible
//        --as <name>         names its files, instead of the story id or the path (to capture one page closed and open)
//      --sign-in <rank> captures dashboard paths (/dashboard/leden/) as a member of that rank (member, yakuza, oyabun …),
//      with each --role as an internal role (editor, web_developer …). It works as the route tests do: with
//      `supabase start` (the whole stack, not only the database) it makes Home and the member in the local database,
//      starts their dev server on the local Supabase, signs in with the login form, and stops the server at the end.
//      The next capture signs in as the same member, so a list of members stays the same.
//      Exit code 0: every page captured. 1: a page did not load, also not the second time (a file it is made of did not
//      come from its own server, signed in a request to the local Supabase failed, Storybook showed its error, it has not
//      one element, or a step failed); it says which. 2: wrong use.
import { spawn } from 'node:child_process';
import { mkdirSync, openSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { chromium } from 'playwright-core';

const WIDTHS = [390, 1024, 1440];
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const STEPS = new Set(['--click', '--press', '--wait']);
// What Storybook itself puts beside the root of a story; every other child of body is something the story opened.
const STORYBOOK_OWN = 'script, style, link, noscript, template, .sb-wrapper, [id^="storybook-"]';
// The class Storybook gives body once it shows the story, its error ("Couldn't find story matching …") or "No Preview".
const STORYBOOK_DONE = 'body.sb-show-main, body.sb-show-errordisplay, body.sb-show-nopreview';
// What a page is made of. Its data may fail on purpose: a story's mock answers some of it with an error, to show the
// failed state.
const PAGE_PARTS = new Set(['document', 'script', 'stylesheet', 'font']);

const [outDir, ...args] = process.argv.slice(2);
const pages = [];
let member;

const stopWithUse = (problem) => {
	console.error(`${problem}\nUse: node capture.mjs <out folder> [--sign-in <rank> [--role <role>]…] <url> [<step>…] …`);
	process.exit(2);
};

for (let index = 0; index < args.length; index++) {
	const arg = args[index];
	const value = args[index + 1];

	if (arg.startsWith('--') && value === undefined) {
		stopWithUse(`${arg} needs a value.`);
	}

	if (arg === '--sign-in') {
		member = {
			rank: value,
			roles: [],
		};
	} else if (arg === '--role') {
		(member ?? stopWithUse('--role comes after --sign-in.')).roles.push(value);
	} else if (arg === '--as') {
		(pages.at(-1) ?? stopWithUse('--as comes after its url.')).name = value;
	} else if (STEPS.has(arg)) {
		(pages.at(-1) ?? stopWithUse(`${arg} comes after its url.`)).steps.push([arg, value]);
	} else {
		pages.push({
			url: arg,
			steps: [],
		});
		continue;
	}

	index++;
}

if (!outDir || pages.length === 0) {
	stopWithUse('Give an out folder and at least one url.');
}

// A short name for the files of one page: the story id, or the path of the address.
const getPageName = (url) => {
	const address = new URL(url, 'http://localhost');
	const storyId = address.searchParams.get('id');

	if (storyId) {
		return storyId;
	}

	return address.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home';
};

const isAnswering = async (url) => {
	try {
		return (await fetch(url)).ok;
	} catch {
		return false;
	}
};

// The route tests are TypeScript that leaves the extension out of an import ('./localSupabase'). Node runs TypeScript,
// but finds such a file only with this.
const findTypeScript = () => registerHooks({
	resolve: (specifier, context, nextResolve) => {
		try {
			return nextResolve(specifier, context);
		} catch (error) {
			if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.')) {
				throw error;
			}

			return nextResolve(`${specifier}.ts`, context);
		}
	},
});

const importFromRepository = (file) => import(pathToFileURL(resolve(file)).href);

// The app as the route tests start it (playwright.config.ts): their dev server on the local Supabase, Home in its
// database (their globalSetup), and the member signed in with their signIn. Gives the browser state of that session.
const signInLikeTheRouteTests = async (browser, { rank, roles }) => {
	findTypeScript();

	// Reading the config already stops when the local Supabase does not run, or is not local.
	const { default: routes } = await importFromRepository('playwright.config.ts');
	const { default: makeHome } = await importFromRepository(routes.globalSetup);
	const { makeMember, signIn } = await importFromRepository('e2e/makeRows.ts');
	const { queryDatabase, quote } = await importFromRepository('e2e/localSupabase.ts');
	const { baseURL, locale, timezoneId } = routes.use;
	const { command, url, env, timeout } = routes.webServer;

	if (await isAnswering(url)) {
		throw new Error(`${url} already answers: the route tests or another capture run there. Stop that first.`);
	}

	makeHome();

	const name = ['compare', rank, ...roles].join('-');
	const [known] = queryDatabase(`
		select member.id, account.email from public.members as member join auth.users as account on account.id = member.auth_user_id
		where member.discord_name = ${quote(`Name ${name}`)} order by member.id limit 1
	`);
	const account = known ?? await makeMember(name, {
		rank,
		roles,
	});
	const log = join(outDir, 'dev-server.log');
	const logFile = openSync(log, 'w');
	const server = spawn(command, {
		env: {
			...process.env,
			...env,
		},
		shell: true,
		detached: true,
		stdio: ['ignore', logFile, logFile],
	});
	// The whole group: npx, and the dev server it starts.
	const stopServer = () => server.exitCode === null && process.kill(-server.pid);

	try {
		const deadline = Date.now() + timeout;

		while (!(await isAnswering(url))) {
			if (Date.now() > deadline || server.exitCode !== null) {
				throw new Error(`The dev server did not start: see ${log}.`);
			}

			await new Promise((done) => setTimeout(done, 500));
		}

		// A dev server builds a page when it is first asked for it. Asked now, the login and the pages are ready before
		// the browser waits for them.
		for (const path of ['/login/', '/dashboard/', ...pages.map((page) => page.url)]) {
			await fetch(new URL(path, baseURL), { signal: AbortSignal.timeout(timeout) }).catch((error) => {
				throw new Error(`The dev server did not build ${path}: ${error.message}. See ${log}.`);
			});
		}

		const context = await browser.newContext({
			baseURL,
			locale,
			timezoneId,
		});

		await signIn(await context.newPage(), account);

		const storageState = await context.storageState();

		await context.close();

		return {
			stopServer,
			supabaseOrigin: new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin,
			contextOptions: {
				baseURL,
				locale,
				timezoneId,
				storageState,
			},
		};
	} catch (error) {
		stopServer();
		throw error;
	}
};

// Every element of the page, or of the story with what it opened, with its computed style, its box and its own text.
const readElements = (page) => page.evaluate((storybookOwn) => {
	const root = document.querySelector('#storybook-root') ?? document.body;
	// A dialog or a choice list opens in a portal: a child of body, beside the root of the story.
	const portals = root === document.body
		? []
		: [...document.body.children].filter((child) => child !== root && !child.matches(storybookOwn));
	const rows = [];
	const rowOf = new Map();
	// A computed url() is absolute ("url(\"http://localhost:9801/media/dac-logo.svg\")"). Without the address the page
	// came from, a build served on another port captures the same.
	const withoutOrigin = (value) => value.replaceAll(`${location.origin}/`, '<origin>/');

	for (const element of [...root.querySelectorAll('*'), ...portals.flatMap((portal) => [portal, ...portal.querySelectorAll('*')])]) {
		// The badge of the dev server (next dev) is no part of the page.
		if (element.closest('nextjs-portal')) {
			continue;
		}

		rowOf.set(element, rows.length);

		const computed = getComputedStyle(element);
		const props = {};

		for (const property of computed) {
			props[property] = withoutOrigin(computed.getPropertyValue(property));
		}

		// Its own words, not those of its children, and what a field shows; the code of a script is no text.
		const isField = ['INPUT', 'TEXTAREA'].includes(element.tagName) && element.type !== 'password';
		const words = element.matches('script, style, noscript, template')
			? []
			: [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent);
		const box = element.getBoundingClientRect();

		rows.push({
			path: `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`,
			// The row of the element that holds it, -1 for none: diff.mjs follows a text up to what takes its size from it.
			parent: rowOf.get(element.parentElement) ?? -1,
			box: [box.x, box.y, box.width, box.height].map(Math.round).join(','),
			text: withoutOrigin([...words, ...(isField ? [element.value, element.placeholder] : [])].join(' ').replace(/\s+/g, ' ').trim()),
			props,
		});
	}

	return rows;
}, STORYBOOK_OWN);

// Opens a page, takes its steps and reads its elements. Says why it did not load, when it did not: a file it is made of
// that did not come from its own server, a request to the local Supabase that failed (signed in), Storybook's own error
// display, or not one element.
const capturePage = async (page, url, steps, supabaseOrigin) => {
	const failures = [];
	const handleResponse = (response) => {
		if (response.status() >= 400) {
			failures.push({ request: response.request(), why: `answer ${response.status()}` });
		}
	};
	// An aborted request is one the page itself no longer needed.
	const handleRequestFailed = (request) => {
		if (request.failure()?.errorText !== 'net::ERR_ABORTED') {
			failures.push({ request, why: request.failure()?.errorText ?? 'failed' });
		}
	};
	const findFailure = () => {
		const ownOrigin = new URL(page.url()).origin;
		const failure = failures.find(({ request }) => {
			const origin = new URL(request.url()).origin;

			return (origin === ownOrigin && PAGE_PARTS.has(request.resourceType())) || origin === supabaseOrigin;
		});

		return failure && `${failure.why} for ${failure.request.url()}`;
	};

	page.on('response', handleResponse);
	page.on('requestfailed', handleRequestFailed);

	try {
		await page.goto(url, { waitUntil: 'networkidle' });
		// Lazy pictures and fonts settle a moment after the network is quiet.
		await page.waitForTimeout(800);

		const loadFailure = findFailure();

		if (loadFailure) {
			return { problem: loadFailure };
		}

		if (await page.locator('#storybook-root').count() > 0) {
			await page.locator(STORYBOOK_DONE).waitFor();

			const error = await page.evaluate(() => (document.body.classList.contains('sb-show-main')
				? ''
				: document.querySelector('#error-message')?.textContent || 'no story to show'));

			if (error) {
				return { problem: `Storybook shows its error: ${error}` };
			}
		}

		for (const [step, value] of steps) {
			if (step === '--click') {
				await page.locator(value).first().click();
			} else if (step === '--press') {
				await page.keyboard.press(value);
			} else {
				await page.locator(value).first().waitFor();
			}
		}

		if (steps.length > 0) {
			await page.mouse.move(0, 0);
			await page.waitForTimeout(800);
		}

		const elements = await readElements(page);

		return {
			elements,
			problem: findFailure() ?? (elements.length === 0 ? 'not one element on the page' : undefined),
		};
	} finally {
		page.off('response', handleResponse);
		page.off('requestfailed', handleRequestFailed);
	}
};

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
let signedIn;

try {
	signedIn = member ? await signInLikeTheRouteTests(browser, member) : undefined;

	for (const width of WIDTHS) {
		for (const { url, steps, name = getPageName(url) } of pages) {
			// A browser context of its own for every page, so nothing a page left behind (localStorage, sessionStorage,
			// cookies, IndexedDB) changes the next one. Reduced motion: moving parts stand still, so two captures can be
			// compared. The mouse stays in the corner, so no hover shows up as a change.
			const context = await browser.newContext({
				...signedIn?.contextOptions,
				viewport: { width, height: 900 },
				reducedMotion: 'reduce',
			});
			const page = await context.newPage();

			if (signedIn) {
				// A dev server may still be building a page the first time.
				page.setDefaultTimeout(120_000);
			}

			// A server other than serve.mjs (python3 -m http.server) can drop a request when many come at once, so a page that
			// did not load gets one more try.
			const tryCapture = () => capturePage(page, url, steps, signedIn?.supabaseOrigin)
				.catch((error) => ({ problem: error.message }));
			let { elements, problem } = await tryCapture();

			if (problem) {
				console.log(`trying ${name} at ${width} again: ${problem}`);
				({ elements, problem } = await tryCapture());
			}

			if (problem) {
				throw new Error(`${name} at ${width} did not load: ${problem}`);
			}

			writeFileSync(join(outDir, `${name}-${width}.json`), JSON.stringify(elements));
			// The site scrolls inside .site-frame-scroll, not the window, so a full-page screenshot would stop at the first
			// screen. Only for the screenshot, the page grows to its whole height; the styles saved above are as they were.
			await page.addStyleTag({
				content: 'body:has(.site-frame) { block-size: auto; overflow: visible; } .site-frame-scroll { overflow: visible; } nextjs-portal { display: none; }',
			});
			await page.screenshot({
				path: join(outDir, `${name}-${width}.png`),
				fullPage: true,
			});
			console.log(`captured ${name} at ${width}: ${elements.length} elements`);
			await context.close();
		}
	}
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
} finally {
	signedIn?.stopServer();
	await browser.close();
}
