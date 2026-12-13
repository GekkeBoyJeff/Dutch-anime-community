import type { Meta as StoryMeta, StoryObj } from '@storybook/nextjs-vite';

import Meta from './Meta';

const meta: StoryMeta<typeof Meta> = {
	title: 'Basics/Meta',
	component: Meta,
	parameters: {
		docs: {
			description: {
				component: 'The practical facts of an event or post in one row, each with a small icon: the time, the place, the price. A fact can lead elsewhere, such as the convention a con belongs to.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Meta>;

export const Default: Story = {
	args: {
		items: [
			{
				icon: 'clock',
				text: '20:00',
			},
			{
				icon: 'map-pin',
				text: 'Discord, #cinema',
			},
			{
				icon: 'ticket',
				text: 'Gratis',
			},
		],
	},
};

export const WithLink: Story = {
	args: {
		items: [
			{
				icon: 'calendar',
				text: '12 – 13 juni',
			},
			{
				icon: 'map-pin',
				text: 'Jaarbeurs Utrecht',
			},
			{
				icon: 'ticket',
				text: 'Dutch Comic Con',
				url: '/dashboard/cons/conventie/?id=1',
			},
		],
	},
};
