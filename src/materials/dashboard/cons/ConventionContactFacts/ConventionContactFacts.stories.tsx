// Storybook story for ConventionContactFacts: what is known about someone at a con with a phone, an e-mail address and a
// note, added by a member of DAC (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

import ConventionContactFacts from './ConventionContactFacts';

const meta: Meta<typeof ConventionContactFacts> = {
	title: 'Dashboard/Cons/ConventionContactFacts',
	component: ConventionContactFacts,
	parameters: {
		column: 4,
		docs: {
			description: {
				component: 'Everything that is known about one person at a con, each with its label above it, with a button that copies their number and one that copies their address.',
			},
		},
	},
	args: {
		contact: LOADED_CONVENTION.people[1],
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactFacts>;

export const Default: Story = {};
