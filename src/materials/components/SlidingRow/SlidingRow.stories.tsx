// Storybook stories for SlidingRow: Default is a row of logos, where an item without a logo shows its name; TextOnly is
// a row of texts without any picture.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SlidingRow from './SlidingRow';

const meta: Meta<typeof SlidingRow> = {
	title: 'Components/SlidingRow',
	component: SlidingRow,
	parameters: {
		docs: {
			description: {
				component:
					'A row of logos or short texts that slides sideways without end, fading out at both ends. Pure CSS; under the pointer it stops and the item under it grows while the rest fade, the consumer\'s pause button stops it with isPaused, and it stands still under reduced motion. An item without a logo shows its text.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SlidingRow>;

export const Default: Story = {
	args: {
		direction: 'left',
		items: [
			{
				value: 'AnimeCon',
				media: { src: '/media/demo-logo-animecon.svg' },
			},
			{
				value: 'Heroes Made in Asia',
				media: { src: '/media/demo-logo-heroes-made-in-asia.svg' },
			},
			{
				value: 'Castlefest',
				media: { src: '/media/demo-logo-castlefest.svg' },
			},
			{ value: 'Elfia' },
		],
	},
};

export const TextOnly: Story = {
	args: {
		direction: 'left',
		items: [
			{ value: 'Dutch Comic Con' },
			{ value: 'Abunai!' },
			{ value: 'Elfia' },
			{ value: 'Fantasy Fest' },
		],
	},
};
