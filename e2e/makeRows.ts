// What: the members, pages, events, conventions, claims, posts and surveys a route test starts from, made in the local
// database.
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

// A convention in Utrecht where DAC has a stand, with a number after its name: a name is unique.
export const makeConvention = (name: string): { id: number } => insertRow(`
	insert into public.conventions (name, short_name, place, has_stand)
	values (${quote(`${name} ${buildUniqueNumber()}`)}, 'Test', 'Utrecht', true)
`);

// A published con in two weeks: an event of the kind con, with its edition at the convention.
export const makeCon = (name: string, conventionId: number): { id: number } => {
	const con = insertRow(`
		insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
		values (${quote(`route-${buildUniqueNumber()}`)}, 'con', 'published', ${quote(name)}, now() + interval '14 days', now() + interval '14 days 8 hours', 'Utrecht')
	`);

	// The database makes the edition of a new con itself.
	queryDatabase(`update public.con_editions set convention_id = ${conventionId} where event_id = ${con.id}`);

	return con;
};

// An open claim of this member, with e2e/receipt.pdf as its receipt in their folder of the bucket receipts.
export const makeClaim = async (memberId: number): Promise<{ id: number }> => {
	const { url, secretKey } = readLocalSupabase();
	const receiptPath = `${memberId}/route-${buildUniqueNumber()}.pdf`;
	const receipt = readFileSync('e2e/receipt.pdf');
	const { error } = await createClient(url, secretKey).storage.from('receipts').upload(receiptPath, receipt, { contentType: 'application/pdf' });

	if (error) {
		throw error;
	}

	return insertRow(`
		insert into public.expense_claims (member_id, description, amount_cents, receipt_date, receipt_path)
		values (${memberId}, 'Treinkaartje', 1840, current_date, ${quote(receiptPath)})
	`);
};

// A news post that is still a draft.
export const makePost = (title: string): { id: number } => insertRow(`insert into public.posts (kind, title) values ('news', ${quote(title)})`);

// A survey with one page holding one open question under this key: a draft, or sent with this status.
export const makeSurvey = (title: string, questionKey: string, status: Enums<'survey_status'>): { id: number } => {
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

	return insertRow(`insert into public.surveys (title, status, sent_at, pages) values (${quote(title)}, ${quote(status)}, ${status === 'draft' ? 'null' : 'now()'}, ${quote(pages)})`);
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
