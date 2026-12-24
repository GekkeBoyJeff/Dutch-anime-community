// Opens every address of the dashboard, /voorbeeld/ and /enquete/ once, as an Oyabun who is web developer and on rows it
// makes first, and fails when a screen crashes or says it did not load; it does not prove a screen is filled well.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'playwright/test';
import type { BrowserContextOptions, Page } from 'playwright/test';

import { DASHBOARD_URL, getPagePath } from '../src/lib/dashboardModules';
import * as accessUrls from '../src/lib/urls/buildAccessUrls';
import * as appsUrls from '../src/lib/urls/buildAppsUrls';
import * as consUrls from '../src/lib/urls/buildConsUrls';
import * as contentUrls from '../src/lib/urls/buildContentUrls';
import * as eventUrls from '../src/lib/urls/buildEventUrls';
import * as memberUrls from '../src/lib/urls/buildMemberUrls';
import * as messageUrls from '../src/lib/urls/buildMessageUrls';
import * as moneyUrls from '../src/lib/urls/buildMoneyUrls';
import * as notificationUrls from '../src/lib/urls/buildNotificationUrls';
import * as ownUrls from '../src/lib/urls/buildOwnUrls';
import * as pictionaryUrls from '../src/lib/urls/buildPictionaryUrls';
import * as surveyUrls from '../src/lib/urls/buildSurveyUrls';
import type { CatalogAnime } from '../src/modules/pictionary/data/animeCatalog';

import { readLocalSupabase } from './localSupabase';
import { makeClaim, makeCon, makeConvention, makeMeetup, makeMember, makePage, makePost, makeSurvey, signIn } from './makeRows';

type DetailRows = {
	memberId: number;
	conventionId: number;
	meetupId: number;
	conId: number;
	claimId: number;
	postId: number;
	pageId: number;
	surveyId: number;
	draftSurveyId: number;
};

// The key of the survey's one question, for its page of answers.
const QUESTION_KEY = 'question';

// Anime Pictionary's catalog, whose first anime opens the page of one anime's hints.
const ANIME_CATALOG: { data: [CatalogAnime] } = JSON.parse(readFileSync('public/apps/pictionary/anime-catalog.json', 'utf8'));

// Each address in src/lib/urls that is a detail, opened on its row. The role's page opens on a role, which the database
// always has, and one anime's hints on an anime of the catalog.
const DETAILS: Record<string, (rows: DetailRows) => string> = {
	[accessUrls.ROLE_URL]: () => accessUrls.buildRoleUrl('yakuza'),
	[pictionaryUrls.PICTIONARY_ANIME_HINTS_URL]: () => pictionaryUrls.buildAnimeHintsUrl(ANIME_CATALOG.data[0].mal_id, new URLSearchParams()),
	[consUrls.CONVENTION_URL]: (rows) => consUrls.buildConventionUrl(rows.conventionId),
	[eventUrls.EVENT_PAGE_URL]: (rows) => eventUrls.buildEventPageUrl(rows.meetupId),
	[eventUrls.PACKING_URL]: (rows) => eventUrls.buildPackingUrl(rows.conId),
	[eventUrls.MY_BLOCKS_URL]: (rows) => eventUrls.buildMyBlocksUrl(rows.conId),
	[moneyUrls.CLAIM_URL]: (rows) => moneyUrls.buildClaimUrl(rows.claimId),
	[moneyUrls.EVENT_MONEY_URL]: (rows) => moneyUrls.buildEventMoneyUrl(rows.meetupId),
	[contentUrls.POST_URL]: (rows) => contentUrls.buildPostUrl(rows.postId),
	[ownUrls.OWN_CLAIM_URL]: (rows) => ownUrls.buildOwnClaimUrl(rows.claimId),
	[memberUrls.DOSSIER_URL]: (rows) => memberUrls.buildDossierUrl(rows.memberId),
	[surveyUrls.SURVEY_PAGE_URL]: (rows) => surveyUrls.buildSurveyPageUrl(rows.surveyId),
	[surveyUrls.SURVEY_ANSWERS_URL]: (rows) => surveyUrls.buildSurveyAnswersUrl(rows.surveyId, QUESTION_KEY),
};

const URL_FILES = [
	accessUrls,
	appsUrls,
	consUrls,
	contentUrls,
	eventUrls,
	memberUrls,
	messageUrls,
	moneyUrls,
	notificationUrls,
	ownUrls,
	pictionaryUrls,
	surveyUrls,
];

const URL_CONSTANTS = [
	DASHBOARD_URL,
	...URL_FILES.flatMap((urls) => Object.values(urls)).filter((value): value is string => typeof value === 'string' && value.startsWith(DASHBOARD_URL)),
];

