// Storybook stories for BlockContextMenu: the menu of a block after a right-click, open at the pointer, with adding a
// block above or under it and the actions of its ⋯ menu (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BLOCK_MENU_ITEMS } from '@/materials/dashboard/content/BlockList/BlockList.stories';

import BlockContextMenu from './BlockContextMenu';

const meta: Meta<typeof BlockContextMenu> = {
	title: 'Dashboard/Content/BlockContextMenu',
	component: BlockContextMenu,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The menu of a block that opens at the pointer after a right-click, on the block in the page or on its row in the list: adding a block above or under it, and the same actions as its ⋯ menu.',
			},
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
