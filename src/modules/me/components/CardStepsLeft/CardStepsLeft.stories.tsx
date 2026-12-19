// Storybook stories for CardStepsLeft: a card with two steps still to do.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { getStepsLeft } from '@/modules/me/lib/cardSteps';

import CardStepsLeft from './CardStepsLeft';

const meta: Meta<typeof CardStepsLeft> = {
	title: 'Dashboard/Me/CardStepsLeft',
	component: CardStepsLeft,
	parameters: { docs: { description: { component: '"Maak je kaart af" on Start: the steps of the member card that are still to do, for whoever pressed "Later".' } } },
	args: {
		items: getStepsLeft(false, ['name', 'photo']),
		count: 4,
	},
};

export default meta;

type Story = StoryObj<typeof CardStepsLeft>;

export const Default: Story = {};
