import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TODAY_DRAWINGS } from '@/modules/pictionary/pictionaryStoryData';

import TodayDrawings from './TodayDrawings';

const meta: Meta<typeof TodayDrawings> = {
	title: 'Dashboard/Pictionary/TodayDrawings',
	component: TodayDrawings,
	parameters: {
		column: 4,
	},
	args: {
		items: TODAY_DRAWINGS,
	},
};

export default meta;

type Story = StoryObj<typeof TodayDrawings>;

export const Default: Story = {};

export const Row: Story = {
	args: {
		layout: 'row',
	},
	parameters: {
		column: 12,
	},
};
