// Storybook stories for RolesPage: "Beheer › Rollen" with the access table as a new database fills it (Default), and
// the table when loading fails (Failed). Mock Service Worker answers the table, and who a changed cell affects once
// "Aanpassen" and "Opslaan" open the dialog; the save itself is refused.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import RolesPage from './RolesPage';

// The modules in the order of the access lines below.
const MODULE_KEYS = ['start', 'events', 'apps', 'members', 'money', 'content', 'messages', 'manage', 'me'];

// Per rank, its access to each module in the order of MODULE_KEYS.
const RANK_ACCESS = {
	member: ['edit', 'read', 'none', 'none', 'none', 'none', 'none', 'none', 'edit'],
	stand_staff: ['edit', 'read', 'edit', 'none', 'none', 'none', 'none', 'none', 'edit'],
	event_manager: ['edit', 'edit', 'edit', 'none', 'none', 'none', 'none', 'none', 'edit'],
	trial_yakuza: ['edit', 'edit', 'edit', 'edit', 'none', 'read', 'none', 'none', 'edit'],
	yakuza: ['edit', 'edit', 'edit', 'edit', 'none', 'read', 'none', 'none', 'edit'],
	head_yakuza: ['edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'none', 'edit', 'edit'],
	oyabun: ['edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit'],
};

// Per internal role, its access to each module in the order of MODULE_KEYS.
const ROLE_ACCESS = {
	editor: ['none', 'edit', 'none', 'none', 'none', 'edit', 'none', 'none', 'none'],
	treasurer: ['none', 'none', 'none', 'none', 'edit', 'none', 'none', 'none', 'none'],
	web_developer: ['none', 'none', 'none', 'none', 'none', 'edit', 'none', 'none', 'none'],
};

// The cells of one of the tables above as the module_access table gives them: one row per line and module, with the
// line's key as its rank or its internal role. Ids count on from `firstId`.
const toCells = (lines: Record<string, string[]>, column: 'rank' | 'internal_role', firstId: number) => Object.entries(lines)
	.flatMap(([key, levels], lineIndex) => levels.map((access, moduleIndex) => ({
		id: firstId + lineIndex * MODULE_KEYS.length + moduleIndex,
		module: MODULE_KEYS[moduleIndex],
		rank: column === 'rank' ? key : null,
		internal_role: column === 'internal_role' ? key : null,
		access,
	})));

// Every cell of the access table; the story of "Interne rollen" answers with the same table.
export const ACCESS_CELLS = [...toCells(RANK_ACCESS, 'rank', 1), ...toCells(ROLE_ACCESS, 'internal_role', 101)];

// Who a changed cell affects is asked with the count of all of them: the database says it in the header content-range
// ("0-2/12": three rows sent, twelve in all). A browser shows a script a header of an answer from another address only
// when the answer names it in access-control-expose-headers, as Supabase does.
const countHeaders = (sent: number, total: number) => ({
	'content-range': `0-${sent - 1}/${total}`,
	'access-control-expose-headers': 'content-range',
});

// The faces of the members with a rank, and of those with an internal role, as the members table gives them.
const RANK_FACES = [
	{ discord_avatar_url: '/media/demo-avatar.jpg' },
	{ discord_avatar_url: null },
	{ discord_avatar_url: '/media/demo-avatar.jpg' },
];

const ROLE_FACES = [
	{ member: { discord_avatar_url: null } },
];

const meta: Meta<typeof RolesPage> = {
	title: 'Dashboard/Access/RolesPage',
	component: RolesPage,
	// ACCESS_CELLS is shared data, not a story.
	excludeStories: ['ACCESS_CELLS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/beheer/',
			},
		},
		msw: [
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/members', () => HttpResponse.json(RANK_FACES, { headers: countHeaders(RANK_FACES.length, 12) })),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json(ROLE_FACES, { headers: countHeaders(ROLE_FACES.length, 1) })),
		],
		docs: {
			description: {
				component: '"Beheer › Rollen": per module and per rank or internal role, one cell says "Bewerken", "Lezen" or nothing. "Aanpassen" turns every cell that may change into a choice; "Opslaan" first shows who each change affects.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof RolesPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
