import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BLOCK_MENU_ITEMS } from '@/modules/content/contentStoryData';

import BlockContextMenu from './BlockContextMenu';

const meta: Meta<typeof BlockContextMenu> = {
	title: 'Dashboard/Content/BlockContextMenu',
	component: BlockContextMenu,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		x: 160,
		y: 80,
		items: [
			{
				label: 'Blok toevoegen erboven',
				icon: 'plus',
				onClick: fn(),
			},
			{
				label: 'Blok toevoegen eronder',
				icon: 'plus',
				onClick: fn(),
			},
			...BLOCK_MENU_ITEMS,
		],
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockContextMenu>;

export const Default: Story = {};
