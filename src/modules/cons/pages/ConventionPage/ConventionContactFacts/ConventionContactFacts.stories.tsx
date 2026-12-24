import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionContactFacts from './ConventionContactFacts';

const meta: Meta<typeof ConventionContactFacts> = {
	title: 'Dashboard/Cons/ConventionContactFacts',
	component: ConventionContactFacts,
	parameters: {
		column: 4,
	},
	args: {
		contact: LOADED_CONVENTION.people[1],
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactFacts>;

export const Default: Story = {};
