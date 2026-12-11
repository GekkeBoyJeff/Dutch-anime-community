// Storybook stories for GiveRoleDialog: "Interne rol geven" as the oyabun opens it, with every role to choose from
// (Default). Typing two letters under "Wie" searches the members with an account, which Mock Service Worker answers
// with two of them.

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
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(FOUND_MEMBERS)),
		],
		docs: {
			description: {
				component: '"Beheer › Interne rollen › Rol geven": find a member with an account by name and give them "Redacteur", "Penningmeester" or, for the oyabun, "Web-developer". For anyone else "Web-developer" shows locked.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		isOyabun: true,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof GiveRoleDialog>;

export const Default: Story = {};
