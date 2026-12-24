import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimePicker from './AnimePicker';

const meta: Meta<typeof AnimePicker> = {
	title: 'Dashboard/Pictionary/AnimePicker',
	component: AnimePicker,
	args: {
		catalog: {
			data: PICTIONARY_ANIME,
		},
		value: null,
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimePicker>;

export const Default: Story = {};
