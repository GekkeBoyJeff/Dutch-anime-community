// Storybook stories for RolePage: the rank Stand-staff, with two of its members who also have an internal role and its
// newest change in the log (Default), the internal role Redacteur (InternalRole), a role that does not exist (Missing),
// and the page when loading fails (Failed). Mock Service Worker answers the access table, who holds which internal role,
// the members of the rank, the log and who made its change; the save itself is refused.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { ACCESS_CELLS, ROLE_HOLDERS } from '@/materials/dashboard/access/RolesPage/RolesPage.stories';

import RolePage from './RolePage';

// The first members of the rank, by name, as the members table gives them: Second has the role Redacteur, Third the
// role Web-developer (ROLE_HOLDERS).
const RANK_MEMBERS = [
	{
		id: 5,
		display_name: null,
		discord_name: 'Fifth Member',
		discord_avatar_url: '/media/demo-avatar.jpg',
	},
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		discord_avatar_url: null,
	},
	{
		id: 3,
		display_name: null,
		discord_name: 'Third Member',
		discord_avatar_url: null,
	},
	{
		id: 6,
		display_name: null,
		discord_name: 'Sixth Member',
		discord_avatar_url: null,
	},
];

// The newest change of the role's access, as the audit log gives it.
const LAST_CHANGE = [
	{
		id: 81,
		created_at: '2026-11-17T20:31:00Z',
		actor_member_id: 1,
		subject_member_id: null,
		details: {
			rank: 'stand_staff',
			internal_role: null,
			module: 'apps',
			from: 'none',
			to: 'edit',
		},
	},
];

// Who made that change, as the members table gives them for the log.
const LOG_PEOPLE = [
	{
		id: 1,
		display_name: 'Name Surname',
		discord_name: 'Name Surname',
		discord_handle: 'namesurname',
		discord_id: '100000000000000001',
		discord_avatar_url: null,
		deleted_at: null,
	},
];

// The members table answers two questions: who made the change (by id), and the first members of the rank with how
// many there are in all, in the header content-range ("0-3/24": four rows sent, twenty-four in all). A browser shows a
// script that header only when the answer names it in access-control-expose-headers, as Supabase does.
const answerMembers = ({ request }: { request: Request }) => {
	if (new URL(request.url).searchParams.has('id')) {
		return HttpResponse.json(LOG_PEOPLE);
	}

	return HttpResponse.json(RANK_MEMBERS, {
		headers: {
			'content-range': `0-${RANK_MEMBERS.length - 1}/24`,
			'access-control-expose-headers': 'content-range',
		},
	});
};

const meta: Meta<typeof RolePage> = {
	title: 'Dashboard/Access/RolePage',
	component: RolePage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/beheer/rol/',
				query: { id: 'stand_staff' },
			},
		},
		msw: [
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json(ROLE_HOLDERS)),
			http.get('*/rest/v1/members', answerMembers),
			http.get('*/rest/v1/audit_log', () => HttpResponse.json(LAST_CHANGE)),
		],
		docs: {
			description: {
				component: 'One role of "Beheer › Rollen": per module "Bewerken", "Lezen" or "Geen", who has the role, and its newest change in the log. A change shows "Annuleren" and "Opslaan"; "Opslaan" first says who it affects, and who keeps it through another role. On a phone each module opens a sheet with the choices.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof RolePage>;

export const Default: Story = {};

export const InternalRole: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: 'editor' },
			},
		},
		msw: [
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json(ROLE_HOLDERS)),
			http.get('*/rest/v1/audit_log', () => HttpResponse.json([])),
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: 'admiral' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
