import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { getStepsLeft } from '@/modules/me/lib/cardSteps';

import CardStepsLeft from './CardStepsLeft';

const meta: Meta<typeof CardStepsLeft> = {
	title: 'Dashboard/Me/CardStepsLeft',
	component: CardStepsLeft,
	args: {
		items: getStepsLeft(false, ['name', 'photo']),
		count: 4,
	},
};

export default meta;

type Story = StoryObj<typeof CardStepsLeft>;

export const Default: Story = {};
