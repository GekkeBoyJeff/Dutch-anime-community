// The routes that may never break without anyone noticing: signing in and finishing your card, saving a page and
// publishing it, saving a post's paid partnership, opening a post again and seeing what was saved, handing in a claim,
// adding a cost on an event's "Kosten" tab and changing it, signing up for an event, planning one with a private
// address, sending a survey, and three kinds of dialog that stay open while their save runs.
// Each starts as its own member, and looks at the end at what the database holds, not only at what the screen says.

import { expect, test } from 'playwright/test';

import { queryDatabase } from './localSupabase';
import { makeClaim, makeMeetup, makeMember, makePage, makePost, makeSurvey, signIn } from './makeRows';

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

test('an editor whose screen is older changes the title, and the paid partnership a colleague set stays', async ({ browser }) => {
	const post = makePost('Een post van twee redacteuren', 'Een partner');
	const readPartnership = () => queryDatabase(`select amount_cents, live_until::text from public.post_partnerships where post_id = ${post.id}`);
	const readPost = () => queryDatabase(`select title, intro from public.posts where id = ${post.id}`);
	const openPost = async (name) => {
		const context = await browser.newContext();
		const page = await context.newPage();

		await signIn(page, await makeMember(name, { roles: ['editor'] }));
		await page.goto(`/dashboard/inhoud/posts/post/?id=${post.id}`);
		await expect(page.getByRole('switch', { name: 'Betaalde samenwerking' })).toBeVisible();

		return page;
	};
	const older = await openPost('older-screen');
	const payer = await openPost('payer');

	await payer.getByRole('switch', { name: 'Betaalde samenwerking' }).click();
	await payer.getByLabel('Bedrag').fill('150');
	await payer.getByLabel('Live tot en met').fill('2027-01-31');
	await expect.poll(readPartnership).toEqual([{ amount_cents: 15000, live_until: '2027-01-31' }]);

	// The second change is saved only after the first save is done, so the partnership is read after the whole of it.
	await older.getByRole('textbox', { name: 'Titel' }).fill('Een nieuwe titel');
	await expect.poll(readPost).toEqual([{ title: 'Een nieuwe titel', intro: '' }]);
	await older.getByRole('textbox', { name: 'Korte beschrijving' }).fill('Een korte beschrijving');
	await expect.poll(readPost).toEqual([{ title: 'Een nieuwe titel', intro: 'Een korte beschrijving' }]);
	expect(readPartnership()).toEqual([{ amount_cents: 15000, live_until: '2027-01-31' }]);

	await older.reload();
	await expect(older.getByLabel('Bedrag')).toHaveValue('150');
	await older.getByLabel('Bedrag').fill('200');
	await expect.poll(readPartnership).toEqual([{ amount_cents: 20000, live_until: '2027-01-31' }]);

	// The payer's screen still shows 150: their own changes leave the 200 alone, and switching it off removes it.
	await payer.getByRole('textbox', { name: 'Titel' }).fill('Een titel van de betaler');
	await expect.poll(readPost).toEqual([expect.objectContaining({ title: 'Een titel van de betaler' })]);
	await payer.getByRole('textbox', { name: 'Korte beschrijving' }).fill('Een beschrijving van de betaler');
	await expect.poll(readPost).toEqual([{ title: 'Een titel van de betaler', intro: 'Een beschrijving van de betaler' }]);
	expect(readPartnership()).toEqual([{ amount_cents: 20000, live_until: '2027-01-31' }]);
	await payer.getByRole('switch', { name: 'Betaalde samenwerking' }).click();
	await expect.poll(readPartnership).toEqual([]);

	await older.context().close();
	await payer.context().close();
});

