import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { FAQ_BLOCK } from '@/modules/content/components/BlockList/BlockList.stories';
import { BLOCK_MENU_ITEMS, MEDIA_TEXT_BLOCK } from '@/modules/content/contentStoryData';
import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';

import BlockFields from './BlockFields';

const meta: Meta<typeof BlockFields> = {
	title: 'Dashboard/Content/BlockFields',
	component: BlockFields,
	parameters: {
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		block: MEDIA_TEXT_BLOCK,
		canEdit: true,
		menuItems: BLOCK_MENU_ITEMS,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockFields>;

export const Default: Story = {};

export const Questions: Story = {
	args: {
		block: FAQ_BLOCK,
	},
};
