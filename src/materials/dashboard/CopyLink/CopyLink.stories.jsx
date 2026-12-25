import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CopyLink from './CopyLink';

const meta: Meta<typeof CopyLink> = {
	title: 'Dashboard/CopyLink',
	component: CopyLink,
	parameters: {
		column: 4,
	},
};

export default meta;

type Story = StoryObj<typeof CopyLink>;

export const Default: Story = {
	args: {
		url: 'https://dutchanimecommunity.nl/events/dcc-winter',
	},
};
