import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Breadcrumb from './Breadcrumb';

const meta: Meta<typeof Breadcrumb> = {
	title: 'Basics/Breadcrumb',
	component: Breadcrumb,
	parameters: {
		docs: { description: { component: 'The way up from the page you are on, small and quiet above a title. Steps with a url link back; a last step without one is the page you are on.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Breadcrumb>;

export const Default: Story = {
	args: {
		items: [
			{
				value: 'Evenementen',
				url: '/dashboard/evenementen/',
			},
			{ value: 'Dutch Comic Con winter' },
		],
	},
};

