// Opens every address of the dashboard with each tab or step its address picks, /voorbeeld/ and /enquete/ once, as an
// Oyabun who is web developer and on rows it makes first, and /account-verwijderd/ signed out; it fails when a screen
// crashes or says it did not load, and does not prove a screen is filled well.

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
import { makeClaim, makeCon, makeConvention, makeMeetup, makeMember, makePage, makePost, makeStaff, makeSurvey, signIn } from './makeRows';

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

// An address to open, with a name for the test.
type Address = {
	name: string;
	build: (rows: DetailRows) => string;
	// What its browser opens with in place of what the addresses share (the session, a desktop's screen), such as
	// `storageState: undefined` for no session. Defaults to none.
	contextOptions?: BrowserContextOptions;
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

// The parts an address picks by a name (&deel=, ?stap=), under the type in src/lib/urls that lists those names, each
// with the row it opens on. A type is gone once the test runs, so the names are written out here, and the first test
// reads the types to compare. null is a part opened in another way, which its line says.
const PARTS = {
	MemberTab: {
		// The dossier itself, in DETAILS.
		overzicht: null,
		notities: 'memberId',
		koppelingen: 'memberId',
	},
	SurveyResultsPart: {
		// The survey's page itself, in DETAILS.
		resultaten: null,
		vragen: 'surveyId',
		wie: 'surveyId',
	},
	ConventionPart: {
		// The convention's page itself, in DETAILS.
		overzicht: null,
		contacten: 'conventionId',
		informatie: 'conventionId',
		documenten: 'conventionId',
		edities: 'conventionId',
		mail: 'conventionId',
		// A tab on a phone only, opened at a phone's width in ADDRESSES.
		meer: null,
	},
	// A con has every part but "Aanmeldingen", which an event that is not a con has instead.
	EventPart: {
		// The meetup's page itself, in DETAILS.
		overzicht: null,
		programma: 'conId',
		aanmeldingen: 'meetupId',
		staff: 'conId',
		rooster: 'conId',
		informatie: 'conId',
		kosten: 'conId',
		'na-afloop': 'conId',
		enquete: 'conId',
	},
	// Finishing the card of the member who looks.
	FinishCardPlace: {
		// The address without a step, which opens on it for a member who answered nothing yet.
		welkom: null,
		naam: 'memberId',
		foto: 'memberId',
		anime: 'memberId',
		'over-jou': 'memberId',
		meldingen: 'memberId',
		// It shows only once every step is answered; routes.spec.ts goes there.
		klaar: null,
	},
	// The steps of the con, in which a published con is changed.
	NewEditionStep: {
		// The address without a con, which opens on it for a new edition.
		conventie: null,
		naam: 'conId',
		dagen: 'conId',
		programma: 'conId',
		rooster: 'conId',
		staff: 'conId',
		controleren: 'conId',
	},
} satisfies Record<string, Record<string, keyof DetailRows | null>>;

// Each part with a row as an address to open, built by the builder of the address it is part of.
const listParts = <TPart extends string>(
	url: string,
	buildUrl: (id: number, part: TPart) => string,
	parts: Record<TPart, keyof DetailRows | null>,
): Address[] => {
	const addresses: Address[] = [];

	for (const part of Object.keys(parts) as TPart[]) {
		const row = parts[part];

		if (row !== null) {
			addresses.push({
				name: `${url} ${part}`,
				build: (rows) => buildUrl(rows[row], part),
			});
		}
	}

	return addresses;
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

// The addresses to open: each constant (a detail on its row) and each part an address picks, the screens that exist
// only for one row (the two editors and the two screens of the site), Help and the handbook, whose addresses stand only
// in the menu (src/lib/dashboardModules.ts), and the page after deleting an account.
const ADDRESSES: Address[] = [
	...URL_CONSTANTS.map((url) => ({
		name: url,
		build: DETAILS[url] ?? (() => url),
	})),
	...listParts<memberUrls.MemberTab>(memberUrls.DOSSIER_URL, memberUrls.buildDossierUrl, PARTS.MemberTab),
	...listParts<surveyUrls.SurveyResultsPart>(surveyUrls.SURVEY_PAGE_URL, surveyUrls.buildSurveyPageUrl, PARTS.SurveyResultsPart),
	...listParts<consUrls.ConventionPart>(consUrls.CONVENTION_URL, consUrls.buildConventionUrl, PARTS.ConventionPart),
	...listParts<eventUrls.EventPart>(eventUrls.EVENT_PAGE_URL, eventUrls.buildEventPageUrl, PARTS.EventPart),
	...listParts<ownUrls.FinishCardPlace>(ownUrls.FINISH_CARD_URL, (_memberId, place) => ownUrls.buildFinishCardUrl(place), PARTS.FinishCardPlace),
	...listParts<eventUrls.NewEditionStep>(eventUrls.NEW_EDITION_URL, (eventId, step) => eventUrls.buildNewEditionUrl({
		eventId,
		step,
	}), PARTS.NewEditionStep),
	{
		name: `${consUrls.CONVENTION_URL} meer on a phone`,
		build: (rows) => consUrls.buildConventionUrl(rows.conventionId, 'meer'),
		// A phone's screen, narrower than the tablet in src/design-system/breakpoints.mjs.
		contextOptions: {
			viewport: {
				width: 390,
				height: 844,
			},
		},
	},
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
	{
		name: '/account-verwijderd/',
		build: () => '/account-verwijderd/',
		// It signs out whoever opens it, which would end the session the other addresses share.
		contextOptions: { storageState: undefined },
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
	// The claim and the sent survey are about the con, so its "Kosten", "Na afloop" and "Enquête" show them; the one who
	// looks is on its staff, so "Mijn blokken" shows their blocks.
	const con = makeCon('Con van de test', convention.id);

	makeStaff(con.id, member.id);

	rows = {
		memberId: member.id,
		conventionId: convention.id,
		meetupId: makeMeetup('Meetup van de test').id,
		conId: con.id,
		claimId: (await makeClaim(member.id, con.id)).id,
		postId: makePost('Post van de test').id,
		pageId: makePage('Pagina van de test').id,
		surveyId: makeSurvey('Enquête van de test', QUESTION_KEY, 'open', con.id).id,
		draftSurveyId: makeSurvey('Concept van de test', QUESTION_KEY, 'draft').id,
	};

	const page = await browser.newPage();

	await signIn(page, member);
	signedIn = await page.context().storageState();
	await page.close();
});

test('the list holds every address of the dashboard and every part an address picks', () => {
	// A folder in src/app/dashboard with a page.tsx is an address; a folder in brackets is a group and not part of it.
	const routes = readdirSync('src/app/dashboard', { recursive: true, encoding: 'utf8' })
		.filter((file) => path.basename(file) === 'page.tsx')
		.map((file) => {
			const folders = path.dirname(file).split(path.sep).filter((folder) => folder !== '.' && !folder.startsWith('('));

			return `${DASHBOARD_URL}${folders.map((folder) => `${folder}/`).join('')}`;
		});
	const listed = ADDRESSES.map(({ build }) => getPagePath(build(rows))).filter((url) => url.startsWith(DASHBOARD_URL));

	expect([...new Set(listed)].toSorted()).toEqual(routes.toSorted());

	// A type in src/lib/urls that lists names lists the parts an address picks, such as
	// `export type MemberTab = 'overzicht' | 'notities' | 'koppelingen';`.
	const partTypes: Record<string, string[]> = {};

	for (const file of readdirSync('src/lib/urls')) {
		const source = readFileSync(path.join('src/lib/urls', file), 'utf8');

		for (const [, type = '', names = ''] of source.matchAll(/^export type (\w+) = ('[^']*'(?: \| '[^']*')*);$/gm)) {
			partTypes[type] = names.replaceAll("'", '').split(' | ').toSorted();
		}
	}

	const listedParts = Object.fromEntries(Object.entries(PARTS).map(([type, parts]) => [type, Object.keys(parts).toSorted()]));

	expect(listedParts).toEqual(partTypes);
});

for (const address of ADDRESSES) {
	test(`${address.name} opens`, async ({ browser }) => {
		const url = address.build(rows);
		const context = await browser.newContext({
			storageState: signedIn,
			...address.contextOptions,
		});
		const page = await context.newPage();
		const crashes: string[] = [];
		const failedAnswers: string[] = [];

		page.on('pageerror', (error) => crashes.push(error.message));
		// Every answer of 400 or more from the local Supabase's data or files, for the message when the screen says it
		// failed. A 4xx also fails the test where its screen shows nothing of it; a 5xx does not, since the local gateway
		// now and then answers 502 when it reuses a connection that the data service has just closed.
		page.on('response', (response) => {
			const isDataOrFile = /^\/(rest|storage)\/v1\//.test(new URL(response.url()).pathname);

			if (response.url().startsWith(SUPABASE_URL) && isDataOrFile && response.status() >= 400) {
				failedAnswers.push(`${response.status()} ${response.url()}`);
			}
		});
		await page.goto(url);
		// Every request the screen makes when it opens has been answered, so the checks below see all of them.
		await page.waitForLoadState('networkidle');
		await expect(page.getByText('De pagina laadt.')).toHaveCount(0);
		// Without a session the dashboard would have sent it to sign in.
		expect(new URL(page.url()).pathname).toBe(getPagePath(url));

		// toHaveText([]) passes as toHaveCount(0) does, but a failure prints the text it found.
		for (const failure of findFailures(page)) {
			await expect(failure, `The screen says it failed, as below; answers with an error: ${failedAnswers.join(', ') || 'none'}`).toHaveText([]);
		}

		expect(crashes).toEqual([]);
		expect(failedAnswers.filter((answer) => answer.startsWith('4'))).toEqual([]);
		await context.close();
	});
}
