import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Breadcrumb from './Breadcrumb';

const meta: Meta<typeof Breadcrumb> = {
	title: 'Basics/Breadcrumb',
	component: Breadcrumb,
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
		icon: 'chevron-right',
	},
};