// The addresses to open, with a name for the test: each constant (a detail on its row), the screens that exist only for
// one row (the two editors and the two screens of the site), and Help and the handbook, whose addresses stand only in the
// menu (src/lib/dashboardModules.ts).
const ADDRESSES: { name: string; build: (rows: DetailRows) => string }[] = [
	...URL_CONSTANTS.map((url) => ({
		name: url,
		build: DETAILS[url] ?? (() => url),
	})),
	{
		name: '/dashboard/inhoud/pagina/',
		build: (rows) => contentUrls.buildPageEditorUrl(rows.pageId),
	},
	{
		name: '/dashboard/inhoud/enquetes/bewerken/',
		build: (rows) => surveyUrls.buildSurveyEditorUrl(rows.draftSurveyId),
	},
	{
		name: '/voorbeeld/ of a page',
		build: (rows) => contentUrls.buildPagePreviewUrl(rows.pageId),
	},
	{
		name: '/voorbeeld/ of a post',
		build: (rows) => contentUrls.buildPostPreviewUrl(rows.postId),
	},
	{
		name: '/enquete/',
		build: (rows) => surveyUrls.buildSurveyFillUrl(rows.surveyId),
	},
	{
		name: '/dashboard/help/',
		build: () => '/dashboard/help/',
	},
	{
		name: '/dashboard/handboek/',
		build: () => '/dashboard/handboek/',
	},
];

// What a screen shows when it did not load, or when what it opens on is not there. A page of the dashboard and the
// survey on the site show an error with a retry (InlineError); Anime Pictionary, which draws its own frame, its own
// message; the preview of the site one line. A detail without its row, and a page closed to whoever looks, say it does
// not exist.
const findFailures = (page: Page) => [
	page.getByRole('alert').filter({ hasText: 'Opnieuw proberen' }),
	page.getByText('De animes laden niet'),
	page.getByText('Hier is niets om te laten zien.'),
	page.getByText(/bestaat niet/),
];

const SUPABASE_URL = readLocalSupabase().url;

let rows: DetailRows;
let signedIn: BrowserContextOptions['storageState'];

test.beforeAll(async ({ browser }) => {
	const member = await makeMember('looker', {
		rank: 'oyabun',
		roles: ['web_developer'],
	});
	const convention = makeConvention('Conventie van de test');

	rows = {
		memberId: member.id,
		conventionId: convention.id,
		meetupId: makeMeetup('Meetup van de test').id,
		conId: makeCon('Con van de test', convention.id).id,
		claimId: (await makeClaim(member.id)).id,
		postId: makePost('Post van de test').id,
		pageId: makePage('Pagina van de test').id,
		surveyId: makeSurvey('Enquête van de test', QUESTION_KEY, 'open').id,
		draftSurveyId: makeSurvey('Concept van de test', QUESTION_KEY, 'draft').id,
	};

	const page = await browser.newPage();

	await signIn(page, member);
	signedIn = await page.context().storageState();
	await page.close();
});

test('the list holds every address of the dashboard', () => {
	// A folder in src/app/dashboard with a page.tsx is an address; a folder in brackets is a group and not part of it.
	const routes = readdirSync('src/app/dashboard', { recursive: true, encoding: 'utf8' })
		.filter((file) => path.basename(file) === 'page.tsx')
		.map((file) => {
			const folders = path.dirname(file).split(path.sep).filter((folder) => folder !== '.' && !folder.startsWith('('));

			return `${DASHBOARD_URL}${folders.map((folder) => `${folder}/`).join('')}`;
		});
	const listed = ADDRESSES.map(({ build }) => getPagePath(build(rows))).filter((url) => url.startsWith(DASHBOARD_URL));

	expect([...new Set(listed)].toSorted()).toEqual(routes.toSorted());
});

for (const address of ADDRESSES) {
	test(`${address.name} opens`, async ({ browser }) => {
		const url = address.build(rows);
		const context = await browser.newContext({ storageState: signedIn });
		const page = await context.newPage();
		const crashes: string[] = [];
		const refusals: string[] = [];

		page.on('pageerror', (error) => crashes.push(error.message));
		// A loader that asks for a column or a file that is not there gets a 4xx, also where its screen shows nothing of it.
		page.on('response', (response) => {
			const isDataOrFile = /^\/(rest|storage)\/v1\//.test(new URL(response.url()).pathname);

			if (response.url().startsWith(SUPABASE_URL) && isDataOrFile && response.status() >= 400 && response.status() < 500) {
				refusals.push(`${response.status()} ${response.url()}`);
			}
		});
		await page.goto(url);
		// Every request the screen makes when it opens has been answered, so the checks below see all of them.
		await page.waitForLoadState('networkidle');
		await expect(page.getByText('De pagina laadt.')).toHaveCount(0);
		// Without a session the dashboard would have sent it to sign in.
		expect(new URL(page.url()).pathname).toBe(getPagePath(url));

		for (const failure of findFailures(page)) {
			await expect(failure).toHaveCount(0);
		}

		expect(crashes).toEqual([]);
		expect(refusals).toEqual([]);
		await context.close();
	});
}
