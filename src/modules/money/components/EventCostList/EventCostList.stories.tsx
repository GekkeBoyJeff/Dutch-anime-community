import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MONEY_CLAIM, MONEY_EVENT_MAP } from '@/modules/money/moneyStoryData';

import EventCostList from './EventCostList';

const meta: Meta<typeof EventCostList> = {
	title: 'Dashboard/Money/EventCostList',
	component: EventCostList,
	args: {
		eventId: 3,
		costs: [
			{
				id: 12,
				event_id: 3,
				description: 'Standhuur',
				category: 'stand_rent',
				amount_cents: 45000,
				spent_on: '2026-05-20',
				paid_with: 'dac_account',
				expense_claim_id: null,
				receipt_path: 'costs/factuur-stand.pdf',
				created_at: '2026-05-20T10:00:00Z',
				created_by: 1,
				expense_claims: null,
			},
			{
				id: 13,
				event_id: 3,
				description: 'Tape en tiewraps',
				category: 'material',
				amount_cents: 2350,
				spent_on: '2026-05-12',
				paid_with: null,
				expense_claim_id: 30,
				receipt_path: '2/bon-tape.pdf',
				created_at: '2026-05-14T09:00:00Z',
				created_by: 1,
				expense_claims: { member_id: 2 },
			},
		],
		claims: [MONEY_CLAIM],
		people: new Map([
			[2, { name: 'Second Member' }],
			[3, { name: 'Third Member' }],
		]),
		events: MONEY_EVENT_MAP,
		onCostInPanelChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventCostList>;

export const Default: Story = {
	args: {
		filters: {
			items: [
				{
					value: 'all',
					label: 'Alles',
					count: 3,
				},
				{
					value: 'dac',
					label: 'DAC-rekening',
					count: 1,
				},
				{
					value: 'claims',
					label: 'Declaraties',
					count: 2,
				},
			],
			value: 'all',
			variant: 'track',
			ariaLabel: 'Wie betaalde',
			onValueChange: fn(),
		},
	},
};

export const ForEventsOnly: Story = {
	args: {
		isForEventsOnly: true,
	},
};
