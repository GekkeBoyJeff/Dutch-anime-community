import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Link from './Link';

const meta: Meta<typeof Link> = {
	title: 'Basics/Link',
	component: Link,
	parameters: {
		docs: {
			description: {
				component:
					'A text link, underlined on hover and focus, with an optional icon before or after the text.',
			},
		},
	},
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

