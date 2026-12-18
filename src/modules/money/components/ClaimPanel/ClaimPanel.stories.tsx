// Storybook stories for ClaimPanel: the side panel of an open claim of someone else, with its receipt, what it was for,
// the account, its steps and "Afkeuren" or "Goedkeuren" (Default). Mock Service Worker answers the link to the receipt.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { MoneyClaim } from '@/modules/money/data/claims';
import type { MoneyPerson } from '@/modules/money/data/moneyPeople';
import { OPEN_CLAIM, RECEIPT_LINK } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';

import ClaimPanel from './ClaimPanel';

// The open claim of Third Member as Geld shows it, with the name of its event and of who claimed it. The receipt is a
// pdf, so the panel shows the file's name instead of asking storage for a picture.
export const MONEY_CLAIM: MoneyClaim = {
	...OPEN_CLAIM,
	eventName: 'Animecon',
	claimantName: 'Third Member',
};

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
	// MONEY_CLAIM is shared data, not a story: the reject dialog and the pdf of the claims show it too.
	excludeStories: ['MONEY_CLAIM'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			description: {
				component: 'The side panel of "Geld › Declaraties › Open": one claim with its receipt, what it was for, the account, its steps, and "Afkeuren" or "Goedkeuren", so the treasurer checks it without leaving the list. On your own claim a line says someone else of Geld decides.',
			},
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
