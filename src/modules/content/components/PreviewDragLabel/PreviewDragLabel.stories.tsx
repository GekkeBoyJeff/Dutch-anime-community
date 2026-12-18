// Storybook stories for PreviewDragLabel: the name of a dragged block beside the pointer, here at a fixed point of the
// window (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PreviewDragLabel from './PreviewDragLabel';

import './PreviewDragLabel.scss';

const meta: Meta<typeof PreviewDragLabel> = {
	title: 'Site/PreviewDragLabel',
	component: PreviewDragLabel,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The name of a block that follows the pointer while the block is dragged in the page editor\'s preview. It is drawn at the end of `<body>`, at the pointer\'s place in the window.',
			},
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
