import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SlidingRow from './SlidingRow';

const meta: Meta<typeof SlidingRow> = {
	title: 'Components/SlidingRow',
	component: SlidingRow,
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
