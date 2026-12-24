import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PICTIONARY_SCREEN_URL } from '@/lib/urls/buildPictionaryUrls';

import PictionaryScreenPage from './PictionaryScreenPage';

const meta: Meta<typeof PictionaryScreenPage> = {
	title: 'Dashboard/Pictionary/PictionaryScreenPage',
	component: PictionaryScreenPage,
	parameters: {
		fullScreenTool: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_SCREEN_URL,
			},
		},
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryScreenPage>;

export const Default: Story = {};
