import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MEDIA } from '@/modules/content/contentStoryData';

import BlockImageField from './BlockImageField';

const meta = {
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
		onValueChange: fn(),
	},
};

export default meta;

export const Default = {};
