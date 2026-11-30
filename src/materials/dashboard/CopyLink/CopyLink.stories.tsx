// Storybook stories for CopyLink: a link to share with its copy button.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CopyLink from './CopyLink';

const meta: Meta<typeof CopyLink> = {
	title: 'Dashboard/CopyLink',
	component: CopyLink,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'A link to share, with a button that copies it. The dashboard posts nothing in Discord itself.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CopyLink>;

export const Default: Story = {
	args: {
		url: 'https://dutchanimecommunity.nl/events/dcc-winter',
	},
};