test('an editor opens a post again from the list at once, and sees what they saved', async ({ page }) => {
	const editor = await makeMember('reopener', { roles: ['editor'] });
	const post = makePost('Een post om opnieuw te openen', 'Een partner');
	const link = page.locator(`a[href="/dashboard/inhoud/posts/post/?id=${post.id}"]`);
	const title = page.getByRole('textbox', { name: 'Titel' });
	const amount = page.getByLabel('Bedrag');
	const readPost = () => queryDatabase(`select title, intro from public.posts where id = ${post.id}`);
	const readPartnership = () => queryDatabase(`select amount_cents from public.post_partnerships where post_id = ${post.id}`);

	await signIn(page, editor);
	await page.goto('/dashboard/inhoud/posts/');
	await link.click();
	await title.fill('Een titel van net');
	await page.getByRole('switch', { name: 'Betaalde samenwerking' }).click();
	await amount.fill('150');
	await page.getByLabel('Live tot en met').fill('2027-01-31');
	await expect.poll(readPost).toEqual([{ title: 'Een titel van net', intro: '' }]);
	await expect.poll(readPartnership).toEqual([{ amount_cents: 15000 }]);

	// Opened again at once, the post still counts as fresh in its cache (FRESH_FOR in src/data/createQueryClient.ts), so
	// it opens from the cache without loading again.
	await page.goBack();
	await link.click();
	await expect(title).toHaveValue('Een titel van net');
	await expect(amount).toHaveValue('150');
	await page.getByRole('textbox', { name: 'Korte beschrijving' }).fill('Een korte beschrijving');
	await expect.poll(readPost).toEqual([{ title: 'Een titel van net', intro: 'Een korte beschrijving' }]);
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

test('someone of the event team with Geld adds a cost on the Kosten tab and changes its amount', async ({ page }) => {
	const member = await makeMember('cost-keeper', {
		rank: 'event_manager',
		roles: ['treasurer'],
	});
	const meetup = makeMeetup('Meetup met kosten');
	// The panel by its title: the toast after a save is a dialog too.
	const panel = page.getByRole('dialog', { name: /^Kosten (toevoegen|aanpassen)$/ });
	const row = page.getByRole('listitem').filter({ hasText: 'Zaalhuur van de test' });
	const readCosts = () => queryDatabase(`select description, amount_cents from public.costs where event_id = ${meetup.id}`);

	await signIn(page, member);
	await page.goto(`/dashboard/evenementen/evenement/?id=${meetup.id}&deel=kosten`);
	await page.getByRole('button', { name: 'Kosten toevoegen', exact: true }).click();
	await panel.getByLabel('Bedrag').fill('12,50');
	await panel.getByLabel('Wat', { exact: true }).fill('Zaalhuur van de test');
	await panel.getByRole('button', { name: 'Standhuur', exact: true }).click();
	await panel.getByRole('button', { name: 'Toevoegen', exact: true }).click();
	await expect(panel).toHaveCount(0);
	await expect(row).toContainText('€ 12,50');
	expect(readCosts()).toEqual([{ description: 'Zaalhuur van de test', amount_cents: 1250 }]);

	await row.getByRole('button').click();
	// Typed before the panel has put the focus in its first field, the new amount lands behind the old one.
	await expect(panel.getByLabel('Bedrag')).toBeFocused();
	await panel.getByLabel('Bedrag').fill('15');
	await panel.getByRole('button', { name: 'Opslaan', exact: true }).click();
	await expect(panel).toHaveCount(0);
	await expect(row).toContainText('€ 15,00');
	expect(readCosts()).toEqual([{ description: 'Zaalhuur van de test', amount_cents: 1500 }]);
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

test('an event manager plans an event with a private address, changes it and removes it', async ({ page }) => {
	const manager = await makeMember('address-manager', { rank: 'event_manager' });
	const privateAddress = page.getByRole('switch', { name: 'Het adres pas na aanmelden' });
	const address = page.getByRole('textbox', { name: 'Adres', exact: true });
	// The events this manager made, each with its address.
	const readEvents = () => queryDatabase(`
		select event.id, address.address from public.events as event left join public.event_addresses as address on address.event_id = event.id
		where event.created_by = ${manager.id}
	`);
	const openEvent = () => page.goto(`/dashboard/evenementen/plannen/?id=${readEvents()[0]?.id}`);

	await signIn(page, manager);
	await page.goto('/dashboard/evenementen/plannen/');
	await page.getByRole('textbox', { name: 'Naam', exact: true }).fill('Spelletjes bij iemand thuis');
	await page.getByLabel('Datum', { exact: true }).fill('2027-02-14');
	await page.getByLabel('Begint om', { exact: true }).fill('14:00');
	await page.getByRole('textbox', { name: 'Plek', exact: true }).fill('Utrecht');
	await privateAddress.click();
	await address.fill('Dorpsstraat 1, Utrecht');
	await page.getByRole('button', { name: 'Opslaan als concept' }).click();
	await expect(page).toHaveURL('/dashboard/evenementen/concepten/');
	expect(readEvents()).toEqual([{ id: expect.any(Number), address: 'Dorpsstraat 1, Utrecht' }]);

	await openEvent();
	await expect(address).toHaveValue('Dorpsstraat 1, Utrecht');
	await address.fill('Kerkstraat 9, Utrecht');
	await page.getByRole('button', { name: 'Opslaan', exact: true }).click();
	await expect(page).toHaveURL('/dashboard/evenementen/concepten/');
	expect(readEvents()).toEqual([{ id: expect.any(Number), address: 'Kerkstraat 9, Utrecht' }]);

	await openEvent();
	await expect(address).toHaveValue('Kerkstraat 9, Utrecht');
	await privateAddress.click();
	await page.getByRole('button', { name: 'Opslaan', exact: true }).click();
	await expect(page).toHaveURL('/dashboard/evenementen/concepten/');
	expect(readEvents()).toEqual([{ id: expect.any(Number), address: null }]);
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

// Holds every request to this address until the test lets it go, as a save that is still on its way. It gives the
// function that lets them go: with true they fail, as when the connection drops.
const holdRequests = async (page, url) => {
	let release;
	const released = new Promise((resolve) => {
		release = resolve;
	});

	await page.route(url, async (route) => {
		const isFailing = await released;

		await (isFailing ? route.abort() : route.continue());
	});

	return release;
};

// Presses the main button of the open dialog and, in the same task, Escape: before the save's isPending reaches the
// dialog, which happens only after the browser's next task.
const pressThenEscape = (page, label) => page.evaluate((buttonLabel) => {
	const buttons = [...document.querySelectorAll('[role="dialog"] button')];

	buttons.find((button) => button.textContent.trim() === buttonLabel).click();
	document.dispatchEvent(new KeyboardEvent('keydown', {
		key: 'Escape',
		bubbles: true,
	}));
}, label);

// Every other way to close: the cross or the cancel button when it has one, Escape, and a click beside it.
const tryToClose = async (page, dialog) => {
	for (const name of ['Sluiten', 'Annuleren']) {
		const button = dialog.getByRole('button', {
			name,
			exact: true,
		});

		if (await button.isVisible()) {
			await button.click();
		}
	}

	await page.keyboard.press('Escape');
	await page.mouse.click(4, 4);
};

test('the cost drawer stays open while its save runs, and after a save that fails', async ({ page }) => {
	const member = await makeMember('cost-holder', {
		rank: 'event_manager',
		roles: ['treasurer'],
	});
	const meetup = makeMeetup('Meetup met een kostenla die wacht');
	const panel = page.getByRole('dialog', { name: 'Kosten toevoegen' });
	const readCosts = () => queryDatabase(`select description from public.costs where event_id = ${meetup.id}`);

	await signIn(page, member);
	await page.goto(`/dashboard/evenementen/evenement/?id=${meetup.id}&deel=kosten`);
	await page.getByRole('button', { name: 'Kosten toevoegen', exact: true }).click();
	await panel.getByLabel('Bedrag').fill('12,50');
	await panel.getByLabel('Wat', { exact: true }).fill('Zaalhuur die wacht');
	await panel.getByRole('button', { name: 'Standhuur', exact: true }).click();

	const failSave = await holdRequests(page, '**/rest/v1/costs*');

	await pressThenEscape(page, 'Toevoegen');
	await expect(panel).toBeVisible();
	await tryToClose(page, panel);
	await expect(panel).toBeVisible();
	failSave(true);
	await expect(page.getByText('Niet opgeslagen. Probeer het opnieuw.')).toBeVisible();
	await expect(panel.getByLabel('Wat', { exact: true })).toHaveValue('Zaalhuur die wacht');
	expect(readCosts()).toEqual([]);

	await page.unroute('**/rest/v1/costs*');
	const letSave = await holdRequests(page, '**/rest/v1/costs*');

	await pressThenEscape(page, 'Toevoegen');
	await tryToClose(page, panel);
	await expect(panel).toBeVisible();
	letSave(false);
	await expect(panel).toHaveCount(0);
	expect(readCosts()).toEqual([{ description: 'Zaalhuur die wacht' }]);
});

test('signing up in the sheet on a phone stays open while it saves', async ({ page }) => {
	const member = await makeMember('phone-guest');
	const meetup = makeMeetup('Meetup om op een telefoon voor aan te melden');
	const sheet = page.getByRole('dialog', { name: 'Aanmelden voor Meetup om op een telefoon voor aan te melden' });

	await page.setViewportSize({
		width: 390,
		height: 844,
	});
	await signIn(page, member);
	await page.goto(`/dashboard/evenementen/evenement/?id=${meetup.id}`);
	await page.getByRole('button', { name: 'Aanmelden' }).first().click();

	const letSave = await holdRequests(page, '**/rest/v1/rpc/sign_up*');

	await pressThenEscape(page, 'Aanmelden');
	await expect(sheet).toBeVisible();
	await tryToClose(page, sheet);

	// A swipe down, with the mouse: Base UI's sheet takes it as a finger.
	const box = await sheet.boundingBox();

	await page.mouse.move(box.x + box.width / 2, box.y + 8);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height, { steps: 8 });
	await page.mouse.up();
	await expect(sheet).toBeVisible();
	letSave(false);
	await expect(sheet).toHaveCount(0);
	await expect(page.getByRole('dialog', { name: 'Je staat erop!' })).toBeVisible();
	expect(queryDatabase(`select status from public.signups where event_id = ${meetup.id} and member_id = ${member.id}`))
		.toEqual([{ status: 'signed_up' }]);
});

test('approving a claim in the panel over the list stays open while it saves', async ({ page }) => {
	const treasurer = await makeMember('claim-approver', {
		rank: 'event_manager',
		roles: ['treasurer'],
	});
	const claimantName = `claimant${Date.now()}`;
	const claimant = await makeMember(claimantName, { rank: 'stand_staff' });
	const meetup = makeMeetup('Meetup met een declaratie');
	const claim = await makeClaim(claimant.id, meetup.id);
	const panel = page.getByRole('dialog', { name: /18,40/ });

	// Below the desktop width the panel is a dialog over the list.
	await page.setViewportSize({
		width: 834,
		height: 1112,
	});
	await signIn(page, treasurer);
	await page.goto('/dashboard/geld/declaraties/');
	await page.getByRole('button').filter({ hasText: `Name ${claimantName}` }).click();
	await expect(panel).toBeVisible();

	const letSave = await holdRequests(page, '**/rest/v1/rpc/approve_expense_claim*');

	await pressThenEscape(page, 'Goedkeuren');
	await expect(panel).toBeVisible();
	await tryToClose(page, panel);
	await expect(panel).toBeVisible();
	letSave(false);
	await expect(panel).toHaveCount(0);
	expect(queryDatabase(`select status from public.expense_claims where id = ${claim.id}`)).toEqual([{ status: 'approved' }]);
});
