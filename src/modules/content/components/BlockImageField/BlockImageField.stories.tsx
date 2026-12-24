import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';

import BlockImageField from './BlockImageField';

const meta: Meta<typeof BlockImageField> = {
	title: 'Dashboard/Content/BlockImageField',
	component: BlockImageField,
	parameters: {
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			story: {
				inline: false,
				height: '16rem',
			},
		},
	},
	args: {
		label: 'Foto',
		value: '/media/spelletjesmiddag.webp',
		disabled: false,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockImageField>;

export const Default: Story = {};
