import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimeStack from './AnimeStack';

const meta: Meta<typeof AnimeStack> = {
	title: 'Dashboard/Pictionary/AnimeStack',
	component: AnimeStack,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeStack>;

export const Default: Story = {};
