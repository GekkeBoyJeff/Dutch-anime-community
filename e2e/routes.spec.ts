// The routes that may never break without anyone noticing: signing in and finishing your card, saving a page and
// publishing it, saving a post's paid partnership, handing in a claim, signing up for an event and sending a survey.
// Each starts as its own member, and looks at the end at what the database holds, not only at what the screen says.

import { expect, test } from 'playwright/test';

import { queryDatabase } from './localSupabase';
import { makeMeetup, makeMember, makePage, makePost, makeSurvey, signIn } from './makeRows';

test('a new member signs in, finishes their card and sees Start', async ({ page }) => {
	const member = await makeMember('visitor');
	const question = page.getByRole('heading', { level: 1 });

	await signIn(page, member);
	await expect(question).toContainText('Welkom bij DAC');
	await page.getByRole('link', { name: 'Beginnen' }).click();
	await page.getByLabel('Naam').fill('Nieuwe naam');
	await page.getByRole('button', { name: 'Verder' }).click();
	await page.getByText('Zwaait').click();
	await page.getByRole('button', { name: 'Verder' }).click();
	await page.getByRole('button', { name: 'Ik heb geen favoriet' }).click();
	await page.getByRole('button', { name: 'Nee, liever niet' }).click();
	await expect(question).toHaveText('Je kaart is af');
	await page.getByRole('link', { name: 'Naar Start' }).click();
	await expect(question).toContainText('Nieuwe');

	expect(queryDatabase(`select display_name, card_photo, favourite_anime, answered_card_steps from public.members where id = ${member.id}`)).toEqual([
		{
			display_name: 'Nieuwe naam',
			card_photo: 'amelia_waving',
			favourite_anime: null,
			answered_card_steps: '{name,photo,anime,notifications}',
		},
	]);
});

test('an editor changes a page, and finds the draft again', async ({ page }) => {
	const editor = await makeMember('editor', { roles: ['editor'] });
	const sitePage = makePage('Een pagina van de test');

	await signIn(page, editor);
	await page.goto(`/dashboard/inhoud/pagina/?id=${sitePage.id}`);

	// The heading of the block comes first; its buttons have a field with the same name.
	const title = page.getByRole('textbox', { name: 'Titel', exact: true }).first();

	await title.fill('Een nieuwe titel.');
	await expect(page.getByText(/Concept · opgeslagen/).filter({ visible: true })).toBeVisible();
	await page.reload();
	await expect(title).toHaveValue('Een nieuwe titel.');
});

test('the web developer publishes a page', async ({ page }) => {
	const developer = await makeMember('developer', { roles: ['web_developer'] });
	const sitePage = makePage('Een pagina om te publiceren');

	await signIn(page, developer);
	await page.goto(`/dashboard/inhoud/pagina/?id=${sitePage.id}`);
	await page.getByRole('textbox', { name: 'Titel', exact: true }).first().fill('Dit staat live.');
	await expect(page.getByText(/Concept · opgeslagen/).filter({ visible: true })).toBeVisible();
	await page.getByRole('button', { name: 'Publiceren' }).click();
	await page.getByRole('dialog').getByRole('button', { name: /publiceren/i }).click();

	await expect.poll(() => JSON.stringify(queryDatabase(`
		select version.blocks from public.pages as page join public.page_versions as version on version.id = page.live_version_id
		where page.id = ${sitePage.id}
	`))).toContain('Dit staat live.');
});

test('an editor makes a post a paid partnership, changes it and switches it off', async ({ page }) => {
	const editor = await makeMember('partner-editor', { roles: ['editor'] });
	const post = makePost('Een post van een partner');
	const paid = page.getByRole('switch', { name: 'Betaalde samenwerking' });
	const amount = page.getByLabel('Bedrag');
	const lastDay = page.getByLabel('Live tot en met');
	const readPartnership = () => queryDatabase(`select amount_cents, live_until::text from public.post_partnerships where post_id = ${post.id}`);

	await signIn(page, editor);
	await page.goto(`/dashboard/inhoud/posts/post/?id=${post.id}`);
	await page.getByRole('button', { name: 'Met een partner' }).click();
	await paid.click();
	await amount.fill('150');
	await lastDay.fill('2027-01-31');
	await expect.poll(readPartnership).toEqual([{ amount_cents: 15000, live_until: '2027-01-31' }]);

	await amount.fill('175,50');
	await expect.poll(readPartnership).toEqual([{ amount_cents: 17550, live_until: '2027-01-31' }]);

	await lastDay.fill('2027-02-14');
	await expect.poll(readPartnership).toEqual([{ amount_cents: 17550, live_until: '2027-02-14' }]);
	await page.reload();
	await expect(amount).toHaveValue('175,5');
	await expect(lastDay).toHaveValue('2027-02-14');

	await paid.click();
	await expect.poll(readPartnership).toEqual([]);
});

test('a member hands in a claim', async ({ page }) => {
	const member = await makeMember('claimer', { rank: 'stand_staff' });

	await signIn(page, member);
	await page.goto('/dashboard/jij/declaraties/nieuw/');
	await page.locator('input[type="file"]').setInputFiles('e2e/receipt.pdf');
	await page.getByLabel('Bedrag').fill('18,40');
	await page.getByLabel('Wat', { exact: true }).fill('Treinkaartje');
	await page.getByLabel('Datum op de bon').fill('2026-12-01');
	await page.getByRole('button', { name: 'Indienen' }).click();

	await expect.poll(() => queryDatabase(`select amount_cents, status from public.expense_claims where member_id = ${member.id}`)).toEqual([
		{
			amount_cents: 1840,
			status: 'open',
		},
	]);
});

test('a member signs up for an event', async ({ page }) => {
	const member = await makeMember('guest');
	const meetup = makeMeetup('Meetup van de test');

	await signIn(page, member);
	await page.goto(`/dashboard/evenementen/evenement/?id=${meetup.id}`);
	await page.getByRole('button', { name: 'Aanmelden' }).first().click();
	await page.getByRole('dialog').getByRole('button', { name: 'Aanmelden' }).click();

	await expect.poll(() => queryDatabase(`select status from public.signups where event_id = ${meetup.id} and member_id = ${member.id}`))
		.toEqual([{ status: 'signed_up' }]);
});

test('an editor sends a survey, and its results open', async ({ page }) => {
	const editor = await makeMember('sender', { roles: ['editor'] });
	const survey = makeSurvey('Een enquête om te versturen', 'question', 'draft');

	await signIn(page, editor);
	await page.goto(`/dashboard/inhoud/enquetes/bewerken/?id=${survey.id}`);
	await page.getByRole('button', { name: 'Versturen', exact: true }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Versturen', exact: true }).click();
	await expect(page).toHaveURL(`/dashboard/inhoud/enquetes/enquete/?id=${survey.id}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Een enquête om te versturen');

	expect(queryDatabase(`select status, audience from public.surveys where id = ${survey.id}`)).toEqual([
		{
			status: 'open',
			audience: 'everyone',
		},
	]);
});
