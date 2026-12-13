// Storybook stories for ConventionContactSheet: someone at a con with a phone, an e-mail address and a note, added by a
// member of DAC (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

import ConventionContactSheet from './ConventionContactSheet';

const meta: Meta<typeof ConventionContactSheet> = {
	title: 'Dashboard/Cons/ConventionContactSheet',
	component: ConventionContactSheet,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One person at a con, over the convention\'s page and on a phone as a sheet from the bottom: their face, name, role and organisation, "Bellen" and "Mailen" first, then what is known about them, with a button that copies their number and one that copies their address, and who added them when.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		contact: LOADED_CONVENTION.people[1],
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactSheet>;

export const Default: Story = {};
