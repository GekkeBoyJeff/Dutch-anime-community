import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SupporterTier from './SupporterTier';

const meta: Meta<typeof SupporterTier> = {
	title: 'Dashboard/Me/SupporterTier',
	component: SupporterTier,
	args: {
		support: {
			tier: 'kaikei',
			since: '2025-03-02',
			totalCents: 900,
			mayBeOnThankYouWall: true,
		},
	},
};

export default meta;

type Story = StoryObj<typeof SupporterTier>;

export const Default: Story = {};

export const NoDonation: Story = {
	args: {
		support: {
			totalCents: 0,
			mayBeOnThankYouWall: false,
		},
	},
};

export const Row: Story = {
	args: {
		layout: 'row',
	},
};
