import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PreviewDragLabel from './PreviewDragLabel';

import './PreviewDragLabel.scss';

const meta: Meta<typeof PreviewDragLabel> = {
	title: 'Site/PreviewDragLabel',
	component: PreviewDragLabel,
	parameters: {
		layout: 'fullscreen',
		docs: {
			// In a frame of its own on the Docs page: it stands at a fixed place in the window, over the page.
			story: {
				inline: false,
				height: '12rem',
			},
		},
	},
	args: {
		value: 'Vragen',
		x: 160,
		y: 80,
	},
};

export default meta;

type Story = StoryObj<typeof PreviewDragLabel>;

export const Default: Story = {};
