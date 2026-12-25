import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Link from './Link';

const meta: Meta<typeof Link> = {
	title: 'Basics/Link',
	component: Link,
};

export default meta;

type Story = StoryObj<typeof Link>;

export const Default: Story = {
	args: {
		url: '/agenda',
		value: 'Agenda',
		icon: 'arrow-right',
	},
};

export const WithIcon: Story = {
	args: {
		url: '/agenda',
		value: 'Kalender',
		icon: 'calendar',
		iconPosition: 'start',
	},
};

