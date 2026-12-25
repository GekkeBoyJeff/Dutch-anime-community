import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_FEATURED, WATCH_PARTY_FEATURED } from '@/materials/materialsStoryData';

import MenuFeatured from './MenuFeatured';

const meta: Meta<typeof MenuFeatured> = {
	title: 'Components/MenuFeatured',
	component: MenuFeatured,
	parameters: {
		column: 4,
	},
};

export default meta;

type Story = StoryObj<typeof MenuFeatured>;

export const Default: Story = {
	args: WATCH_PARTY_FEATURED,
};

export const Faces: Story = {
	args: TEAM_FEATURED,
};
