import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { IncomeRow } from '@/modules/money/data/incomes';
import { THIS_YEAR } from '@/modules/money/moneyStoryData';

import KofiLinkDialog from './KofiLinkDialog';

// A Ko-fi donation whose name is not linked to a member yet.
const KOFI_DONATION: IncomeRow = {
	id: 12,
	kind: 'kofi',
	source: 'animefan99',
	description: null,
	amount_cents: 500,
	received_on: `${THIS_YEAR}-06-02`,
	event_id: null,
	kofi_transaction_id: 'story-kofi-2',
	created_at: `${THIS_YEAR}-06-02T08:00:00Z`,
	created_by: null,
};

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
			http.post('*/rest/v1/kofi_names', () => new HttpResponse(null, { status: 201 })),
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
		hasLink: false,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof KofiLinkDialog>;

export const Default: Story = {};
