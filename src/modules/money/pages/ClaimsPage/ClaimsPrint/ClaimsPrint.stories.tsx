import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage } from '@/materials/materialsStoryData';
import type { MoneyClaim } from '@/modules/money/data/claims';
import { MONEY_CLAIM } from '@/modules/money/moneyStoryData';

import ClaimsPrint from './ClaimsPrint';

// Two approved claims as Geld shows them: one with an account and a photo of its receipt, one to pay in cash with a pdf.
const APPROVED_CLAIMS: MoneyClaim[] = [
	{
		...MONEY_CLAIM,
		status: 'approved',
		receipt_path: '3/bon-flyers.jpg',
		decided_at: '2026-12-02T09:00:00Z',
		decided_by: 1,
	},
	{
		...MONEY_CLAIM,
		id: 32,
		description: 'Lijm en karton',
		amount_cents: 1450,
		receipt_path: '3/bon-karton.pdf',
		iban: null,
		account_holder: null,
		status: 'approved',
		decided_at: '2026-11-19T09:00:00Z',
		decided_by: 1,
	},
];

const meta: Meta<typeof ClaimsPrint> = {
	title: 'Dashboard/Money/ClaimsPrint',
	component: ClaimsPrint,
	args: {
		items: APPROVED_CLAIMS,
		receiptUrls: new Map([['3/bon-flyers.jpg', demoImage.src]]),
		makerName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimsPrint>;

export const Default: Story = {};
