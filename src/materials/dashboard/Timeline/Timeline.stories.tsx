// Storybook stories for Timeline: an expense claim from "Ingediend" to "Betalen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Timeline from './Timeline';

const meta: Meta<typeof Timeline> = {
	title: 'Dashboard/Timeline',
	component: Timeline,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The steps something went through and still goes through, such as an expense claim from submitted to paid.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Timeline>;

export const Default: Story = {
	args: {
		items: [
			{
				title: 'Ingediend',
				sub: 'Vandaag 17:42',
				state: 'done',
				icon: 'check',
			},
			{
				title: 'Name kijkt ernaar',
				sub: 'Meestal binnen 3 dagen',
				state: 'waiting',
				icon: 'clock',
			},
			{
				title: 'Betalen',
				state: 'next',
				icon: 'euro',
			},
		],
	},
};
