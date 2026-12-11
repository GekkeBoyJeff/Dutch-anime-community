// Storybook stories for BlockImageField: the photo of a block with its file name, "Vervangen" and "Weghalen" (Default).
// "Vervangen" opens the media library; Mock Service Worker answers its photos.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MEDIA } from '@/materials/dashboard/content/MediaPage/MediaPage.stories';

import BlockImageField from './BlockImageField';

const meta: Meta<typeof BlockImageField> = {
	title: 'Dashboard/Content/BlockImageField',
	component: BlockImageField,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 4,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			description: {
				component: 'A photo from the media library, as the page editor asks for one (a block\'s photo, the page\'s share image): the picture with its file name, a button that opens the library and a line that takes the photo out again.',
			},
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
