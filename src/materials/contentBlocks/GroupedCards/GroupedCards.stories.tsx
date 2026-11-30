// Storybook stories for the GroupedCards block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import GroupedCards from './GroupedCards';
import { groupedCardsEditor } from './GroupedCards.editor';

const meta: Meta<typeof GroupedCards> = {
	title: 'ContentBlocks/Kaarten/GroupedCards',
	component: GroupedCards,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Every con DAC goes to, grouped by what DAC does there, each with the next date when it is in the agenda. A con without a photo shows Amelia on a colour. On a phone the cons of a group scroll sideways.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof GroupedCards>;

export const Default: Story = {
	args: groupedCardsEditor.startProps,
};
