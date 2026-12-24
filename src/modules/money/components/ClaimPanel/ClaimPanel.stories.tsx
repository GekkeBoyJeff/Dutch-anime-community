import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { MONEY_CLAIM, OPEN_CLAIM } from '@/modules/money/moneyStoryData';
import { RECEIPT_LINK } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';

import ClaimPanel from './ClaimPanel';

const PEOPLE = new Map<number, MoneyPerson>([
	[
		3,
		{
			name: 'Third Member',
			handle: 'thirdmember',
			tier: 'kaikei',
		},
	],
]);

const meta: Meta<typeof ClaimPanel> = {
	title: 'Dashboard/Money/ClaimPanel',
	component: ClaimPanel,
	parameters: {
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		claim: MONEY_CLAIM,
		people: PEOPLE,
		viewerMemberId: 1,
		isPending: false,
		onApprove: fn(),
		onReject: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ClaimPanel>;

export const Default: Story = {};
