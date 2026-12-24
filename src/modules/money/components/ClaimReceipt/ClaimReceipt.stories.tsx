import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { RECEIPT_LINK } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';

import ClaimReceipt from './ClaimReceipt';

const meta: Meta<typeof ClaimReceipt> = {
	title: 'Dashboard/Money/ClaimReceipt',
	component: ClaimReceipt,
	parameters: {
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			story: {
				inline: false,
				height: '16rem',
			},
		},
	},
	args: {
		path: '3/bon-flyers.pdf',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimReceipt>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
