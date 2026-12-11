// Storybook stories for KofiLinkDialog: "Ko-fi-naam koppelen" for a donation that is not linked yet, with "Welk lid"
// (Default). Mock Service Worker answers the search once two letters are typed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { KOFI_DONATION } from '@/materials/dashboard/money/IncomesPage/IncomesPage.stories';

import KofiLinkDialog from './KofiLinkDialog';

// The members search_money_members() finds for what was typed.
const FOUND_MEMBERS = [
	{
		member_id: 2,
		name: 'Second Member',
		avatar_url: null,
		handle: 'secondmember',
		rank: 'stand_staff',
	},
	{
		member_id: 4,
		name: 'Fourth Member',
		avatar_url: null,
		handle: 'fourthmember',
		rank: 'member',
	},
];

const meta: Meta<typeof KofiLinkDialog> = {
	title: 'Dashboard/Money/KofiLinkDialog',
	component: KofiLinkDialog,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/rest/v1/rpc/search_money_members', () => HttpResponse.json(FOUND_MEMBERS)),
		],
		docs: {
			description: {
				component: '"Ko-fi-naam koppelen" under "Geld › Inkomsten": which member a Ko-fi name belongs to. Every donation under that name, earlier and later, then counts for that member\'s supporter tier, which gives the rim of their member card.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		income: KOFI_DONATION,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof KofiLinkDialog>;

export const Default: Story = {};
