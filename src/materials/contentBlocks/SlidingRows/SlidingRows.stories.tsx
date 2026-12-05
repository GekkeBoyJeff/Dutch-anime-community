// Storybook stories for the SlidingRows block: Default is a new block, with names only; WithLogos is the same list where
// three cons have a demo logo (in .storybook/public/media).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SlidingRows from './SlidingRows';
import { slidingRowsEditor } from './SlidingRows.editor';

const meta: Meta<typeof SlidingRows> = {
	title: 'ContentBlocks/Beeld/SlidingRows',
	component: SlidingRows,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A section head with a list of names (the cons DAC goes to) sliding past in two rows that move the opposite way, or in one row on Home. A name with a logo shows the logo; an item stops and grows under the pointer.',
			},
		},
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
