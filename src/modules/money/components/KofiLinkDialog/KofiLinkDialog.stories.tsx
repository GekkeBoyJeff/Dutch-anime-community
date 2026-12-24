import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { KOFI_DONATION } from '@/modules/money/pages/IncomesPage/IncomesPage.stories';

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
		dashboard: true,
		msw: [
			http.post('*/rest/v1/rpc/search_money_members', () => HttpResponse.json(FOUND_MEMBERS)),
		],
		docs: {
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
