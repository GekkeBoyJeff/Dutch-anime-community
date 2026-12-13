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

// Facts that are tags, before the others: what DAC does at a con, then where it is and how often it comes back.
export const WithTags: Story = {
	args: {
		items: [
			{
				text: 'Stand',
				tone: 'butter',
			},
			{
				text: 'Events',
				tone: 'purple',
			},
			{
				icon: 'map-pin',
				text: 'Jaarbeurs Utrecht',
			},
			{
				icon: 'calendar',
				text: '2 keer per jaar',
			},
		],
	},
};
