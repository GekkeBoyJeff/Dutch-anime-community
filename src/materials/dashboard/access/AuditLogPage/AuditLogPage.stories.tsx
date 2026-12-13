// Storybook stories for AuditLogPage: "Beheer › Logboek" with steps of every module, as the audit log answers (Default),
// an empty log (Empty), and the log when loading fails (Failed). Mock Service Worker answers the steps and the members
// they name.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import AuditLogPage from './AuditLogPage';

// The steps, newest first, as the audit log gives them, each with the module the database names for its action. The
// lifted ban has no member who did it: Amelia lifts a ban after the unban server.
const STEPS = [
	{
		id: 58,
		created_at: '2026-12-10T19:30:00Z',
		action: 'module_access_changed',
		module: 'manage',
		actor_member_id: 1,
		subject_member_id: null,
		details: {
			rank: 'yakuza',
			module: 'money',
			from: 'none',
			to: 'read',
		},
	},
	{
		id: 57,
		created_at: '2026-12-10T19:25:00Z',
		action: 'internal_role_granted',
		module: 'manage',
		actor_member_id: 1,
		subject_member_id: 2,
		details: { internal_role: 'treasurer' },
	},
	{
		id: 56,
		created_at: '2026-12-09T21:10:00Z',
		action: 'warn_given',
		module: 'members',
		actor_member_id: 2,
		subject_member_id: 3,
		details: {
			colour: 'red',
			ticket: 'ticket-0418',
		},
	},
	{
		id: 55,
		created_at: '2026-12-08T16:00:00Z',
		action: 'expense_claim_paid',
		module: 'money',
		actor_member_id: 2,
		subject_member_id: 3,
		details: { amount_cents: 2450 },
	},
	{
		id: 54,
		created_at: '2026-12-05T11:00:00Z',
		action: 'event_published',
		module: 'events',
		actor_member_id: 1,
		subject_member_id: null,
		details: { name: 'Meetup Utrecht' },
	},
	{
		id: 53,
		created_at: '2026-12-03T09:45:00Z',
		action: 'post_published',
		module: 'content',
		actor_member_id: 3,
		subject_member_id: null,
		details: { title: 'Terugblik op Dutch Comic Con winter' },
	},
	{
		id: 52,
		created_at: '2026-12-01T14:20:00Z',
		action: 'internal_role_revoked',
		module: 'manage',
		actor_member_id: 1,
		subject_member_id: 4,
		details: { internal_role: 'editor' },
	},
	{
		id: 51,
		created_at: '2026-11-30T12:00:00Z',
		action: 'ban_lifted',
		module: 'members',
		actor_member_id: null,
		subject_member_id: 4,
		details: {},
	},
];

// The members the steps name, as the members table gives them. Member 4 deleted their account: the row keeps only
// their Discord ID.
const PEOPLE = [
	{
		id: 1,
		display_name: null,
		discord_name: 'Name Surname',
		discord_handle: 'namesurname',
		discord_id: '100000000000000001',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		discord_handle: 'secondmember',
		discord_id: '200000000000000002',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 3,
		display_name: null,
		discord_name: 'Third Member',
		discord_handle: 'thirdmember',
		discord_id: '300000000000000003',
		discord_avatar_url: null,
		deleted_at: null,
	},
	{
		id: 4,
		display_name: null,
		discord_name: 'Verwijderd lid',
		discord_handle: '',
		discord_id: '400000000000000004',
		discord_avatar_url: null,
		deleted_at: '2026-12-02T08:00:00Z',
	},
];

const meta: Meta<typeof AuditLogPage> = {
	title: 'Dashboard/Access/AuditLogPage',
	component: AuditLogPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/beheer/logboek/',
			},
		},
		msw: [
			http.get('*/rest/v1/audit_log', () => HttpResponse.json(STEPS)),
			http.get('*/rest/v1/members', () => HttpResponse.json(PEOPLE)),
		],
		docs: {
			description: {
				component: '"Beheer › Logboek": every step the audit log holds, from every module, with who did it, when and in which module; filtered by module and searched on the page.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AuditLogPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/audit_log', () => HttpResponse.json([])),
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
