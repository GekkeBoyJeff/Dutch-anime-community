import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CLAIMS, RECEIPT_LINK } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import ClaimPage from './ClaimPage';

// One claim as the expense_claims table gives it with .maybeSingle(): a list with one row.
const OPEN_CLAIM = CLAIMS.filter((claim) => claim.id === 34);
const APPROVED_CLAIM = CLAIMS.filter((claim) => claim.id === 32);

const meta: Meta<typeof ClaimPage> = {
	title: 'Dashboard/Money/ClaimPage',
	component: ClaimPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/declaraties/declaratie/',
				query: { id: '34' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(OPEN_CLAIM)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ClaimPage>;

export const Default: Story = {};

export const Approved: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '32' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(APPROVED_CLAIM)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
