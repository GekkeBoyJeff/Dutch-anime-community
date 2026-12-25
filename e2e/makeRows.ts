// What: the members, pages, events, conventions, the staff of a con, claims, posts and surveys a route test starts
// from, made in the local database.
// Why: there is no seed. Every test makes its own rows with a name of its own, so it can run again and again on the same
// database, and never depends on what another test left behind.
// Use: const editor = await makeMember('editor', { roles: ['editor'] }); await signIn(page, editor);

import { readFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';
import { expect } from 'playwright/test';
import type { Page } from 'playwright/test';

import type { Enums } from '../src/types/database.types';

import { queryDatabase, quote, readLocalSupabase } from './localSupabase';

// Only for the accounts this file makes in the local database.
const PASSWORD = 'local-route-test';

// A number no earlier run used, for what must be unique: an address, a handle, a path. Eighteen digits, as a Discord id.
const buildUniqueNumber = (): string => `${Date.now()}${Math.floor(Math.random() * 100_000).toString().padStart(5, '0')}`;

// Adds one row and gives its id.
const insertRow = (sql: string): { id: number } => {
	const [row] = queryDatabase<{ id: number }>(`${sql} returning id`);

	if (!row) {
		throw new Error(`This added no row: ${sql}`);
	}

	return row;
};

export type RouteMember = {
	id: number;
	email: string;
};

type MemberOptions = {
	// Their rank in the Discord server. Defaults to an ordinary member.
	rank?: Enums<'member_rank'>;
	// Their internal roles, such as editor. Defaults to none.
	roles?: Enums<'internal_role'>[];
};

// A member with an account that can sign in with an address and a password, as the test accounts do.
export const makeMember = async (name: string, { rank = 'member', roles = [] }: MemberOptions = {}): Promise<RouteMember> => {
	const { url, secretKey } = readLocalSupabase();
	const unique = buildUniqueNumber();
	const email = `${name}-${unique}@test.invalid`;
	const { data: account, error } = await createClient(url, secretKey).auth.admin.createUser({
		email,
		password: PASSWORD,
		email_confirm: true,
	});

	if (error) {
		throw error;
	}

	const member = insertRow(`
		insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
		values (${quote(unique)}, ${quote(account.user.id)}, ${quote(`Name ${name}`)}, ${quote(name + unique)}, ${quote(rank)})
	`);

	for (const role of roles) {
		queryDatabase(`insert into public.member_internal_roles (member_id, internal_role) values (${member.id}, ${quote(role)})`);
	}

	return {
		id: member.id,
		email,
	};
};

// A page of the site that is live, with one block whose title a test can change.
export const makePage = (title: string): { id: number } => {
	const path = `/route-${buildUniqueNumber()}`;
	const blocks = JSON.stringify([
		{
			id: 'header',
			block: 'PageHeader',
			props: { heading: { title } },
		},
	]);

	const page = insertRow(`insert into public.pages (path, title) values (${quote(path)}, ${quote(title)})`);
	const version = insertRow(`insert into public.page_versions (page_id, blocks, status) values (${page.id}, ${quote(blocks)}, 'live')`);

	queryDatabase(`update public.pages set live_version_id = ${version.id} where id = ${page.id}`);

	return page;
};

// A published meetup in two weeks that everyone can sign up for.
export const makeMeetup = (name: string): { id: number } => insertRow(`
	insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
	values (${quote(`route-${buildUniqueNumber()}`)}, 'meetup', 'published', ${quote(name)}, now() + interval '14 days', now() + interval '14 days 4 hours', 'Utrecht')
`);

// A convention in Utrecht where DAC has a stand, with a number after its name (a name is unique), and one part of its
// Informatie.
export const makeConvention = (name: string): { id: number } => {
	const convention = insertRow(`
		insert into public.conventions (name, short_name, place, has_stand)
		values (${quote(`${name} ${buildUniqueNumber()}`)}, 'Test', 'Utrecht', true)
	`);

	queryDatabase(`
		insert into public.convention_practical_parts (convention_id, title, facts)
		values (${convention.id}, 'Binnenkomen', '[{"label": "Ingang", "value": "Hal 1, bij de kassa"}]')
	`);

	return convention;
};

// A published con in two weeks: an event of the kind con, with its edition at the convention and one day from 10:00 to
// 18:00 in blocks of two hours, the length an edition starts with. The event runs from that opening to that closing, as
// the steps save it.
export const makeCon = (name: string, conventionId: number): { id: number } => {
	const con = insertRow(`
		insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
		values (
			${quote(`route-${buildUniqueNumber()}`)}, 'con', 'published', ${quote(name)},
			(current_date + 14 + time '10:00') at time zone 'Europe/Amsterdam', (current_date + 14 + time '18:00') at time zone 'Europe/Amsterdam', 'Utrecht'
		)
	`);

	// The database makes the edition of a new con itself.
	queryDatabase(`update public.con_editions set convention_id = ${conventionId} where event_id = ${con.id}`);
	// A day comes with its blocks, as generate_blocks() splits it; only the event team may call that.
	queryDatabase(`
		with con_day as (
			insert into public.con_edition_days (event_id, day, opens_at, closes_at)
			values (${con.id}, current_date + 14, '10:00', '18:00')
			returning id, day
		)
		insert into public.blocks (day_id, starts_at, ends_at)
		select con_day.id, block_start, block_start + interval '2 hours'
		from con_day
		cross join generate_series((con_day.day + time '10:00') at time zone 'Europe/Amsterdam', (con_day.day + time '16:00') at time zone 'Europe/Amsterdam', interval '2 hours') as block_start
	`);

	return con;
};

// This member on the staff of this con.
export const makeStaff = (eventId: number, memberId: number): { id: number } => insertRow(`
	insert into public.staff (event_id, member_id) values (${eventId}, ${memberId})
`);

// An open claim of this member for this event, with e2e/receipt.pdf as its receipt in their folder of the bucket receipts.
export const makeClaim = async (memberId: number, eventId: number): Promise<{ id: number }> => {
	const { url, secretKey } = readLocalSupabase();
	const receiptPath = `${memberId}/route-${buildUniqueNumber()}.pdf`;
	const receipt = readFileSync('e2e/receipt.pdf');
	const { error } = await createClient(url, secretKey).storage.from('receipts').upload(receiptPath, receipt, { contentType: 'application/pdf' });

	if (error) {
		throw error;
	}

	return insertRow(`
		insert into public.expense_claims (member_id, event_id, description, amount_cents, receipt_date, receipt_path)
		values (${memberId}, ${eventId}, 'Treinkaartje', 1840, current_date, ${quote(receiptPath)})
	`);
};

// A news post that is still a draft; with a partner's name, a post with that partner. Defaults to none: "Van DAC".
export const makePost = (title: string, partnerName?: string): { id: number } => insertRow(`
	insert into public.posts (kind, title, is_with_partner, partner_name)
	values ('news', ${quote(title)}, ${partnerName !== undefined}, ${partnerName === undefined ? 'null' : quote(partnerName)})
`);

// A survey with one page holding one open question under this key: a draft, or sent with this status. Defaults to a
// survey about no con; with a con's id it is the survey after that con.
export const makeSurvey = (title: string, questionKey: string, status: Enums<'survey_status'>, conId?: number): { id: number } => {
	const pages = JSON.stringify([
		{
			key: 'page',
			title: '',
			questions: [
				{
					key: questionKey,
					kind: 'open',
					title: 'Wat vond je ervan?',
					isRequired: false,
					items: [],
					followUps: [],
				},
			],
		},
	]);

	return insertRow(`
		insert into public.surveys (title, status, sent_at, pages, event_id)
		values (${quote(title)}, ${quote(status)}, ${status === 'draft' ? 'null' : 'now()'}, ${quote(pages)}, ${conId ?? 'null'})
	`);
};

// Signs in through the form the login page has in `next dev`, and waits for the dashboard, which opens on finishing their
// card: none of these members did that yet.
export const signIn = async (page: Page, member: RouteMember) => {
	await page.goto('/login/');
	await page.getByLabel('E-mail').fill(member.email);
	await page.getByLabel('Wachtwoord').fill(PASSWORD);
	await page.getByRole('button', {
		name: 'Inloggen',
		exact: true,
	}).click();
	await expect(page).toHaveURL(/\/dashboard\//);
};
