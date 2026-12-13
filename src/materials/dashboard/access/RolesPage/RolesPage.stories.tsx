// Storybook stories for RolesPage: "Beheer › Rollen" with the roles as a new database fills the access table (Default),
// and the page when loading fails (Failed). Mock Service Worker answers the access table, who holds which internal role,
// and how many members each rank has.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import RolesPage from './RolesPage';

// The modules in the order of the access lines below.
const MODULE_KEYS = ['start', 'events', 'cons', 'apps', 'members', 'money', 'content', 'messages', 'manage', 'me'];

// Per rank, its access to each module in the order of MODULE_KEYS.
const RANK_ACCESS = {
	member: ['edit', 'read', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'edit'],
	stand_staff: ['edit', 'read', 'none', 'edit', 'none', 'none', 'none', 'none', 'none', 'edit'],
	event_manager: ['edit', 'edit', 'edit', 'edit', 'none', 'none', 'none', 'none', 'none', 'edit'],
	trial_yakuza: ['edit', 'edit', 'none', 'edit', 'edit', 'none', 'read', 'none', 'none', 'edit'],
	yakuza: ['edit', 'edit', 'none', 'edit', 'edit', 'none', 'read', 'edit', 'none', 'edit'],
	head_yakuza: ['edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit'],
	oyabun: ['edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit', 'edit'],
};

// Per internal role, its access to each module in the order of MODULE_KEYS.
const ROLE_ACCESS = {
	editor: ['none', 'edit', 'edit', 'none', 'none', 'none', 'edit', 'none', 'none', 'none'],
	treasurer: ['none', 'none', 'none', 'none', 'none', 'edit', 'none', 'none', 'none', 'none'],
	web_developer: ['none', 'none', 'none', 'none', 'none', 'none', 'edit', 'edit', 'none', 'none'],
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

// Every cell of the access table; the stories of a role's page and of "Interne rollen" answer with the same table.
export const ACCESS_CELLS = [...toCells(RANK_ACCESS, 'rank', 1), ...toCells(ROLE_ACCESS, 'internal_role', 101)];

// Who holds which internal role, oldest first, as the table of internal roles gives it with the member; the story of a
// role's page answers with the same holders.
export const ROLE_HOLDERS = [
	{
		internal_role: 'editor',
		granted_at: '2026-03-14T18:30:00Z',
		member: {
			id: 2,
			display_name: 'Second',
			discord_name: 'Second Member',
			discord_avatar_url: null,
			rank: 'stand_staff',
		},
	},
	{
		internal_role: 'web_developer',
		granted_at: '2026-04-02T10:15:00Z',
		member: {
			id: 3,
			display_name: null,
			discord_name: 'Third Member',
			discord_avatar_url: null,
			rank: 'stand_staff',
		},
	},
	{
		internal_role: 'treasurer',
		granted_at: '2026-05-20T09:00:00Z',
		member: {
			id: 4,
			display_name: null,
			discord_name: 'Fourth Member',
			discord_avatar_url: '/media/demo-avatar.jpg',
			rank: 'yakuza',
		},
	},
];

// How many members each rank has.
const RANK_COUNTS: Record<string, number> = {
	member: 4512,
	stand_staff: 24,
	event_manager: 3,
	trial_yakuza: 2,
	yakuza: 3,
	head_yakuza: 2,
	oyabun: 1,
};

// A count is a HEAD request with the rank in its filter (rank=eq.yakuza): the database says how many in content-range,
// which a browser shows a script only when access-control-expose-headers names it, as Supabase does.
const answerRankCount = ({ request }: { request: Request }) => {
	const rank = new URL(request.url).searchParams.get('rank')?.replace('eq.', '') ?? '';

	return new HttpResponse(null, {
		headers: {
			'content-range': `*/${RANK_COUNTS[rank] ?? 0}`,
			'access-control-expose-headers': 'content-range',
		},
	});
};

const meta: Meta<typeof RolesPage> = {
	title: 'Dashboard/Access/RolesPage',
	component: RolesPage,
	// ACCESS_CELLS and ROLE_HOLDERS are shared data, not stories.
	excludeStories: ['ACCESS_CELLS', 'ROLE_HOLDERS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/beheer/',
			},
		},
		msw: [
			http.get('*/rest/v1/module_access', () => HttpResponse.json(ACCESS_CELLS)),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json(ROLE_HOLDERS)),
			http.head('*/rest/v1/members', answerRankCount),
		],
		docs: {
			description: {
				component: '"Beheer › Rollen": the seven ranks from Discord and the three internal roles, each with what it may do in one line and how many people have it. A role opens its own page.',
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
