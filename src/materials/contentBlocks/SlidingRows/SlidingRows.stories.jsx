import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SlidingRows from './SlidingRows';
import { slidingRowsEditor } from './SlidingRows.editor';

const meta: Meta<typeof SlidingRows> = {
	title: 'ContentBlocks/Beeld/SlidingRows',
	component: SlidingRows,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof SlidingRows>;

export const Default: Story = {
	args: slidingRowsEditor.startProps,
};

export const WithLogos: Story = {
	args: {
		...slidingRowsEditor.startProps,
		items: [
			{ name: 'Dutch Comic Con' },
			{
				name: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{ name: 'Abunai!' },
			{
				name: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				name: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ name: 'Elfia' },
			{ name: 'Fantasy Fest' },
		],
	},
};
