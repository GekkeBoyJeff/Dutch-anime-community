import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import GiveRoleDialog from './GiveRoleDialog';

// The members "Wie" finds, as the members table gives them.
const FOUND_MEMBERS = [
	{
		id: 2,
		display_name: 'Second',
		discord_name: 'Second Member',
		rank: 'yakuza',
	},
	{
		id: 5,
		display_name: null,
		discord_name: 'Fifth Member',
		rank: 'stand_staff',
	},
];

const meta: Meta<typeof GiveRoleDialog> = {
	title: 'Dashboard/Access/GiveRoleDialog',
	component: GiveRoleDialog,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(FOUND_MEMBERS)),
			http.post('*/rest/v1/member_internal_roles', () => new HttpResponse(null, { status: 201 })),
		],
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		isOyabun: true,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof GiveRoleDialog>;

export const Default: Story = {};
