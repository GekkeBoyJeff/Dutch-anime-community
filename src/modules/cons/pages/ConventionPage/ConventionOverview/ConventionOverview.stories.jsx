import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionOverview from './ConventionOverview';

const meta: Meta<typeof ConventionOverview> = {
	title: 'Dashboard/Cons/ConventionOverview',
	component: ConventionOverview,
	parameters: {
		dashboard: true,
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionOverview>;

export const Default: Story = {};
