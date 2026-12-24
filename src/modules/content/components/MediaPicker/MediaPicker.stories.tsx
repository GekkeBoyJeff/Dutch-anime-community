import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';

import MediaPicker from './MediaPicker';

const meta: Meta<typeof MediaPicker> = {
	title: 'Dashboard/Content/MediaPicker',
	component: MediaPicker,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		onClose: fn(),
		onPick: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MediaPicker>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
