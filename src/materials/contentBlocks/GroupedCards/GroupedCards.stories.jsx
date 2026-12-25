import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import GroupedCards from './GroupedCards';
import { groupedCardsEditor } from './GroupedCards.editor';

const meta: Meta<typeof GroupedCards> = {
	title: 'ContentBlocks/Kaarten/GroupedCards',
	component: GroupedCards,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof GroupedCards>;

export const Default: Story = {
	args: groupedCardsEditor.startProps,
};
