import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { RECEIPT_LINK } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';

import ClaimReceiptCard from './ClaimReceiptCard';

const meta: Meta<typeof ClaimReceiptCard> = {
	title: 'Dashboard/Money/ClaimReceiptCard',
	component: ClaimReceiptCard,
	parameters: {
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			story: {
				inline: false,
				height: '20rem',
			},
		},
	},
	args: {
		path: '3/bon-flyers.pdf',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimReceiptCard>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
