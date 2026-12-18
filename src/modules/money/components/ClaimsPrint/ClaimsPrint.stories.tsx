// Storybook stories for ClaimsPrint: the pdf of two approved claims to pay, the list with the accounts in full and the
// total, then a page per receipt: a photo, and a pdf that stays in the dashboard (Default). The story shows the pages on
// screen; the page prints them through PrintSheet.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage } from '@/materials/basics/Media/Media.stories';
import { MONEY_CLAIM } from '@/modules/money/components/ClaimPanel/ClaimPanel.stories';
import type { MoneyClaim } from '@/modules/money/data/claims';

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
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The pdf of the claims to pay: one A4 with who gets what on which account, in full to type into the bank app, the total, and after it a page per receipt. The site never moves money itself; the treasurer pays from this list.',
			},
		},
	},
	args: {
		items: APPROVED_CLAIMS,
		receiptUrls: new Map([['3/bon-flyers.jpg', demoImage.src]]),
		makerName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof ClaimsPrint>;

export const Default: Story = {};
