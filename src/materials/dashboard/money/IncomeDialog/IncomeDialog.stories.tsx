// Storybook stories for IncomeDialog: "Inkomsten toevoegen" with the kinds, who it came from, the amount, what it was,
// the date and the event (Default). Given an income, the same dialog changes or removes it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MONEY_EVENT_MAP } from '@/materials/dashboard/money/CostsOfYear/CostsOfYear.stories';

import IncomeDialog from './IncomeDialog';

const meta: Meta<typeof IncomeDialog> = {
	title: 'Dashboard/Money/IncomeDialog',
	component: IncomeDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Inkomsten toevoegen" under "Geld › Inkomsten": a sponsor, sales at the stand, a contribution at the door. The same dialog changes or removes one. Ko-fi donations come in by themselves and are not added here.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		events: MONEY_EVENT_MAP,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
		onRemove: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof IncomeDialog>;

export const Default: Story = {};
